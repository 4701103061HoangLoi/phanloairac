# Đặc tả dự án: Trò chơi phân loại rác bằng Computer Vision

## 1. Tổng quan

### 1.1. Mục tiêu

Xây dựng trò chơi giáo dục phân loại rác sử dụng camera laptop hoặc
webcam USB và Computer Vision. Người chơi sử dụng các vật thể rác thật,
thả vật thể từ phía trên xuống một trong ba sọt đặt cạnh nhau.

Hệ thống cần: 1. Nhận diện loại rác bằng mô hình object detection. 2.
Theo dõi vật thể trong quá trình rơi. 3. Xác định vật thể đi vào vùng
miệng của sọt nào. 4. Đối chiếu loại rác với loại sọt và thông báo
đúng/sai. 5. Cập nhật điểm số và trạng thái trò chơi.

**Giả định phạm vi:** Vật thể được người chơi thả sẽ chắc chắn rơi vào
một trong ba sọt. Bài toán không yêu cầu xác minh vật thể đã nằm lại bên
trong sọt; chỉ cần xác định đúng sọt mà vật thể đi vào.

### 1.2. Bố trí vật lý

-   Ba sọt đặt cạnh nhau, cùng độ cao và tương đối thẳng hàng.
-   Camera cố định ở phía trước, cao hơn miệng sọt và chếch xuống.
-   Khung hình bao phủ toàn bộ miệng ba sọt và khoảng không phía trên
    chúng.
-   Camera, sọt và vị trí đặt sọt không thay đổi trong một phiên chơi.
-   Hạn chế người chơi hoặc vật thể khác che khuất miệng sọt.

Góc camera khoảng 25--45 độ so với phương ngang có thể dùng làm khoảng
thử nghiệm ban đầu; cần hiệu chỉnh theo kích thước sọt, khoảng cách và
trường nhìn của camera. Không coi đây là thông số cố định.

## 2. Phạm vi chức năng

### 2.1. Chức năng bắt buộc

-   Thu nhận video liên tục từ camera.
-   Phát hiện và phân loại vật thể rác.
-   Theo dõi vị trí vật thể qua các frame.
-   Xác định vật thể đang rơi xuống.
-   Xác định vật thể đi qua ROI của sọt nào.
-   So sánh nhóm rác với nhóm sọt.
-   Hiển thị phản hồi đúng/sai và cập nhật điểm.
-   Tránh tính một vật thể nhiều lần.

### 2.2. Ngoài phạm vi phiên bản đầu

Không triển khai ở MVP: - Nhận diện bàn tay hoặc tư thế người chơi. -
Nhận diện hành động bằng LSTM/TCN/Transformer. - Xác minh vật thể thực
sự nằm lại bên trong sọt. - Multi-object tracking phức tạp nếu trò chơi
chỉ cho thả một vật thể mỗi lượt. - Hệ thống cảm biến phụ trợ.

Nếu kiểm thử cho thấy nhiều vật thể xuất hiện đồng thời hoặc bị che
khuất thường xuyên, có thể nâng cấp tracker sau.

## 3. Kiến trúc tổng thể

Pipeline xử lý:

1.  **Camera Capture:** OpenCV đọc frame từ webcam.
2.  **Waste Detection:** YOLO phát hiện vật thể và dự đoán lớp rác.
3.  **Object Tracking:** Centroid Tracker ghép detection giữa các frame
    và ước lượng chuyển động.
4.  **Bin ROI Recognition:** Kiểm tra điểm đại diện của vật thể có đi
    qua polygon ROI của sọt nào.
5.  **Event / State Machine:** Quản lý vòng đời một lượt thả.
6.  **Game Logic:** Đối chiếu loại rác với sọt, tính điểm và phát phản
    hồi.
7.  **UI:** Giao diện trò chơi, camera preview, điểm số và trạng thái.

