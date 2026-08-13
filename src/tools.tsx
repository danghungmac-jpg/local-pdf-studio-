import type { LucideIcon } from "lucide-react";
import {
  ArchiveRestore, BetweenHorizontalStart, Braces, Combine, Crop, FileImage, FileInput,
  FileOutput, FilePenLine, FileSpreadsheet, FileText, Files, FileType2, FormInput,
  Image, KeyRound, LockKeyhole, Presentation, Redo2, ScanSearch, Sheet, ShieldCheck,
  Split, Stamp, TextCursorInput,
} from "lucide-react";

export type ToolCategory = "organize" | "convert" | "edit" | "security";
export type OptionField = {
  key: string;
  label: string;
  type: "text" | "password" | "number" | "select" | "checkbox";
  placeholder?: string;
  defaultValue?: string | number | boolean;
  help?: string;
  choices?: { label: string; value: string }[];
};

export type ToolDefinition = {
  id: ToolId;
  title: string;
  description: string;
  category: ToolCategory;
  icon: LucideIcon;
  accepts: string[];
  minFiles?: number;
  maxFiles?: number;
  batchMode?: "per-file";
  fields?: OptionField[];
  quality?: "native" | "best-effort" | "runtime";
};

export const categories: { id: "all" | ToolCategory; label: string }[] = [
  { id: "all", label: "Tất cả công cụ" },
  { id: "organize", label: "Tổ chức PDF" },
  { id: "convert", label: "Chuyển đổi" },
  { id: "edit", label: "Chỉnh sửa" },
  { id: "security", label: "Bảo mật" },
];

