"""Starts the real app. API docs: http://localhost:8000/docs"""
from .config import load_settings
from .container import build_container
from .factory import create_app

app = create_app(build_container(load_settings()))
