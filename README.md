# LocalPDF Studio

**Bộ công cụ PDF miễn phí, mã nguồn mở và chạy hoàn toàn trên máy tính Windows.**

LocalPDF Studio giúp ghép, tách, chuyển đổi, chỉnh sửa và bảo vệ tài liệu mà
không phải tải file riêng tư lên máy chủ của bên thứ ba. Ứng dụng có giao diện
tiếng Việt, hỗ trợ tiếng Anh, chế độ sáng/tối và xử lý hàng loạt từng tệp.

![Giao diện LocalPDF Studio](docs/images/dashboard.png)

## Điểm nổi bật

- Xử lý tài liệu cục bộ trên máy tính; không cần tài khoản và không thu phí.
- 23 công cụ PDF trong một ứng dụng Windows duy nhất.
- Chuyển đổi nhiều file Word, Excel, PowerPoint hoặc PDF trong cùng một lượt.
- Mỗi tệp có trạng thái riêng: chờ, đang chạy, hoàn tất hoặc thử lại.
- Ghép PDF cho phép đặt tên đầu ra; nếu bỏ trống sẽ dùng tên PDF đầu tiên.
- LibreOffice offline được đóng gói sẵn, không cần cài riêng trên toàn hệ thống.
- Tiếng Việt mặc định, chuyển sang tiếng Anh ngay trong ứng dụng.
- Giao diện sáng/tối tự động theo cài đặt Windows.

## 23 công cụ

### Tổ chức PDF

1. **Merge PDF** — ghép nhiều PDF theo thứ tự đã chọn.
2. **Split PDF** — tách từng trang hoặc nhiều khoảng trang.
3. **Organize PDF** — đổi thứ tự, nhân bản hoặc loại bỏ trang.

### Chuyển đổi

4. **PDF → Word** — tạo một DOCX riêng cho mỗi PDF.
5. **PDF → PowerPoint** — tạo một PPTX riêng cho mỗi PDF.
6. **PDF → Excel** — tạo một XLSX riêng cho mỗi PDF.
7. **Word → PDF** — hỗ trợ DOC, DOCX và ODT.
8. **PowerPoint → PDF** — hỗ trợ PPT, PPTX và ODP.
9. **Excel → PDF** — hỗ trợ XLS, XLSX và ODS.
10. **PDF → JPG** — xuất từng trang PDF thành ảnh.
11. **Ảnh → PDF** — ghép JPG, PNG hoặc WebP thành PDF.
12. **HTML → PDF** — chuyển file HTML cục bộ hoặc địa chỉ web thành PDF.
13. **PDF → PDF/A** — tạo PDF/A-2b để lưu trữ lâu dài.

### Chỉnh sửa

14. **Edit PDF** — thêm chữ và khung chú thích.
15. **Watermark** — đóng dấu chữ lên tài liệu.
16. **Rotate PDF** — xoay toàn bộ hoặc các trang được chọn.
17. **Page Numbers** — thêm số trang và tổng số trang.
18. **Crop PDF** — cắt bốn lề theo thông số.
19. **PDF Forms** — tự động phát hiện nhãn và tạo trường điền tương tác.

### Bảo mật

20. **Unlock PDF** — mở khóa bằng mật khẩu hiện tại do người dùng cung cấp.
21. **Protect PDF** — mã hóa tài liệu bằng AES-256.
22. **Compare PDF** — tạo báo cáo khác biệt giữa hai tài liệu.
23. **Redact PDF** — xóa vĩnh viễn nội dung nhạy cảm và làm phẳng tài liệu.

![Hàng đợi chuyển đổi nhiều tệp](docs/images/batch-queue.png)

## Tải và cài đặt

Mở trang [Releases](https://github.com/danghungmac-jpg/local-pdf-studio-/releases/latest)
và chọn một trong các file sau:

| File | Phù hợp khi |
| --- | --- |
| `LocalPDF-Studio-Setup-0.3.0-x64.exe` | Muốn cài đặt bình thường, có biểu tượng Desktop và Start Menu |
| `LocalPDF-Studio-Portable-0.3.0-x64.exe` | Muốn chạy ngay bằng một file, không cần cài đặt |
| `LocalPDF-Studio-0.3.0-win-x64.zip` | Muốn giải nén thành thư mục rồi chạy `LocalPDF Studio.exe` |

Yêu cầu: **Windows 10 hoặc Windows 11, 64-bit**.

Các file hiện chưa được ký chứng thư số. Nếu Windows SmartScreen xuất hiện,
hãy kiểm tra file tải từ đúng trang Releases của dự án, đối chiếu SHA-256 trong
`CHECKSUMS.txt`, sau đó chọn **More info → Run anyway** nếu bạn tin cậy file.

Lần đầu chạy một tác vụ Office hoặc PDF/A có thể lâu hơn vì ứng dụng cần chuẩn
bị LibreOffice offline đi kèm. Quá trình này không cài LibreOffice vào toàn hệ
thống.

## Xử lý hàng loạt và giới hạn dung lượng

Sáu hướng PDF/Office cho phép chọn nhiều tệp trong một lần. Mỗi tệp tạo một đầu
ra riêng và lỗi của một tệp không làm dừng các tệp còn lại. Ứng dụng không đặt
giới hạn số lượng hoặc dung lượng cố định; giới hạn thực tế phụ thuộc RAM, dung
lượng đĩa, độ phức tạp của tài liệu và thời gian xử lý trên máy.

## Chất lượng chuyển đổi

PDF sang Word, Excel và PowerPoint là chuyển đổi **best effort**. Tài liệu có
bảng phức tạp, công thức, font hiếm hoặc bố cục đặc biệt có thể không giống hoàn
toàn bản gốc. PDF chỉ chứa ảnh cần OCR để phát hiện trường biểu mẫu; OCR chưa có
trong phiên bản 0.3.0.

## Phát triển từ mã nguồn

Yêu cầu: Windows 10/11, Node.js 22+ và pnpm 10+.

```powershell
pnpm install
pnpm dev
```

Kiểm thử và đóng gói Windows:

```powershell
pnpm test
pnpm typecheck
pnpm prepare:runtime
pnpm dist:win
```

Kiến trúc chính:

- React + TypeScript cho giao diện.
- Electron + Node.js cho ứng dụng desktop và xử lý file.
- `pdf-lib`, PDF.js, Sharp, DOCX, ExcelJS và PptxGenJS cho tài liệu.
- LibreOffice offline cho Office → PDF và PDF/A.
- Giao diện lấy cảm hứng từ shadcn/ui; quy trình file nhiều vùng lấy cảm hứng
  từ Yazi và được thiết kế lại cho người dùng phổ thông.

Xem thêm [kiến trúc](ARCHITECTURE.md), [báo cáo kiểm thử](TEST_REPORT_0.3.0.md)
và [thông báo thư viện bên thứ ba](THIRD_PARTY_NOTICES.md).

## Kiểm thử

Phiên bản 0.3.0 đã đạt **28/28 phép thử** trên bản đóng gói Windows, bao phủ đủ
23 công cụ, tài liệu mẫu thực tế, hàng đợi nhiều file và trường hợp file PDF bị
hỏng.

## Quyền riêng tư

LocalPDF Studio không gửi tài liệu của bạn lên dịch vụ xử lý đám mây. Riêng tính
năng HTML → PDF sẽ dùng kết nối mạng nếu bạn chủ động nhập một URL; file HTML
cục bộ vẫn hoạt động offline.

## Giấy phép

Mã nguồn được phát hành theo giấy phép [MIT](LICENSE). Các runtime và thư viện
bên thứ ba giữ nguyên giấy phép tương ứng.