### 3.1. Công nghệ đề xuất

  -----------------------------------------------------------------------
  Thành phần                          Công nghệ
  ----------------------------------- -----------------------------------
  Ngôn ngữ                            Python

  Camera và xử lý ảnh                 OpenCV

  Object detection                    YOLO bản nhỏ (Nano/Small hoặc biến
                                      thể tương đương)

  Tracking                            Centroid Tracking tự triển khai

  ROI                                 OpenCV polygon và point-in-polygon

  State machine                       Python

  GUI                                 PySide6 (có thể để sau MVP)

  Cấu hình                            YAML

  Kiểm thử                            pytest
  -----------------------------------------------------------------------

Không khóa dự án vào một phiên bản YOLO cụ thể. Chọn phiên bản và thư
viện tương thích với môi trường cài đặt tại thời điểm triển khai.

## 4. Thiết kế camera và ROI

### 4.1. Góc nhìn

Camera đặt phía trước và chếch xuống. Góc nhìn phải thấy: - Vùng không
gian phía trên ba sọt, nơi vật thể bắt đầu rơi. - Toàn bộ miệng từng
sọt. - Một phần bên trong miệng sọt để xác định ranh giới vùng nhận
diện.

### 4.2. ROI dạng polygon

Do góc nhìn phối cảnh, không chia ảnh thành ba hình chữ nhật có kích
thước bằng nhau. Khai báo ba polygon độc lập theo tọa độ pixel:

-   `bin_plastic`: miệng sọt nhựa.
-   `bin_paper`: miệng sọt giấy.
-   `bin_general`: miệng sọt rác không tái chế.

Tọa độ ROI phải được cấu hình thủ công sau khi camera và sọt đã cố định.
Lưu trong `config/bin_roi.yaml`.

Ví dụ cấu trúc cấu hình (tọa độ chỉ là placeholder, không phải tọa độ
dùng trực tiếp):

``` yaml
image_width: 1280
image_height: 720

bins:
  - id: bin_plastic
    label: Plastic
    polygon: [[x1, y1], [x2, y2], [x3, y3], [x4, y4]]
  - id: bin_paper
    label: Paper
    polygon: [[x1, y1], [x2, y2], [x3, y3], [x4, y4]]
  - id: bin_general
    label: General
    polygon: [[x1, y1], [x2, y2], [x3, y3], [x4, y4]]
```

Trong mã thực tế, thay các placeholder bằng tọa độ số nguyên hợp lệ. Cần
có công cụ hoặc chế độ calibration cho phép người phát triển click các
đỉnh polygon trên frame camera và lưu cấu hình.

**Lưu ý:** ROI chỉ bao phủ vùng miệng sọt nhìn thấy trong ảnh, không bao
phủ toàn bộ thân sọt. Không dùng việc vật thể biến mất khỏi hình ảnh làm
bằng chứng duy nhất.

## 5. Nhận diện rác bằng YOLO

### 5.1. Nhãn ban đầu

Bắt đầu với một tập lớp nhỏ, có thể điều chỉnh sau khi thu thập dữ liệu:

  Class   Nhãn             Nhóm trò chơi
  ------- ---------------- ---------------
  0       plastic_bottle   plastic
  1       paper            paper
  2       cardboard        paper
  3       dirty_tissue     general
  4       snack_wrapper    general

Quy tắc ánh xạ giữa lớp YOLO và nhóm trò chơi phải nằm trong cấu hình
riêng, không hard-code rải rác trong chương trình.

### 5.2. Đầu ra detection

Mỗi detection cần tối thiểu: - Bounding box `(x1, y1, x2, y2)`. -
`class_id` và `class_name`. - Confidence score. - Frame index hoặc
timestamp.

Chỉ chấp nhận detection vượt ngưỡng confidence cấu hình được. Có thể
dùng ngưỡng ban đầu để thử nghiệm, sau đó tinh chỉnh trên dữ liệu
validation.

### 5.3. Dữ liệu huấn luyện

-   Thu thập ảnh/video từ chính camera, góc đặt và môi trường triển khai
    dự kiến.
-   Có biến thiên về ánh sáng, nền, khoảng cách, hướng vật thể và tốc độ
    rơi.
-   Gán nhãn bounding box cho từng vật thể.
-   Chia train/validation/test theo phiên quay hoặc người tham gia,
    tránh đưa frame gần như trùng nhau vào nhiều tập.
-   Bắt đầu bằng mô hình pretrained và fine-tune trên dữ liệu của dự án.

