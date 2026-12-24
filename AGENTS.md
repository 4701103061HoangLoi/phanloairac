# Hướng dẫn phát triển trò chơi phân loại rác

Áp dụng cho toàn bộ kho mã. Đọc [đặc tả dự án](waste_sorting_game_computer_vision_spec.md) trước khi làm task. Dùng mục 12 để chọn công việc và mục 16 để kiểm tra mức độ hoàn thành MVP. Tham khảo cấu trúc thư mục ở mục 10 khi thêm mã.

## Cách thực hiện task

- Nếu người dùng chỉ định task, tập trung vào task đó. Nếu được yêu cầu tiếp tục, kiểm tra mã và kết quả kiểm thử hiện có rồi chọn bước chưa hoàn thành sớm nhất bên dưới.
- Khi bắt đầu từ kho trống, làm prototype camera và ROI bằng Python và OpenCV. Hoãn GUI riêng và huấn luyện model đến giai đoạn tương ứng.
- Sau mỗi task, chạy các kiểm thử liên quan và báo cáo thay đổi, lệnh đã chạy, kết quả và phần còn cần xác minh trên thiết bị thật.

## Thứ tự triển khai

1. **Camera và ROI** — Hiển thị video ổn định từ camera cố định. Cho phép chọn, lưu và nạp lại ba polygon. Kiểm tra sau khi nạp rằng từng polygon vẫn khớp miệng sọt. Hiệu chỉnh lại khi camera hoặc sọt dịch chuyển.
2. **Nhận diện** — Tạo interface detector và tích hợp YOLO pretrained. Thu thập dữ liệu thực tế cho các lớp ở mục 5. Chỉ fine-tune khi đủ dữ liệu và đánh giá trên tập test độc lập.
3. **Theo dõi** — Tách interface tracker, bắt đầu với Centroid Tracker cho một vật thể mỗi lượt. Lưu lịch sử tọa độ, cho phép mất detection ngắn và xác nhận rơi khi y tăng vượt ngưỡng qua nhiều frame.
4. **Xác định sọt** — Với track đang rơi, dùng `cv2.pointPolygonTest` hoặc tương đương để xác nhận điểm đại diện đi từ ngoài vào trong ROI và ổn định qua nhiều frame. Nếu ROI chồng lấn, báo lỗi hiệu chỉnh. Mỗi track chỉ nhận một `bin_id`.
5. **Trò chơi** — Tích hợp máy trạng thái, đối chiếu lớp ổn định của track với ánh xạ ở mục 9, hiển thị đúng/sai, cập nhật điểm và lịch sử một lần mỗi lượt. Chỉ thêm PySide6 nếu cần.
6. **Đánh giá** — Thử thả vật thật với nhiều loại rác, hướng, tốc độ và ánh sáng. Báo cáo chỉ số từng tầng, độ chính xác toàn hệ thống, FPS và độ trễ theo mục 13. Ghi rõ điều kiện đo và phân tích lỗi theo mục 14.

## Quy tắc xử lý

- Đưa tọa độ ROI, ánh xạ lớp rác sang sọt, ngưỡng confidence, khoảng cách ghép track, ngưỡng chuyển động và timeout vào cấu hình.
- Tuân theo `WAITING → DETECTED → FALLING → BIN_DETECTED → RESULT → WAITING`. Nếu hết thời gian ở `DETECTED` hoặc `FALLING`, trở về `WAITING` mà không tính điểm. Dùng track ID hoặc event ID để chống tính trùng.
- Khi nhãn dao động, tổng hợp nhiều detection của cùng track bằng bỏ phiếu hoặc trung bình confidence.
- Chế độ debug cần hiển thị detection, track, ROI và trạng thái. Ghi log timestamp, track ID, class, confidence, bin ID và kết quả.
- Chỉ kết luận vật thể đi vào ROI miệng sọt. Không khẳng định vật thể nằm lại trong sọt. Giữ phạm vi MVP theo mục 2.2 và chỉ nâng cấp tracker khi có dữ liệu chứng minh nhu cầu.

## Kiểm thử và nghiệm thu

- Viết unit test cho point-in-polygon, ánh xạ rác và máy trạng thái. Bao gồm trường hợp sát biên, timeout, mất detection ngắn và một track ở trong ROI nhiều frame.
- Hỗ trợ mock detections để kiểm thử logic trò chơi khi thiếu camera hoặc model.
- Phân biệt kết quả mô phỏng với kết quả thả thực tế. Chỉ công bố MVP hoàn thành khi đáp ứng đầy đủ mục 16, bao gồm báo cáo thử nghiệm thực tế. Đặt mục tiêu hiệu năng sau pilot.
