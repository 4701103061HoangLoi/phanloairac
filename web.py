"""Chạy bằng .venv/bin/python web.py rồi mở http://127.0.0.1:8765."""
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Lock

import cv2
import numpy as np
from ultralytics import YOLO
from ultralytics.utils import YAML

from kiem_tra import ROOT
import roi

HOST = "127.0.0.1"
PORT = 8765
config = YAML.load(ROOT / "config/detection.yaml")
model = YOLO(ROOT / config["weights"])
lock = Lock()


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    disable_nagle_algorithm = True

    def reply(self, content_type, data, status=200):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path in ("/tracking.mjs", "/config/tracking.mjs", "/game.mjs"):
            return self.reply("text/javascript; charset=utf-8", (ROOT / self.path[1:]).read_bytes())
        if self.path == "/roi":
            return self.roi_request()
        if self.path != "/":
            return self.send_error(404)
        self.reply("text/html; charset=utf-8", (ROOT / "web.html").read_bytes())

    def roi_request(self, body=None):
        try:
            if body is None:
                result = roi.load()
            else:
                result = json.loads(body)
                roi.save(result)
        except (json.JSONDecodeError, UnicodeError, RecursionError):
            return self.reply("text/plain; charset=utf-8", "Không đọc được JSON cấu hình.".encode(), 400)
        except ValueError as error:
            return self.reply("text/plain; charset=utf-8", str(error).encode(), 400)
        except OSError:
            return self.send_error(500)
        self.reply("application/json", json.dumps(result).encode())

    def do_POST(self):
        if self.path not in ("/detect", "/roi"):
            return self.send_error(404)
        if self.headers.get("Origin") not in (f"http://{HOST}:{PORT}", f"http://localhost:{PORT}"):
            return self.send_error(403)
        is_roi = self.path == "/roi"
        if self.headers.get("Content-Type") != ("application/json" if is_roi else "image/jpeg"):
            return self.send_error(415)
        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return self.send_error(400)
        if not 0 < size <= (16384 if is_roi else 2_000_000):
            return self.send_error(413)
        data = self.rfile.read(size)
        if len(data) != size:
            return self.send_error(400)
        if is_roi:
            return self.roi_request(data)
        if not data.startswith(b"\xff\xd8"):
            return self.send_error(400)
        frame = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
        if frame is None or max(frame.shape[:2]) > 1280:
            return self.send_error(400)
        confidence = config["confidence"]
        if "X-Min-Confidence" in self.headers:
            try:
                confidence = float(self.headers["X-Min-Confidence"]) / 100
            except ValueError:
                return self.send_error(400)
            if not 0.1 <= confidence <= 1:
                return self.send_error(400)
        # Match the webcam preset, keeping YOLO input aligned to its stride.
        size = max(384, min(640, (max(frame.shape[:2]) + 31) // 32 * 32))
        with lock:
            result = model.predict(frame, imgsz=size, conf=confidence, verbose=False)[0]
            boxes = [dict(label=result.names[int(cls)], score=score, rect=[x, y, right, bottom])
                     for x, y, right, bottom, score, cls in result.boxes.data.tolist()]
        self.reply("application/json", json.dumps(boxes).encode())

    def log_request(self, code="-", size="-"):
        if code != 200:
            super().log_request(code, size)


if __name__ == "__main__":
    with ThreadingHTTPServer((HOST, PORT), Handler) as server:
        # Khởi tạo YOLO trước khi nhận khung hình đầu tiên của lượt chơi.
        model.predict(np.zeros((288, 512, 3), dtype=np.uint8), imgsz=512, verbose=False)
        print(f"Mở http://{HOST}:{PORT}  •  Ctrl+C để dừng")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
