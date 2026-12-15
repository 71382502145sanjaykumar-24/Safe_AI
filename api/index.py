"""Vercel Serverless Entrypoint for SAFEWAY AI Flask Backend."""

import sys
import traceback
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

try:
    from backend.app import app  # noqa: E402, F401
except Exception:
    from flask import Flask, jsonify

    err_trace = traceback.format_exc()
    app = Flask(__name__)

    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def startup_error(path: str):
        return jsonify({"error": "Backend startup failed", "traceback": err_trace}), 500
