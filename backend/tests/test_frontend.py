"""One server for the API and the built frontend."""
import pytest
from fastapi.testclient import TestClient

from app.factory import create_app


@pytest.fixture
def browser(world, tmp_path):
    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<title>SamjhaoPDF</title>")
    (tmp_path / "assets" / "app.js").write_text("1")
    world.container.settings.frontend_dir = str(tmp_path)
    return TestClient(create_app(world.container))


@pytest.mark.parametrize("path", ["/", "/documents/5", "/login"])
def test_every_page_opens_the_app(browser, path):
    response = browser.get(path)
    assert "SamjhaoPDF" in response.text
    assert response.headers["cache-control"] == "no-cache"


def test_files_and_the_api_keep_working(browser):
    assert "immutable" in browser.get("/assets/app.js").headers["cache-control"]
    assert browser.get("/assets/old.js").status_code == 404
    assert browser.get("/api/health").json() == {"status": "ok"}
    assert browser.get("/api/documents").status_code == 401
    assert browser.get("/api/nothing").status_code == 404


def test_the_app_can_be_added_to_the_home_screen(browser, tmp_path):
    (tmp_path / "manifest.webmanifest").write_text("{}")
    response = browser.get("/manifest.webmanifest")
    assert response.headers["content-type"].startswith("application/manifest+json")