Số lượng dữ liệu cần được quyết định sau một vòng pilot; không mặc định
một con số ảnh là đủ cho mọi lớp.

## 6. Theo dõi vật thể và ước lượng chuyển động

### 6.1. Centroid

Với bounding box `(x1, y1, x2, y2)`, tính tâm:

``` python
cx = (x1 + x2) / 2
cy = (y1 + y2) / 2
```

Điểm đáy bounding box:

``` python
px = (x1 + x2) / 2
py = y2
```

Điểm đáy có thể phù hợp để kiểm tra vật thể đi qua mép miệng sọt, nhưng
cần thử nghiệm với nhiều hình dạng rác. Cho phép cấu hình lựa chọn
centroid hoặc bottom-center làm điểm kiểm tra ROI.

### 6.2. Ghép detection giữa các frame

MVP có thể dùng Centroid Tracking: - Ghép detection hiện tại với track
gần nhất dựa trên khoảng cách tâm. - Giới hạn khoảng cách ghép tối đa. -
Duy trì track trong một số frame bị mất detection ngắn. - Xóa track sau
timeout. - Lưu lịch sử vị trí có timestamp/frame index.

Nếu một lượt chỉ có một vật thể, có thể đơn giản hóa hơn bằng một track
đang hoạt động. Nếu có nhiều vật thể đồng thời, dùng nhiều track hoặc
thay bằng ByteTrack.

### 6.3. Phát hiện chuyển động rơi

Tính thay đổi tọa độ y theo thời gian. Trong hệ tọa độ ảnh, y tăng theo
hướng xuống dưới.

Một track được xem là đang rơi khi: - Có đủ số quan sát liên tiếp. - Xu
hướng y tăng vượt ngưỡng cấu hình trong một khoảng thời gian. - Track
chưa được xử lý trong lượt hiện tại.

Không quyết định dựa trên một cặp frame duy nhất vì detection có thể dao
động.

## 7. Xác định sọt

Với mỗi track đang rơi: 1. Lấy điểm đại diện (centroid hoặc
bottom-center). 2. Kiểm tra điểm có nằm trong polygon ROI của từng sọt
bằng `cv2.pointPolygonTest` hoặc phép kiểm tra point-in-polygon tương
đương. 3. Xác nhận khi điểm đi từ phía ngoài vào trong ROI và điều kiện
ổn định theo thời gian được thỏa mãn. 4. Ghi nhận một `bin_id` duy nhất
cho track đó. 5. Không cho track đã được xử lý kích hoạt kết quả lần thứ
hai.

Nếu polygon ROI chồng lấn, cần sửa cấu hình calibration; không tự ý chọn
sọt theo thứ tự kiểm tra. Có thể dùng vùng đệm hoặc ngưỡng thời gian để
giảm dao động ở ranh giới.

## 8. State Machine

Các trạng thái MVP:

-   `WAITING`: Chờ phát hiện vật thể.
-   `DETECTED`: Đã phát hiện và tạo track.
-   `FALLING`: Track có chuyển động đi xuống.
-   `BIN_DETECTED`: Track đã đi qua ROI của một sọt.
-   `RESULT`: Đã tính đúng/sai và phát phản hồi.

Luồng chính:

``` text
WAITING
  -> DETECTED
  -> FALLING
  -> BIN_DETECTED
  -> RESULT
  -> WAITING
```

Các nhánh phục hồi: - `DETECTED -> WAITING` nếu detection mất quá
timeout trước khi bắt đầu rơi. - `FALLING -> WAITING` nếu track timeout
mà chưa đi qua ROI. - Sau `RESULT`, đánh dấu track đã xử lý và chờ lượt
tiếp theo.

Nên có `event_id` hoặc track ID để đảm bảo mỗi vật thể chỉ tạo một sự
kiện game.

## 9. Game Logic

Cấu hình ánh xạ: - `plastic_bottle -> bin_plastic` - `paper`,
`cardboard -> bin_paper` - `dirty_tissue`,
`snack_wrapper -> bin_general`

