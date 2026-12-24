# Kiểm tra nhận diện rác qua webcam

Bản thử nghiệm hiển thị khung nhận diện, tên loại rác và độ tin cậy. Bạn có thể thử với chai nhựa, giấy và rác khác như túi nylon. Bản này chưa theo dõi vật thể rơi hoặc tính điểm.

## Chạy nhanh trên máy đã cài đặt

Mở terminal tại thư mục chứa `web.py`. Nếu đây là lần đầu cài trên máy mới, làm theo [phần chuẩn bị](#chuẩn-bị-trên-máy-mới) trước.

**Linux hoặc macOS**

```bash
.venv/bin/python web.py
```

**Windows PowerShell**

```powershell
.\.venv\Scripts\python.exe web.py
```

1. Giữ terminal chạy và mở [http://127.0.0.1:8765](http://127.0.0.1:8765) trên cùng máy. Mở trực tiếp `web.html` sẽ không kết nối được với YOLO.
2. Nhấn **Bật camera** và chọn **Cho phép** khi trình duyệt hỏi quyền truy cập.
3. Đưa lần lượt từng vật vào giữa khung hình ở nơi đủ sáng. Giữ yên vài giây, rồi thử đổi góc hoặc khoảng cách.
4. Kiểm tra xem hình có cập nhật khi bạn di chuyển vật, khung có bao quanh vật và nhãn có đúng không. Nếu hình vẫn chuyển động nhưng hiện **Chưa phát hiện vật thể**, camera đã hoạt động. Model chưa tìm thấy vật vượt ngưỡng nhận diện.
5. Nhấn **Tắt camera**, rồi nhấn **Ctrl+C** trong terminal để dừng máy chủ.

Trang web gửi khung hình đến chương trình Python trên cùng máy để xử lý. Chương trình không lưu ảnh webcam.

## Chuẩn bị trên máy mới

Cài Python 3 và mở terminal tại thư mục dự án. Chỉ cần tạo môi trường nếu chưa có `.venv`.

**Linux hoặc macOS**

```bash
python3 -m venv .venv
.venv/bin/python -m pip install ultralytics opencv-python numpy
```

**Windows PowerShell**

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install ultralytics opencv-python numpy
```

Cả hai chương trình đọc đường dẫn model từ [config/detection.yaml](config/detection.yaml). Git bỏ qua các tệp `.pt`, nên khi lấy mã nguồn về máy mới, bạn cần chép thêm bản `best.pt` đã huấn luyện từ nguồn tin cậy.

- Nếu giữ nguyên cấu hình, đặt tệp tại `dataset/runs/detect/waste_sorting/weights/best.pt`.
- Nếu đặt `best.pt` cạnh `web.py`, sửa dòng đầu của cấu hình thành `weights: best.pt`.

Sau đó quay lại [phần chạy nhanh](#chạy-nhanh-trên-máy-đã-cài-đặt).

## Kiểm tra trực tiếp bằng OpenCV

Tắt camera trên trang web trước để tránh hai chương trình cùng dùng webcam. Chạy một trong hai lệnh dưới đây, rồi nhấn **Q** hoặc **Esc** trong cửa sổ camera để thoát.

```bash
# Linux hoặc macOS
.venv/bin/python kiem_tra.py

# Windows PowerShell
.\.venv\Scripts\python.exe kiem_tra.py
```

## Xử lý sự cố

| Hiện tượng | Cách kiểm tra |
|---|---|
| Không mở được trang | Kiểm tra terminal còn chạy và địa chỉ có đúng cổng `8765` không. Nếu báo thiếu `best.pt`, kiểm tra đường dẫn ở phần chuẩn bị. |
| Camera không mở hoặc mở nhầm thiết bị | Kiểm tra quyền camera trong hệ điều hành và trình duyệt, đóng ứng dụng khác đang dùng webcam. Chọn lại camera trong trình duyệt hoặc thêm `--camera 1` vào lệnh chạy `kiem_tra.py`. |
| Có hình nhưng bỏ sót vật hoặc nhận nhầm | Thử nền đơn giản và ánh sáng đều. Ngưỡng `confidence` mặc định là `0.35`. Giảm ngưỡng để thử phát hiện thêm vật, tăng ngưỡng để lọc bớt dự đoán yếu. Khởi động lại chương trình sau khi sửa cấu hình. |
