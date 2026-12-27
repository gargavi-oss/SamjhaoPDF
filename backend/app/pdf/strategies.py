"""Ways to read a page (Strategy pattern).

PdfFileReader asks each strategy in turn and uses the first one that fits the page. To support a
new kind of page, add a class here and put it in the list in container.py.
"""
import re
from dataclasses import dataclass
from io import BytesIO
from typing import Protocol

import pdfplumber.page
import pypdfium2 as pdfium
import pypdfium2.raw as pdfium_c

from ..domain.models import PageContent
from ..domain.ports import ImageReader


@dataclass(frozen=True)
class Page:
    """One page, opened by two libraries: PDFium for text and pictures, pdfplumber for lines."""

    pdfium: pdfium.PdfPage
    layout: pdfplumber.page.Page
    text: str


class PageStrategy(Protocol):
    def fits(self, page: Page) -> bool: ...
    def read(self, page: Page) -> PageContent: ...


def clean_text(text: str) -> str:
    text = text.replace("\r\n", "\n").replace("\r", "\n").replace("\x00", "")
    text = re.sub(r"[\ufffe\u00ad\x02]\n?", "", text)  # hyphens added only to break a line
    text = re.sub(r"(?<=[a-z])-\n(?=[a-z])", "", text)  # "agree-\nment" -> "agreement"
    text = re.sub(r"[^\S\n]+", " ", text)
    return re.sub(r" ?\n ?", "\n", text).strip()


class ScannedPage:
    """Sends a picture of the page to the AI, which writes down the text."""

    def __init__(self, image_reader: ImageReader):
        self._image_reader = image_reader

    def fits(self, page: Page) -> bool:
        """Scans, text drawn as shapes, and text that comes out as garbage."""
        if page.text.count("\ufffd") > len(page.text) * 0.1:
            return True
        if sum(char.isalnum() for char in page.text) >= 30:
            return False
        shapes = 0
        for item in page.pdfium.get_objects():
            if item.type == pdfium_c.FPDF_PAGEOBJ_IMAGE:
                return True
            shapes += item.type == pdfium_c.FPDF_PAGEOBJ_PATH
        return shapes > 50

    def read(self, page: Page) -> PageContent:
        scale = min(2, 2200 / max(page.pdfium.get_size()))  # 144 dpi, less for very large pages
        jpeg = BytesIO()
        page.pdfium.render(scale=scale).to_pil().convert("RGB").save(jpeg, "JPEG", quality=85)
        return PageContent(clean_text(self._image_reader.read_page_image(jpeg.getvalue())))


class TextPage:
    """Takes the text that is stored in the PDF, and the tables that have ruled lines."""

    def fits(self, page: Page) -> bool:
        return True

    def read(self, page: Page) -> PageContent:
        return PageContent(page.text, self._tables(page.layout))

    @staticmethod
    def _tables(layout: pdfplumber.page.Page) -> list[list[list[str]]]:
        try:
            if len(layout.lines) + len(layout.rects) < 4:
                return []
            tables = []
            for table in layout.extract_tables():
                rows = [[" ".join((cell or "").split()) for cell in row] for row in table]
                rows = [row for row in rows if any(row)]
                cells = [cell for row in rows for cell in row]
                if len(rows) >= 2 and len(rows[0]) >= 2 and sum(map(bool, cells)) >= len(cells) / 2:
                    tables.append(rows)
            return tables
        except Exception:  # noqa: BLE001 - tables are a bonus, the page's text is still there
            return []
