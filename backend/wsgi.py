"""Production WSGI entry point for Gunicorn / uWSGI."""
import os
import sys

BACKEND_DIR = os.path.abspath(os.path.dirname(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(BACKEND_DIR, '..'))

for path in (PROJECT_ROOT, BACKEND_DIR):
    while path in sys.path:
        sys.path.remove(path)
sys.path.insert(0, PROJECT_ROOT)
sys.path.insert(0, BACKEND_DIR)

from app import app  # noqa: E402, F401