export const tools: ToolDefinition[] = [
  { id: "merge-pdf", title: "Ghép PDF", description: "Gộp nhiều PDF theo đúng thứ tự bạn chọn.", category: "organize", icon: Combine, accepts: ["pdf"], minFiles: 2, quality: "native", fields: [{ key: "outputName", label: "Tên tệp sau khi ghép", type: "text", placeholder: "Để trống = tên PDF đầu tiên", help: "Không cần nhập đuôi .pdf. Nếu tên đã tồn tại, ứng dụng tự thêm số để không ghi đè." }] },
  { id: "split-pdf", title: "Tách PDF", description: "Tách từng trang hoặc nhiều nhóm trang.", category: "organize", icon: Split, accepts: ["pdf"], maxFiles: 1, quality: "native", fields: [{ key: "ranges", label: "Nhóm trang", type: "text", placeholder: "1-3; 4-6; 8", help: "Dùng dấu chấm phẩy giữa các tệp đầu ra. Để trống để tách từng trang." }] },
  { id: "organize-pdf", title: "Sắp xếp PDF", description: "Đổi thứ tự, nhân bản hoặc bỏ trang.", category: "organize", icon: Files, accepts: ["pdf"], maxFiles: 1, quality: "native", fields: [{ key: "order", label: "Thứ tự trang mới", type: "text", placeholder: "3, 1-2, 5", help: "Chỉ liệt kê các trang muốn giữ; có thể lặp lại số trang." }] },

  { id: "pdf-to-word", title: "PDF → Word", description: "Chuyển một hoặc nhiều PDF thành các tệp DOCX riêng.", category: "convert", icon: FileText, accepts: ["pdf"], batchMode: "per-file", quality: "best-effort" },
  { id: "pdf-to-powerpoint", title: "PDF → PowerPoint", description: "Chuyển mỗi PDF thành một PowerPoint riêng, mỗi trang là một slide.", category: "convert", icon: Presentation, accepts: ["pdf"], batchMode: "per-file", quality: "best-effort" },
  { id: "pdf-to-excel", title: "PDF → Excel", description: "Chuyển một hoặc nhiều PDF thành các workbook riêng.", category: "convert", icon: Sheet, accepts: ["pdf"], batchMode: "per-file", quality: "best-effort" },
  { id: "word-to-pdf", title: "Word → PDF", description: "Chuyển DOC và DOCX bằng LibreOffice local.", category: "convert", icon: FileInput, accepts: ["doc", "docx", "odt"], batchMode: "per-file", quality: "runtime" },
  { id: "powerpoint-to-pdf", title: "PowerPoint → PDF", description: "Chuyển PPT và PPTX, giữ bố cục slide.", category: "convert", icon: FileOutput, accepts: ["ppt", "pptx", "odp"], batchMode: "per-file", quality: "runtime" },
  { id: "excel-to-pdf", title: "Excel → PDF", description: "Chuyển XLS và XLSX thành tài liệu PDF.", category: "convert", icon: FileSpreadsheet, accepts: ["xls", "xlsx", "ods"], batchMode: "per-file", quality: "runtime" },
  { id: "pdf-to-jpg", title: "PDF → JPG", description: "Xuất mỗi trang PDF thành một ảnh JPG.", category: "convert", icon: FileImage, accepts: ["pdf"], maxFiles: 1, quality: "native", fields: [{ key: "scale", label: "Độ phân giải", type: "select", defaultValue: "2", choices: [{ label: "Tiêu chuẩn", value: "1.5" }, { label: "Cao", value: "2" }, { label: "Rất cao", value: "3" }] }] },
  { id: "jpg-to-pdf", title: "Ảnh → PDF", description: "Gộp JPG, PNG hoặc WebP thành một PDF.", category: "convert", icon: Image, accepts: ["jpg", "jpeg", "png", "webp"], quality: "native" },
  { id: "html-to-pdf", title: "HTML → PDF", description: "In tệp HTML local hoặc URL thành PDF.", category: "convert", icon: Braces, accepts: ["html", "htm"], maxFiles: 1, quality: "native", fields: [{ key: "source", label: "URL hoặc đường dẫn HTML", type: "text", placeholder: "https://… hoặc chọn tệp bên dưới", help: "URL cần kết nối mạng; tệp HTML local hoạt động offline." }] },
  { id: "pdf-to-pdfa", title: "PDF → PDF/A", description: "Tạo PDF/A-2b để lưu trữ lâu dài.", category: "convert", icon: ArchiveRestore, accepts: ["pdf"], maxFiles: 1, quality: "runtime" },

  { id: "edit-pdf", title: "Thêm nội dung", description: "Thêm chữ và khung chú thích vào PDF.", category: "edit", icon: FilePenLine, accepts: ["pdf"], maxFiles: 1, quality: "native", fields: [
    { key: "text", label: "Nội dung", type: "text", placeholder: "Nhập ghi chú" }, { key: "page", label: "Trang", type: "number", defaultValue: 1 },
    { key: "x", label: "Vị trí X", type: "number", defaultValue: 50 }, { key: "y", label: "Vị trí Y", type: "number", defaultValue: 70 },
    { key: "fontSize", label: "Cỡ chữ", type: "number", defaultValue: 18 }, { key: "color", label: "Màu HEX", type: "text", defaultValue: "#d44a3a" },
    { key: "addBox", label: "Thêm khung chú thích", type: "checkbox", defaultValue: false },
  ] },
  { id: "watermark", title: "Đóng watermark", description: "Đóng dấu chữ lên mọi trang PDF.", category: "edit", icon: Stamp, accepts: ["pdf"], maxFiles: 1, quality: "native", fields: [
    { key: "text", label: "Nội dung dấu", type: "text", defaultValue: "LOCALPDF" }, { key: "fontSize", label: "Cỡ chữ", type: "number", defaultValue: 42 },
    { key: "opacity", label: "Độ mờ (0–1)", type: "number", defaultValue: 0.18 }, { key: "angle", label: "Góc xoay", type: "number", defaultValue: 35 },
    { key: "color", label: "Màu HEX", type: "text", defaultValue: "#d44a3a" },
  ] },
  { id: "rotate-pdf", title: "Xoay PDF", description: "Xoay toàn bộ hoặc một số trang.", category: "edit", icon: Redo2, accepts: ["pdf"], maxFiles: 1, quality: "native", fields: [{ key: "pages", label: "Trang cần xoay", type: "text", placeholder: "Để trống = tất cả" }, { key: "angle", label: "Góc xoay", type: "select", defaultValue: "90", choices: [{ label: "90° phải", value: "90" }, { label: "180°", value: "180" }, { label: "90° trái", value: "270" }] }] },
  { id: "page-numbers", title: "Đánh số trang", description: "Thêm số trang và tổng số trang tự động.", category: "edit", icon: TextCursorInput, accepts: ["pdf"], maxFiles: 1, quality: "native", fields: [{ key: "format", label: "Mẫu hiển thị", type: "text", defaultValue: "Trang {n} / {total}" }, { key: "startAt", label: "Bắt đầu từ", type: "number", defaultValue: 1 }, { key: "fontSize", label: "Cỡ chữ", type: "number", defaultValue: 11 }] },
  { id: "crop-pdf", title: "Cắt lề PDF", description: "Cắt bốn lề theo đơn vị point.", category: "edit", icon: Crop, accepts: ["pdf"], maxFiles: 1, quality: "native", fields: ["left", "right", "top", "bottom"].map((key) => ({ key, label: ({ left: "Lề trái", right: "Lề phải", top: "Lề trên", bottom: "Lề dưới" } as Record<string, string>)[key], type: "number" as const, defaultValue: 0 })) },
  { id: "pdf-forms", title: "Tự phát hiện biểu mẫu", description: "Tìm nhãn và tạo trường điền tương tác.", category: "edit", icon: FormInput, accepts: ["pdf"], maxFiles: 1, quality: "best-effort" },

  { id: "unlock-pdf", title: "Mở khóa PDF", description: "Gỡ mã hóa bằng mật khẩu bạn cung cấp.", category: "security", icon: KeyRound, accepts: ["pdf"], maxFiles: 1, quality: "native", fields: [{ key: "password", label: "Mật khẩu hiện tại", type: "password" }] },
  { id: "protect-pdf", title: "Bảo vệ PDF", description: "Mã hóa PDF bằng AES-256.", category: "security", icon: LockKeyhole, accepts: ["pdf"], maxFiles: 1, quality: "native", fields: [{ key: "password", label: "Mật khẩu mới", type: "password", help: "Tối thiểu 4 ký tự." }] },
  { id: "compare-pdf", title: "So sánh PDF", description: "Tạo báo cáo khác biệt giữa hai tài liệu.", category: "security", icon: BetweenHorizontalStart, accepts: ["pdf"], minFiles: 2, maxFiles: 2, quality: "best-effort" },
  { id: "redact-pdf", title: "Xóa thông tin", description: "Xóa vĩnh viễn cụm từ và làm phẳng tài liệu.", category: "security", icon: ShieldCheck, accepts: ["pdf"], maxFiles: 1, quality: "best-effort", fields: [{ key: "terms", label: "Từ/cụm từ cần xóa", type: "text", placeholder: "Số CMND, email, tên…", help: "Ngăn cách nhiều cụm từ bằng dấu phẩy. Kết quả được raster hóa để dữ liệu cũ không thể khôi phục." }] },
];

export const toolById = Object.fromEntries(tools.map((tool) => [tool.id, tool])) as Record<ToolId, ToolDefinition>;