Khi sự kiện được xác nhận: 1. Lấy nhóm rác từ class detection ổn định
của track. 2. Lấy `bin_id` mà track đã đi qua. 3. So sánh với mapping.
4. Phát `correct` hoặc `incorrect`. 5. Cập nhật điểm và lịch sử lượt
chơi. 6. Đánh dấu track đã xử lý.

Nếu class dự đoán thay đổi giữa các frame, dùng voting hoặc trung bình
confidence trên một số detection của cùng track thay vì chỉ lấy một
frame đơn lẻ.

## 10. Cấu trúc dự án đề xuất

``` text
waste_sorting_game/
├── main.py
├── config/
│   ├── camera.yaml
│   ├── detection.yaml
│   ├── bin_roi.yaml
│   └── waste_mapping.yaml
├── detection/
│   └── waste_detector.py
├── tracking/
│   └── centroid_tracker.py
├── recognition/
│   └── bin_classifier.py
├── game/
│   ├── state_machine.py
│   └── game_manager.py
├── calibration/
│   └── roi_editor.py
├── ui/
│   └── game_window.py
├── models/
│   └── waste_yolo.pt
├── tests/
│   ├── test_bin_classifier.py
│   └── test_state_machine.py
└── README.md
```

Giữ các module độc lập, có interface rõ ràng để có thể thay YOLO hoặc
tracker mà không phải viết lại game logic.

## 11. Giao diện và hiển thị debug

Trong giai đoạn phát triển, cần có chế độ debug hiển thị: - Video
camera. - Bounding box, class và confidence. - ID của track. - Quỹ đạo
tâm vật thể. - Ba polygon ROI và tên sọt. - Trạng thái State Machine. -
Sọt được nhận diện và kết quả đúng/sai.

Sau khi ổn định, xây dựng giao diện game bằng PySide6: - Màn hình hướng
dẫn. - Camera preview. - Điểm số. - Thông báo đúng/sai. - Nút bắt đầu,
tạm dừng và chơi lại.

## 12. Kế hoạch triển khai theo giai đoạn

### Giai đoạn 1 -- Camera và ROI

-   Mở camera bằng OpenCV.
-   Hiển thị frame ổn định.
-   Xây dựng công cụ chọn polygon ROI.
-   Lưu và nạp lại tọa độ ROI.
-   Kiểm tra vùng miệng ba sọt.

**Tiêu chí hoàn thành:** Người phát triển có thể nhìn thấy frame, ba ROI
được vẽ đúng vị trí và cấu hình có thể lưu/nạp.

### Giai đoạn 2 -- Object Detection

-   Tích hợp YOLO pretrained.
-   Xây dựng interface detector.
-   Thu thập dữ liệu vật thể thực tế.
-   Fine-tune mô hình khi dữ liệu đã đủ.
-   Đánh giá detection trên tập test độc lập.

**Tiêu chí hoàn thành:** Hệ thống nhận diện được các lớp rác mục tiêu
trong điều kiện camera thực tế.

### Giai đoạn 3 -- Tracking và phát hiện rơi

-   Triển khai Centroid Tracker.
-   Lưu lịch sử tọa độ.
-   Phát hiện xu hướng chuyển động xuống.
-   Xử lý mất detection ngắn và timeout.

**Tiêu chí hoàn thành:** Một vật thể được theo dõi ổn định trong phần
lớn quá trình rơi.

### Giai đoạn 4 -- Bin Classification

-   Kết hợp track với polygon ROI.
-   Xác định sự kiện đi vào ROI.
-   Ngăn một track kích hoạt nhiều lần.
-   Kiểm tra trường hợp vật thể đi gần ranh giới ROI.

**Tiêu chí hoàn thành:** Hệ thống xác định đúng sọt trong các lượt thả
thử nghiệm.

### Giai đoạn 5 -- Game Logic và UI

-   Tích hợp State Machine.
-   Ánh xạ lớp rác sang sọt đúng.
-   Tính điểm và hiển thị phản hồi.
-   Xây dựng UI PySide6 nếu cần.

### Giai đoạn 6 -- Kiểm thử và đánh giá

-   Kiểm thử nhiều loại vật thể, hướng rơi và tốc độ rơi.
-   Kiểm thử nhiều điều kiện ánh sáng.
-   Đo độ chính xác xác định sọt, độ chính xác end-to-end, FPS và độ
    trễ.
