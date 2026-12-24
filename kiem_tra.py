"""Thử YOLO bằng webcam hoặc ảnh có sẵn."""
import argparse
from pathlib import Path

import cv2
from ultralytics.utils import YAML
from ultralytics import YOLO

ROOT = Path(__file__).resolve().parent


def main():
    config = YAML.load(ROOT / "config/detection.yaml")
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group()
    source.add_argument("--camera", type=int, default=0, help="Chỉ số webcam")
    source.add_argument("--image", type=Path, help="Ảnh cần kiểm tra")
    parser.add_argument("--conf", type=float, default=config["confidence"])
    args = parser.parse_args()
    if not 0 <= args.conf <= 1:
        parser.error("--conf phải nằm trong khoảng 0 đến 1")
    weights = ROOT / config["weights"]
    if not weights.is_file():
        parser.error(f"Không tìm thấy {weights}")
    model = YOLO(weights)

    def detect(frame):
        return model.predict(frame, conf=args.conf, verbose=False)[0]

    if args.image:
        frame = cv2.imread(str(args.image))
        if frame is None:
            parser.error(f"Không đọc được ảnh {args.image}")
        result = detect(frame)
        for box in result.boxes:
            print(f"{result.names[int(box.cls.item())]} {box.conf.item():.1%}")
        if not len(result.boxes):
            print("Không phát hiện vật thể ở ngưỡng hiện tại.")
        folder = ROOT / "ket_qua"
        folder.mkdir(exist_ok=True)
        output = folder / (args.image.stem + ".jpg")
        if output.resolve() == args.image.resolve():
            parser.error("Hãy chọn ảnh gốc ngoài thư mục ket_qua")
        if not cv2.imwrite(str(output), result.plot()):
            raise SystemExit(f"Không lưu được {output}")
        print(output)
        return

    camera = cv2.VideoCapture(args.camera)
    title = "Phan loai rac - Q / Esc de thoat"
    try:
        if not camera.isOpened():
            raise SystemExit(f"Không mở được camera {args.camera}. Kiểm tra quyền camera hoặc thử --camera 1.")
        while True:
            ok, frame = camera.read()
            if not ok:
                raise SystemExit("Không đọc được hình từ camera.")
            cv2.imshow(title, detect(frame).plot())
            if cv2.waitKey(1) & 0xFF in (27, ord("q"), ord("Q")):
                break
            if cv2.getWindowProperty(title, cv2.WND_PROP_VISIBLE) < 1:
                break
    finally:
        camera.release()
        cv2.destroyAllWindows()


if __name__ == "__main__":
    main()
