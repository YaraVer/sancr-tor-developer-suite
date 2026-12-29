"""Локальный редактор карт. Запуск: python map_editor.py  (только стандартная библиотека)."""
import json, mimetypes, re, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parent
ASSETS, MAPS, PORT = ROOT / "assets", ROOT / "maps", 0

class H(BaseHTTPRequestHandler):
    def send(self, body, ctype="application/json", code=200):
        if not isinstance(body, bytes):
            body = (body if isinstance(body, str) else json.dumps(body, ensure_ascii=False)).encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def map_file(self, name):
        return MAPS / (re.sub(r"[^\w\- ]", "_", name) + ".json")

    def do_GET(self):
        p = unquote(urlparse(self.path).path)
        if p == "/":
            return self.send((ROOT / "editor.html").read_bytes(), "text/html; charset=utf-8")
        if p == "/style.css" or p.startswith("/js/"):
            f = (ROOT / p.lstrip("/")).resolve()
            if f.is_file() and (f == ROOT / "style.css" or f.parent == ROOT / "js"):
                ctype = "text/css" if f.suffix == ".css" else "text/javascript"
                return self.send(f.read_bytes(), ctype + "; charset=utf-8")
            return self.send("нет", "text/plain; charset=utf-8", 404)
        if p == "/api/assets":
            return self.send(sorted(f.relative_to(ASSETS).as_posix() for f in ASSETS.rglob("*")
                                    if f.suffix.lower() in (".png", ".webp", ".jpg", ".gif")))
        if p == "/api/items":
            return self.send([json.loads(f.read_text(encoding="utf-8")) for f in (ROOT / "items").rglob("*.json")])
        if p == "/api/maps":
            return self.send(sorted(f.stem for f in MAPS.glob("*.json")))
        if p.startswith("/api/map/"):
            f = self.map_file(p[9:])
        else:
            f = (ROOT / p.lstrip("/")).resolve()
            if ASSETS not in f.parents:
                return self.send("нет", "text/plain; charset=utf-8", 404)
        if not f.is_file():
            return self.send("нет", "text/plain; charset=utf-8", 404)
        self.send(f.read_bytes(), mimetypes.guess_type(f.name)[0] or "application/octet-stream")

    def do_POST(self):
        # только запросы самой страницы редактора
        m = re.fullmatch(r"/api/item/([\w-]+)/([\w-]+)", unquote(self.path))
        if m and self.headers.get("Content-Type") == "application/json":
            data = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            f = ROOT / "items" / m[1] / (m[2] + ".json")
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
            return self.send({"ok": True})
        if self.headers.get("Content-Type") != "application/json" or not self.path.startswith("/api/map/"):
            return self.send({}, code=403)
        data = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        self.map_file(unquote(self.path[9:])).write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
        self.send({"ok": True})

    def log_message(self, *a):
        pass

if __name__ == "__main__":
    ASSETS.mkdir(exist_ok=True)
    MAPS.mkdir(exist_ok=True)
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), H)
    PORT = srv.server_port
    print(f"Редактор: http://127.0.0.1:{PORT}  (Ctrl+C — выход)")
    webbrowser.open(f"http://127.0.0.1:{PORT}")
    srv.serve_forever()