-   Phân tích lỗi do che khuất, detection dao động hoặc ROI chưa chuẩn.

## 13. Chỉ số đánh giá

Đánh giá riêng từng tầng để biết lỗi nằm ở đâu:

  Thành phần           Chỉ số
  -------------------- -----------------------------------------------------
  YOLO                 Precision, Recall, mAP
  Tracking             Tỷ lệ duy trì track, ID switch (nếu có nhiều track)
  Bin classification   Accuracy, confusion matrix
  Event detection      Precision, Recall, F1-score
  Toàn hệ thống        End-to-end sorting accuracy
  Thời gian thực       FPS, latency

Không đặt trước các ngưỡng thành công như kết quả đã đạt được. Thiết lập
mục tiêu sau pilot và báo cáo kết quả đo thực tế.

## 14. Rủi ro kỹ thuật và cách xử lý

  -----------------------------------------------------------------------
  Rủi ro                              Hướng xử lý
  ----------------------------------- -----------------------------------
  Vật thể bị tay che khi bắt đầu rơi  Theo dõi từ khi detection ổn định;
                                      không yêu cầu nhận diện tay

  YOLO mất detection trong vài frame  Cho phép track tồn tại qua một
                                      khoảng mất detection ngắn

  Vật thể dao động gần ranh giới ROI  Dùng polygon được calibration kỹ và
                                      xác nhận qua nhiều frame

  Nhầm class giữa các frame           Voting theo track hoặc tổng hợp
                                      confidence

  Hai vật thể xuất hiện cùng lúc      Dùng multi-object tracker hoặc giới
                                      hạn một vật thể mỗi lượt

  Ánh sáng thay đổi                   Thu thập dữ liệu đa điều kiện và
                                      kiểm tra exposure camera

  Camera hoặc sọt bị dịch chuyển      Calibration lại ROI

  Vật thể đi qua phía trước sọt nhưng Chỉnh góc camera và polygon; kiểm
  không vào miệng                     thử với quỹ đạo thực tế
  -----------------------------------------------------------------------

## 15. Nguyên tắc triển khai cho Codex

Khi phát triển mã nguồn: 1. Bắt đầu bằng prototype camera + ROI, chưa
tích hợp GUI hoặc model huấn luyện riêng. 2. Tạo interface cho detector
và tracker để dễ thay thế. 3. Đưa các ngưỡng confidence, khoảng cách
tracking, timeout và tọa độ ROI vào file cấu hình. 4. Không hard-code
tọa độ ROI hoặc mapping loại rác trong logic. 5. Viết unit test cho
point-in-polygon, mapping loại rác và State Machine. 6. Có chế độ chạy
mock detections để kiểm thử game logic mà không cần camera hoặc model.
7. Log timestamp, track ID, class, confidence, bin ID và kết quả để phân
tích lỗi. 8. Không tuyên bố đã xác minh vật thể nằm trong sọt; yêu cầu
của phiên bản này chỉ là xác định vật thể đi vào ROI của sọt nào.

## 16. MVP -- Định nghĩa hoàn thành

Phiên bản MVP được xem là hoàn thành khi: - Camera cố định hoạt động ổn
định. - Ba ROI được cấu hình đúng với vị trí sọt. - YOLO phát hiện được
các nhóm rác mục tiêu. - Hệ thống theo dõi được một vật thể trong lúc
rơi. - Hệ thống xác định được vật thể đi vào ROI của sọt nào. - Kết quả
đúng/sai được tính đúng theo mapping. - Một vật thể chỉ được tính một
lần. - Có chế độ debug để kiểm tra detection, track, ROI và trạng
thái. - Có báo cáo kết quả kiểm thử trên các lượt thả thực tế.

**Định hướng kỹ thuật cốt lõi:** Giữ phiên bản đầu tiên nhỏ gọn với
YOLO + OpenCV + Centroid Tracking + Polygon ROI + State Machine. Chỉ
nâng cấp tracker hoặc bổ sung mô hình khác khi dữ liệu kiểm thử chứng
minh phương án MVP chưa đáp ứng yêu cầu.
