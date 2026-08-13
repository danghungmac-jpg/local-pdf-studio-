# Báo cáo kiểm thử LocalPDF Studio 0.3.0 (Windows)

Ngày kiểm thử: 13/08/2026

## Phạm vi

- Chỉ Windows x64; không còn nhánh ứng dụng, cấu hình phát hành hoặc runtime dành
  cho macOS.
- Giao diện tiếng Việt mặc định và chuyển đổi tiếng Anh.
- Giao diện sáng, tối và chế độ theo thiết lập Windows.
- Hàng đợi theo từng tệp cho sáu hướng chuyển đổi PDF/Office.
- Toàn bộ 23 công cụ offline đã cam kết.

## Thử trực tiếp qua giao diện

| Kịch bản | Kết quả |
| --- | --- |
| Mở dashboard tiếng Việt ở giao diện sáng và tối | Thành công |
| Chuyển sang tiếng Anh | Thành công |
| Mở không gian làm việc ba cột PDF → Word | Thành công |
| Chọn 4 PDF thực và chuyển sang Word | Thành công, tạo 4 DOCX riêng |
| Thêm 1 PDF cố ý làm hỏng vào hàng đợi | 4 tệp hợp lệ hoàn tất; tệp hỏng hiện trạng thái lỗi và nút Thử lại |
| Kiểm tra bản đã đóng gói bằng ảnh chụp tự động | Thành công |

Các thẻ công cụ là nút chuẩn, có trạng thái focus bàn phím và xuất hiện trong
cây trợ năng của Windows.

## Tệp thử thực tế

Bộ thử gồm bốn PDF công khai có kích thước và số trang khác nhau, cùng DOCX,
XLSX, PPTX, JPG và 10 tệp DOCX dùng cho luồng hàng loạt. Một PDF không hợp lệ
được tạo riêng để xác minh cách ly lỗi và thao tác thử lại.

## Kiểm thử bản đóng gói

- 28/28 ca thành công; 0 ca thất bại.
- Bao phủ toàn bộ 23 công cụ.
- PDF → Word, PowerPoint và Excel nhận bốn PDF thực trong mỗi lượt và tạo bốn
  tệp đầu ra riêng.
- Word, PowerPoint, Excel → PDF và PDF → PDF/A chạy bằng LibreOffice offline.
- Bảo vệ AES-256 và mở khóa bằng mật khẩu đều thành công.
- Bộ cài, Portable và ZIP đã được tạo; mã SHA-256 nằm trong
  `release/CHECKSUMS.txt`.

## Giới hạn đã biết

PDF → Word/Excel/PowerPoint là chuyển đổi best-effort. Tài liệu có bảng phức
tạp, công thức, font hiếm hoặc bố cục đặc biệt có thể không giữ nguyên hoàn
toàn. PDF scan cần OCR để tự phát hiện trường biểu mẫu; OCR chưa nằm trong bản
0.3.0.
