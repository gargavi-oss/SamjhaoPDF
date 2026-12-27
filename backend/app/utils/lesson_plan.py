"""Turns the AI's list of lessons into a plan that covers every page."""
from ..domain.models import LessonPlan, PageSample

LESSON_CHARS = 7_000  # about how much text one lesson teaches
MOST_CHARS = 30_000  # a longer lesson is split, so that nothing is skipped
MOST_LESSONS = 60


def lesson_count(pages: list[PageSample]) -> int:
    chars = sum(page.chars for page in pages)
    return max(1, min(MOST_LESSONS, len(pages), round(chars / LESSON_CHARS)))


def make_plan(suggested: object, pages: list[PageSample]) -> list[LessonPlan]:
    """`suggested` comes from the AI, so it can be anything. The pages decide what is possible."""
    starts = _valid_starts(suggested, pages) or _even_starts(pages)
    starts[0] = (starts[0][0], pages[0].page)  # begin at the beginning

    plan: list[LessonPlan] = []
    for i, (title, first) in enumerate(starts):
        last = starts[i + 1][1] - 1 if i + 1 < len(starts) else pages[-1].page
        plan += _split(title, [page for page in pages if first <= page.page <= last])
    return plan


def _valid_starts(suggested: object, pages: list[PageSample]) -> list[tuple[str, int]]:
    known = {page.page for page in pages}
    starts: dict[int, str] = {}
    for item in suggested if isinstance(suggested, list) else []:
        if not isinstance(item, dict):
            continue
        title, page = item.get("title"), item.get("first_page")
        if isinstance(title, str) and title.strip() and isinstance(page, int) and page in known:
            # Two topics that start on one page become one lesson.
            both = f"{starts[page]}; {title.strip()}" if page in starts else title.strip()
            starts[page] = both[:200]
    return [(title, page) for page, title in sorted(starts.items())]


def _even_starts(pages: list[PageSample]) -> list[tuple[str, int]]:
    size = -(-len(pages) // lesson_count(pages))
    groups = [pages[i : i + size] for i in range(0, len(pages), size)]
    return [(f"{group[0].page}–{group[-1].page}", group[0].page) for group in groups]


def _split(title: str, pages: list[PageSample]) -> list[LessonPlan]:
    parts: list[list[PageSample]] = [[]]
    for page in pages:
        if parts[-1] and sum(p.chars for p in parts[-1]) + page.chars > MOST_CHARS:
            parts.append([])
        parts[-1].append(page)
    return [
        LessonPlan(
            title if len(parts) == 1 else f"{title} ({n}/{len(parts)})", part[0].page, part[-1].page
        )
        for n, part in enumerate(parts, 1)
    ]
