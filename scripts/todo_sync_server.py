"""Lightweight local HTTP server for 2-way RetroDesk <-> PhoneBox to-do sync."""

from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import os
import threading
import time
import urllib.request

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TODOS_FILE = os.path.join(ROOT_DIR, "todos.json")
PHONEBOX_PUSH_URL = "http://127.0.0.1:8765/api/push/retrodesk_todos"
PORT = 8799

LOCK = threading.Lock()


def sort_todos(todos):
    if not isinstance(todos, list):
        return todos
    return sorted(todos, key=lambda t: bool(t.get("done")) if isinstance(t, dict) else False)


def load_todos():
    if not os.path.exists(TODOS_FILE):
        return None
    try:
        with open(TODOS_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            return sort_todos(data) if isinstance(data, list) else None
    except Exception:
        return None


def save_todos_file(todos):
    with open(TODOS_FILE, "w", encoding="utf-8") as f:
        json.dump(sort_todos(todos), f, ensure_ascii=False, indent=2)


def push_to_phonebox(todos):
    if todos is None:
        return
    try:
        payload = json.dumps(todos, ensure_ascii=False).encode("utf-8")
        req = urllib.request.Request(
            PHONEBOX_PUSH_URL,
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        urllib.request.urlopen(req, timeout=2).read()
    except Exception:
        pass


class Handler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        return

    def _send_json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        if self.path.startswith("/todos"):
            with LOCK:
                todos = load_todos()
            self._send_json(200, {"todos": todos})
            return

        if self.path.startswith("/toggle"):
            try:
                idx_str = self.path.split("index=")[-1].split("&")[0]
                idx = int(idx_str)
            except Exception:
                self._send_json(400, {"error": "invalid index"})
                return
            with LOCK:
                todos = load_todos() or []
                if 0 <= idx < len(todos):
                    todos[idx]["done"] = not bool(todos[idx].get("done"))
                    todos = sort_todos(todos)
                    save_todos_file(todos)
                    threading.Thread(target=push_to_phonebox, args=(todos,), daemon=True).start()
                    self._send_json(200, {"ok": True, "todos": todos})
                else:
                    self._send_json(404, {"error": "index out of range"})
            return

        self._send_json(404, {"error": "not found"})

    def do_POST(self):
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length) if length > 0 else b"{}"
        try:
            body = json.loads(raw.decode("utf-8"))
        except Exception:
            self._send_json(400, {"error": "invalid json"})
            return

        if self.path.startswith("/todos"):
            todos = body.get("todos")
            if not isinstance(todos, list):
                self._send_json(400, {"error": "todos must be list"})
                return
            todos = sort_todos(todos)
            with LOCK:
                save_todos_file(todos)
            threading.Thread(target=push_to_phonebox, args=(todos,), daemon=True).start()
            self._send_json(200, {"ok": True})
            return

        self._send_json(404, {"error": "not found"})


def initial_push():
    for _ in range(5):
        todos = load_todos()
        if todos is not None:
            push_to_phonebox(todos)
            return
        time.sleep(2)


if __name__ == "__main__":
    threading.Thread(target=initial_push, daemon=True).start()
    server = HTTPServer(("127.0.0.1", PORT), Handler)
    server.serve_forever()
