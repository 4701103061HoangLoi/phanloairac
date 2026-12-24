import json
from pathlib import Path
from tempfile import NamedTemporaryFile

import cv2
import numpy as np

FILE = Path(__file__).resolve().parent / "config/bin_roi.json"
IDS = {"bin_plastic", "bin_paper", "bin_general"}


def cross(a, b, c):
    return (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])


def intersects(a, b, c, d):
    for i in (0, 1):
        if max(a[i], b[i]) < min(c[i], d[i]) or max(c[i], d[i]) < min(a[i], b[i]):
            return False
    return cross(a,b,c)*cross(a,b,d) <= 0 and cross(c,d,a)*cross(c,d,b) <= 0


def inside(points, point):
    return cv2.pointPolygonTest(np.array(points, dtype=np.int32), tuple(point), False) >= 0


LIMITS = {
    "chai_nhua": (10, 100), "giay": (10, 100), "rac_khac": (10, 100),
    "minArea": (0, 100), "maxArea": (0, 100), "maxAspect": (1, 100),
    "stableFrames": (3, 15), "stillMs": (300, 10000),
}


def validate_filters(filters, w, h, bins):
    if not isinstance(filters, dict) or set(filters) != LIMITS.keys() | {"zone"}:
        raise ValueError("Thiếu thông số bộ lọc.")
    for key, (low, high) in LIMITS.items():
        value = filters[key]
        if type(value) not in (int, float) or not low <= value <= high:
            raise ValueError(f"Thông số {key} phải nằm trong khoảng {low}–{high}.")
    if type(filters["stableFrames"]) is not int or filters["minArea"] >= filters["maxArea"]:
        raise ValueError("Số khung phải nguyên và diện tích tối thiểu phải nhỏ hơn tối đa.")
    zone = filters["zone"]
    if zone is None:
        return
    if not isinstance(zone, list) or len(zone) != 4 or any(type(v) is not int for v in zone):
        raise ValueError("Vùng nhận diện không hợp lệ.")
    x1, y1, x2, y2 = zone
    if not (0 <= x1 < x2 < w and 0 <= y1 < y2 < h):
        raise ValueError("Kéo từ góc này sang góc đối diện để tạo vùng nhận diện.")
    for item in bins:
        if any(not (x1 <= x <= x2 and y1 < y <= y2) for x, y in item["polygon"]):
            raise ValueError("Vùng nhận diện phải bao trọn ba miệng thùng và có khoảng trống phía trên.")


def validate(data):
    if not isinstance(data, dict) or set(data) - {"filters"} != {"image_width", "image_height", "bins"}:
        raise ValueError("Sai cấu trúc cấu hình.")
    w, h, bins = data["image_width"], data["image_height"], data["bins"]
    if not all(type(n) is int and 1 <= n <= 1280 for n in (w, h)):
        raise ValueError("Kích thước ảnh không hợp lệ.")
    if not isinstance(bins, list) or len(bins) != 3 or not all(
        isinstance(b, dict) and set(b) == {"id", "polygon"} and isinstance(b["id"], str)
        for b in bins
    ) or {b["id"] for b in bins} != IDS:
        raise ValueError("Chọn ba loại rác khác nhau.")
    previous = []
    for i, item in enumerate(bins, 1):
        p = item["polygon"]
        if not isinstance(p, list) or not 4 <= len(p) <= 64:
            raise ValueError(f"Thùng {i} cần từ 4 đến 64 điểm.")
        if not all(isinstance(v, list) and len(v) == 2 and
                   all(type(x) is int for x in v) and 0 <= v[0] < w and 0 <= v[1] < h for v in p):
            raise ValueError(f"Tọa độ thùng {i} không hợp lệ.")
        edges = list(zip(p, p[1:] + p[:1]))
        for k, (a, b) in enumerate(edges):
            if not cross(p[k-1], a, b):
                raise ValueError(f"Thùng {i} có điểm trùng hoặc ba điểm liên tiếp thẳng hàng.")
            for j in range(k+2, len(p)):
                if not (k == 0 and j == len(p)-1) and intersects(a, b, *edges[j]):
                    raise ValueError(f"Thùng {i} có cạnh tự cắt. Vẽ các điểm theo thứ tự quanh miệng thùng.")
        for j, (q, other) in enumerate(previous, 1):
            if inside(p, q[0]) or inside(q, p[0]) or any(
                intersects(*e, *f) for e in edges for f in other
            ):
                raise ValueError(f"Thùng {j} và {i} chạm hoặc chồng nhau. Hãy tách hai vùng.")
        previous.append((p, edges))
    if "filters" in data:
        validate_filters(data["filters"], w, h, bins)
    return data


def load():
    if not FILE.exists():
        return None
    return validate(json.loads(FILE.read_text(encoding="utf-8")))


def save(data):
    validate(data)
    with NamedTemporaryFile(dir=FILE.parent, delete=False) as f:
        temp = Path(f.name)
    try:
        temp.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
        temp.replace(FILE)
    finally:
        temp.unlink(missing_ok=True)
