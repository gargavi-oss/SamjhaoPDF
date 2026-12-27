"""The adapters around the AI models."""
import pytest

from app.domain.errors import AIRateLimited
from app.integrations.ai import ChatWithBackup, skip_thoughts


class Model:
    def __init__(self, *pieces):
        self.pieces = pieces

    def stream(self, *_):
        for piece in self.pieces:
            if isinstance(piece, Exception):
                raise piece
            yield piece


@pytest.mark.parametrize(
    "pieces",
    [
        ["Hello", " there"],
        ["<tho", "ught>Let me", " think</thou", "ght>\n\n", "Hello", " there"],
        ["<think>x</think>Hello there"],
        ["\n", "Hello there"],
    ],
)
def test_thoughts_are_left_out(pieces):
    assert "".join(skip_thoughts(pieces)) == "Hello there"


def test_other_tags_are_kept():
    assert "".join(skip_thoughts(["<", "b>Hi"])) == "<b>Hi"


def test_the_backup_steps_in_only_before_the_first_word():
    busy = AIRateLimited("busy")
    assert ChatWithBackup(Model(busy), Model("From", " backup")).reply("", "") == "From backup"
    with pytest.raises(AIRateLimited):
        ChatWithBackup(Model("Half", busy), Model("From backup")).reply("", "")
