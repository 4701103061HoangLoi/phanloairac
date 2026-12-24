# Thử thách phân loại rác qua webcam

Dùng chai nhựa, giấy và rác khác như vỏ bánh kẹo hoặc túi nylon để chơi. Mỗi lần thả đúng loại vào vùng miệng thùng được **10 điểm**, thả sai được **0 điểm**.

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
3. [Thiết lập ba miệng thùng](#thiết-lập-ba-miệng-thùng) rồi chọn **Lưu cấu hình**. Nếu đã có cấu hình, kiểm tra xem các vùng có khớp vị trí thực tế không.
4. Chọn **Bắt đầu chơi**. Đưa một vật vào phía trên ba thùng. Khi thấy thông báo **Đã thấy vật**, thả vào thùng bạn chọn.
5. Xem phản hồi và điểm số. Nếu sai, trò chơi gợi ý thùng phù hợp. Đợi thông báo **Sẵn sàng** trước khi đưa vật tiếp theo vào khung hình.
6. Chọn **Kết thúc** để xem điểm, số lượt đúng, sai và tỉ lệ đúng. Chọn **Chơi lại** để bắt đầu từ 0 điểm hoặc **Về thiết lập** để chỉnh vị trí thùng.
7. Nhấn **Tắt camera**, rồi nhấn **Ctrl+C** trong terminal để dừng máy chủ.

### Điều khiển ván chơi

- Ván chơi kéo dài đến khi bạn kết thúc. Chỉ lượt thả được xác nhận mới vào lịch sử. Điểm và lịch sử chỉ giữ trong ván hiện tại.
- **Tạm dừng** ngừng nhận diện và giữ điểm. Chuyển sang tab khác cũng tạm dừng ván. Camera vẫn mở. Dọn vật khỏi vùng thả rồi nhấn **Tiếp tục**. Lượt chưa xác nhận sẽ bị bỏ qua.
- **Kiểm tra nhận diện** là chế độ thử riêng, không cộng điểm. Khi chơi, vùng sáng xanh báo đúng, màu cam báo sai. Kết quả dựa trên nhãn YOLO và quỹ đạo qua vùng miệng thùng.
- Tắt camera trong lúc chơi sẽ kết thúc ván và hiển thị tổng kết.

Trang web gửi khung hình đến chương trình Python trên cùng máy để xử lý. Chương trình không lưu ảnh webcam.

## Thiết lập ba miệng thùng

1. Cố định webcam cao hơn miệng thùng, hướng chếch xuống để thấy cả ba miệng thùng và khoảng trống phía trên.
2. Chọn **Thùng 1** rồi chọn loại rác tương ứng. Khi đổi loại, hai thùng tự hoán đổi nhãn để mỗi loại chỉ xuất hiện một lần.
3. Nhấp hoặc chạm lần lượt quanh viền miệng thùng, từ 4 đến 64 điểm. Vùng tự khép kín. Chỉ khoanh phần miệng, tránh thân thùng. Kéo điểm để chỉnh, chọn **Bỏ điểm cuối** hoặc **Vẽ lại thùng** nếu cần.
4. Lặp lại với hai thùng còn lại rồi chọn **Lưu cấu hình**. Nếu các vùng chạm nhau, chồng nhau hoặc tự cắt, sửa theo thông báo rồi lưu lại.
5. Chọn **Kiểm tra nhận diện** để xem kết quả YOLO cùng ba vùng. Chọn **Trở lại chỉnh vùng** để điều chỉnh. Sau khi chỉnh, lưu lại để bắt đầu phiên theo dõi mới.

Trang tự nạp `config/bin_roi.json` khi bật camera. Tệp lưu tọa độ pixel theo kích thước khung hình xử lý, chỉ dùng trên máy này. Nếu kích thước thay đổi, hãy vẽ lại. Khi dịch chuyển thùng hoặc camera, luôn kiểm tra vị trí trước khi dùng. **Vẽ lại cả ba** chỉ xóa bản đang chỉnh. **Nạp lại bản đã lưu** khôi phục cấu hình gần nhất.

Để thử webcam mà chưa cần đặt thùng, dùng [OpenCV](#kiểm-tra-trực-tiếp-bằng-opencv).

## Điều chỉnh tốc độ webcam

Video phát trực tiếp trong trình duyệt. Khung nhận diện cập nhật khi YOLO trả kết quả, nên có thể đi sau vật chuyển động nhanh. Bật **Debug** để xem số khung nhận diện mỗi giây và độ trễ từ lúc lấy ảnh đến khi nhận kết quả trên trình duyệt.

Đổi **Chế độ YOLO** ngay khi đang chạy, không cần vẽ lại vùng thùng.

- **Nhanh · 384 px** giảm lượng dữ liệu và thời gian xử lý trên máy yếu. Có thể bỏ sót vật nhỏ.
- **Cân bằng · 512 px** là mức mặc định khi mở trang.
- **Chi tiết · 640 px** phù hợp để thử lại khi vật ở xa hoặc khó nhận diện.

## Giảm nhận diện nhầm trên web

Sau khi thiết lập ba thùng, chọn **Vẽ vùng nhận diện** và kéo từ một góc đến góc đối diện. Khung nét đứt phải chứa cả ba miệng thùng và khoảng thả bên trên. Kéo lại để thay đổi hoặc chọn **Toàn ảnh** để bỏ giới hạn. Chương trình lọc theo tâm hộp nhận diện trên ảnh gốc. Vùng tối vẫn nằm trong ảnh gửi tới YOLO trên máy.

Mở **Bộ lọc nhận diện**, chỉnh thông số rồi nhấn **Lưu cấu hình** và **Kiểm tra nhận diện**. Để chỉnh tiếp, nhấn **Trở lại chỉnh vùng**. Các giá trị sau là điểm khởi đầu để thử trên webcam.

| Bộ lọc | Mặc định | Khi nào cần chỉnh |
|---|---|---|
| Độ tin cậy | Chai nhựa 60%, giấy 55%, rác khác 65% | Tăng riêng lớp hay báo nhầm. Giảm nếu model bỏ sót nhiều vật đúng. |
| Diện tích hộp | 0,1–30% toàn ảnh | Giảm mức tối thiểu khi vật ở xa. Tăng mức tối đa nếu vật gần camera. |
| Tỉ lệ cạnh dài / cạnh ngắn | Tối đa 8 | Tăng khi chai nằm ngang hoặc giấy gấp hẹp bị loại. |
| Xác nhận mục tiêu | 3 khung hình cùng nhãn | Tăng khi có nhận diện thoáng qua. Đưa vật vào phía trên cả ba miệng thùng trước khi thả. |
| Nền đứng yên | 1.800 ms | Nếu cầm vật lâu, hãy di chuyển nó khỏi vị trí cũ để nhận lại hoặc tăng thời gian này. |

Cấu hình cũ vẫn dùng được và mặc định chọn toàn ảnh. Khi lưu, vùng và thông số được ghi cùng ba thùng trong `config/bin_roi.json`. Bật **Debug** để xem lý do loại các hộp mà YOLO trả về. Các dự đoán dưới ngưỡng thấp nhất của ba lớp bị loại ngay ở máy chủ.

## Thử thả vật và xem Debug

1. Trong **Kiểm tra nhận diện**, bật **Debug** để xem ID, đường đi, điểm đại diện và trạng thái. Đưa một vật vào phía trên miệng thùng, đợi thấy ID rồi thả. Chỉ đưa một vật vào khung hình mỗi lượt.
2. Quan sát **Đang theo dõi → Đang rơi**. Khi điểm đại diện đi vào vùng theo hướng xuống và được xác nhận qua nhiều khung hình, vùng đó sáng xanh. Đọc dòng kết quả để biết loại rác, số thùng và đúng/sai. Màu xanh chỉ đánh dấu vùng vừa nhận vật, kể cả khi phân loại sai.
3. Đưa vật ra khỏi tầm nhìn và đợi **Chờ vật thể** trước khi thả tiếp. Dòng kết quả giữ lại lượt gần nhất. Mở Console trong công cụ nhà phát triển để xem thời gian, ID, nhãn, độ tin cậy trung bình của nhãn được chọn, loại thùng và kết quả từng lượt.
4. Thử thêm một lượt thả sai thùng, giữ vật đứng yên và di chuyển ngang. Hai trường hợp cuối không nên tạo kết quả mới.

Camera chỉ xác nhận điểm ảnh đi vào vùng miệng thùng. Đưa tay cầm vật xuống nhanh cũng có thể tạo quỹ đạo tương tự. Nếu vật đi quá nhanh và không có đủ khung hình trong vùng, chương trình bỏ qua lượt đó.

Các giá trị trong [config/tracking.mjs](config/tracking.mjs) là ngưỡng thử ban đầu. Tải lại trang sau khi chỉnh. Theo mặc định, chương trình ghép tâm vật trong khoảng 28% chiều cao ảnh, giữ ID khi mất dấu tối đa 450 ms và xét chuyển động trong 300 ms. Cần ít nhất hai bước đi xuống, độ dịch chuyển 5,5% chiều cao ảnh, tốc độ trung bình 35% chiều cao ảnh mỗi giây và hai lần quan sát trong vùng. Đổi `point` từ `centroid` sang `bottom-center` để thử theo dõi điểm giữa cạnh đáy thay cho tâm khi xét vùng. `mapping` quy định thùng đúng cho từng nhãn YOLO.

Có thể chạy kiểm thử mô phỏng từ thư mục dự án mà không cần webcam.

```bash
node tests/game.test.mjs
node tests/tracking.test.mjs
.venv/bin/python -m unittest discover -s tests
```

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

Cả hai chương trình đọc [config/detection.yaml](config/detection.yaml). Cấu hình hiện tại dùng `best.pt` cạnh `web.py`. Nếu bạn dùng trọng số khác, sửa trường `weights` trỏ tới tệp tương ứng trong dự án.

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
| Có hình nhưng bỏ sót vật hoặc nhận nhầm | Thử nền đơn giản và ánh sáng đều. Trên web, kiểm tra vùng nhận diện và ngưỡng từng lớp trong **Bộ lọc nhận diện**. Khi dùng OpenCV trực tiếp, chỉnh `--conf` (mặc định `0.35`). |
