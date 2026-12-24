"""Chạy bằng .venv/bin/python web.py rồi mở http://127.0.0.1:8765."""
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Lock

import cv2
import numpy as np
from ultralytics import YOLO
from ultralytics.utils import YAML

from kiem_tra import ROOT

HOST = "127.0.0.1"
PORT = 8765
config = YAML.load(ROOT / "config/detection.yaml")
model = YOLO(ROOT / config["weights"])
lock = Lock()


class Handler(BaseHTTPRequestHandler):
    def reply(self, content_type, data):
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path != "/":
            return self.send_error(404)
        self.reply("text/html; charset=utf-8", (ROOT / "web.html").read_bytes())

    def do_POST(self):
        if self.path != "/detect":
            return self.send_error(404)
        if self.headers.get("Origin") not in (f"http://{HOST}:{PORT}", f"http://localhost:{PORT}"):
            return self.send_error(403)
        if self.headers.get("Content-Type") != "image/jpeg":
            return self.send_error(415)
        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return self.send_error(400)
        if not 0 < size <= 2_000_000:
            return self.send_error(413)
        data = self.rfile.read(size)
        if len(data) != size or not data.startswith(b"\xff\xd8"):
            return self.send_error(400)
        frame = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
        if frame is None or max(frame.shape[:2]) > 1280:
            return self.send_error(400)
        with lock:
            result = model.predict(frame, conf=config["confidence"], verbose=False)[0]
            boxes = [dict(label=result.names[int(cls)], score=score, rect=[x, y, right, bottom])
                     for x, y, right, bottom, score, cls in result.boxes.data.tolist()]
        self.reply("application/json", json.dumps(boxes).encode())

    def log_request(self, code="-", size="-"):
        if code != 200:
            super().log_request(code, size)


if __name__ == "__main__":
    with ThreadingHTTPServer((HOST, PORT), Handler) as server:
        print(f"Mở http://{HOST}:{PORT}  •  Ctrl+C để dừng")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
