"""Keeps the layers apart: the core must not depend on the outside world."""
import re
from pathlib import Path

APP = Path(__file__).parent.parent / "app"
OUTSIDE = r"fastapi|psycopg|pgvector|openai|google|sentence_transformers|torch|pypdf|pdfplumber|pypdfium2"
OUTER_LAYERS = r"db|integrations|pdf|controllers|routes|middleware|schemas|container|config"


def test_the_core_does_not_import_the_outside_world():
    wrong = [
        f"{path.relative_to(APP)}: {line}"
        for folder in ("domain", "services", "agent", "utils")
        for path in (APP / folder).glob("*.py")
        for line in path.read_text().splitlines()
        if re.match(rf"\s*(from|import) ({OUTSIDE})\b|\s*from \.\.({OUTER_LAYERS})\b", line)
    ]
    assert wrong == []
