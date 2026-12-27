"""Opens PDF files and reads them page by page."""
from collections.abc import Iterator
from contextlib import contextmanager
from io import BytesIO

import pdfplumber
import pypdf
import pypdfium2 as pdfium

from ..domain.errors import InvalidInput
from ..domain.models import PageContent
from .strategies import Page, PageStrategy, clean_text


class PdfFileReader:
    def __init__(self, strategies: list[PageStrategy]):
        self._strategies = strategies

    def count_pages(self, content: bytes) -> int:
        try:
            return len(pypdf.PdfReader(BytesIO(content)).pages)
        except Exception as exc:  # damaged files fail in many different ways
            raise InvalidInput("Couldn't read this file. Is it a PDF without a password?") from exc

    @contextmanager
    def open(self, content: bytes, first: int) -> Iterator[Iterator[PageContent]]:
        """PDFium can't be used from two threads at once, so only the worker may call this."""
        with pdfium.PdfDocument(content) as document, pdfplumber.open(BytesIO(content)) as layout:
            yield (
                self._read(document[index], layout.pages[index])
                for index in range(first - 1, len(document))
            )

    def _read(self, page: pdfium.PdfPage, layout) -> PageContent:
        opened = Page(page, layout, clean_text(page.get_textpage().get_text_bounded()))
        try:
            strategy = next(s for s in self._strategies if s.fits(opened))
            return strategy.read(opened)
        finally:
            layout.close()  # frees the page's memory
