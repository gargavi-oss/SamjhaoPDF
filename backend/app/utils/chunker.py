"""Splits a page into passages."""
import re

from ..domain.models import PageContent

BREAKS = ["\n\n", ".\n", ". ", "\n", " "]  # best place to cut first


class Chunker:
    def __init__(self, size: int, overlap: int):
        self._size = size
        self._overlap = overlap

    def split(self, page: PageContent) -> list[str]:
        passages = self.split_text(page.text)
        for table in page.tables:
            passages += self.split_table(table)
        return passages

    def split_text(self, text: str) -> list[str]:
        """Pieces of up to `size` characters, cut at the end of a sentence if possible.

        Neighbours share about `overlap` characters, so a sentence that is cut in
        one piece is usually whole in the next.
        """
        pieces = []
        start = 0
        while start < len(text):
            end = min(start + self._size, len(text))
            if end < len(text):
                for mark in BREAKS:
                    found = text.rfind(mark, start + self._size // 2, end)
                    if found != -1:
                        end = found + len(mark)
                        break
            pieces.append(text[start:end].strip())
            if end == len(text):
                break
            next_start = end - self._overlap
            space = re.search(r"\s", text[next_start:end])
            start = next_start + space.end() if space else next_start
        return [piece for piece in pieces if piece]

    def split_table(self, rows: list[list[str]]) -> list[str]:
        """The table as text. Long tables are split, and every piece repeats the header."""

        def line(row: list[str]) -> str:
            return "| " + " | ".join(row) + " |"

        header = line(rows[0])
        pieces, current = [], header
        for row in rows[1:]:
            text = line(row)
            if len(current) + len(text) > self._size and current != header:
                pieces.append(current)
                current = header
            current += "\n" + text
        return [*pieces, current]
