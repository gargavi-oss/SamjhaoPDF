from app.pdf.strategies import clean_text
from app.utils.chunker import Chunker
from app.utils.text import match_citations, remove_citations, title_from


def test_split_text_loses_nothing_and_respects_the_size():
    text = "\n".join(f"Sentence number {i} is here." for i in range(400))
    pieces = Chunker(1200, 200).split_text(text)
    assert max(map(len, pieces)) <= 1200
    assert all(f"number {i} is here." in "\n".join(pieces) for i in range(400))


def test_every_piece_of_a_long_table_has_the_header():
    rows = [["Item", "Fee"], *([f"Locker {i}", str(i)] for i in range(100))]
    pieces = Chunker(300, 0).split_table(rows)
    assert len(pieces) > 1
    assert all(piece.startswith("| Item | Fee |\n") for piece in pieces)


def test_citations_are_renumbered_in_order_of_use():
    text, sources = match_citations("a [3] b [1, 3] c [2024] d [9]", ["x", "y", "z"])
    assert (text, sources) == ("a [1] b [2][1] c [2024] d [9]", ["z", "x"])


def test_code_and_formulas_are_not_citations():
    text, sources = match_citations("a [2] `x[1]` $y[1]$\n```\nz[1]\n```\nb [1]", ["p", "q"])
    assert text == "a [1] `x[1]` $y[1]$\n```\nz[1]\n```\nb [2]"
    assert sources == ["q", "p"]
    assert remove_citations("a [2] `x[1]`") == "a `x[1]`"


def test_small_helpers():
    assert clean_text("the agree-\nment  ends\r\nnow") == "the agreement ends\nnow"
    assert title_from("rent_agreement-2026.PDF") == "rent agreement 2026"
