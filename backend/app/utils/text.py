"""Helpers for file names and for what the AI sends back."""
import json
import re
from collections.abc import Callable
from typing import TypeVar

from ..domain.models import Passage

T = TypeVar("T")


def title_from(filename: str) -> str:
    """ "rent_agreement-2026.pdf" -> "rent agreement 2026" """
    return re.sub(r"[_\-.]+", " ", re.sub(r"\.pdf$", "", filename, flags=re.IGNORECASE)).strip()


def parse_json_object(text: str) -> dict:
    """Read the JSON object in an AI reply, ignoring any text around it. {} if there is none."""
    try:
        value = json.loads(text[text.index("{") : text.rindex("}") + 1])
    except ValueError:
        return {}
    return value if isinstance(value, dict) else {}


CITATION = r"\[(\d+(?:\s*,\s*\d+)*)\]"
# In code and formulas, "[2]" is an index and not a citation.
PROTECTED = re.compile(r"(```.*?```|`[^`\n]*`|\$\$.*?\$\$|\$[^$\n]+\$)", re.S)


def _outside_code(text: str, change: Callable[[str], str]) -> str:
    parts = PROTECTED.split(text)
    parts[::2] = map(change, parts[::2])  # the odd parts are code and formulas
    return "".join(parts)


def remove_citations(answer: str) -> str:
    return _outside_code(answer, lambda text: re.sub(r"\s*" + CITATION, "", text))


def match_citations(answer: str, passages: list[T]) -> tuple[str, list[T]]:
    """Keep only the passages that the answer cites, and number them 1, 2, 3 in order of use."""
    order: list[int] = []

    def renumber(match: re.Match) -> str:
        numbers = [int(n) for n in match[1].split(",")]
        if not all(1 <= n <= len(passages) for n in numbers):
            return match[0]  # not a citation, for example "[2024]"
        for n in numbers:
            if n not in order:
                order.append(n)
        return "".join(f"[{order.index(n) + 1}]" for n in dict.fromkeys(numbers))

    answer = _outside_code(answer, lambda text: re.sub(CITATION, renumber, text))
    return answer, [passages[n - 1] for n in order]


def number_passages(passages: list[Passage]) -> str:
    """Passages as the AI sees them, numbered so that it can cite them."""
    return "\n\n".join(
        f"[{n}] {p.filename}, page {p.page}\n{p.content}" for n, p in enumerate(passages, 1)
    )
