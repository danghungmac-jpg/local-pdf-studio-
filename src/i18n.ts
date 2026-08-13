import type { OptionField, ToolCategory, ToolDefinition } from "@/tools";

export type Language = "vi" | "en";

const ui = {
  vi: {
    privacyStatus: "Xử lý riêng tư trên máy",
    recent: "Hoạt động gần đây",
    noRecent: "Chưa có tác vụ nào.",
    privacyTitle: "Offline từ thiết kế",
    privacyCopy: "Tài liệu không rời khỏi máy của bạn.",
    eyebrow: "Bộ công cụ PDF cho Windows",
    heroTop: "Tài liệu của bạn.",
    heroBottom: "Chỉ ở trên máy bạn.",
    heroBody: "Chuyển đổi, sắp xếp và bảo vệ tài liệu bằng quy trình nhanh, riêng tư và hoàn toàn cục bộ.",
    localTools: "công cụ offline",
    searchPlaceholder: "Tìm công cụ…",
    tools: "công cụ",
    noTool: "Không tìm thấy công cụ",
    tryKeyword: "Hãy thử một từ khóa khác.",
    dashboardNote: "PDF → Office và tự phát hiện biểu mẫu hoạt động theo nguyên tắc tốt nhất có thể.",
    allTools: "Tất cả công cụ",
    chooseArrange: "Chọn và sắp xếp tệp",
    addFiles: "Thêm tệp",
    dropFiles: "Kéo tệp vào đây",
    chooseFromPc: "hoặc chọn từ máy tính",
    chooseFiles: "Chọn tệp",
    workflow: "Quy trình ba vùng:",
    workflowCopy: "đầu vào → tùy chọn → kết quả.",
    options: "Tùy chọn",
    automatic: "Tự động tối ưu",
    automaticCopy: "Công cụ này không cần thiết lập thêm.",
    outputFolder: "Thư mục lưu kết quả",
    runtimeNote: "Công cụ dùng LibreOffice mã nguồn mở được đóng gói kèm.",
    bestEffortNote: "Kết quả phụ thuộc cấu trúc tài liệu và được tạo theo nguyên tắc tốt nhất có thể.",
    results: "Kết quả",
    ready: "Sẵn sàng xử lý trên máy của bạn.",
    starting: "Đang bắt đầu…",
    complete: "Hoàn tất",
    openFolder: "Mở thư mục",
    openResult: "Mở kết quả",
    run: "Chạy",
    processing: "Đang xử lý…",
    createdFiles: "Đã tạo {count} tệp.",
    queue: "Hàng đợi",
    pending: "Chờ",
    running: "Đang chạy",
    done: "Xong",
    failed: "Lỗi",
    retry: "Thử lại",
    queueSummary: "{done}/{total} tệp hoàn tất",
    skippedFiles: "Một số tệp không đúng định dạng nên đã được bỏ qua.",
    failedCount: "{count} tệp chưa xử lý được. Bạn có thể thử lại từng tệp.",
    batchHint: "Mỗi tệp được xử lý riêng theo thứ tự để giữ bộ nhớ ổn định.",
    systemTheme: "Theo Windows",
    lightTheme: "Giao diện sáng",
    darkTheme: "Giao diện tối",
    switchLanguage: "Switch to English",
    native: "Local",
    runtime: "Runtime",
    bestEffort: "Best effort",
  },
  en: {
    privacyStatus: "Private processing on this PC",
    recent: "Recent activity",
    noRecent: "No recent jobs.",
    privacyTitle: "Offline by design",
    privacyCopy: "Your documents never leave this PC.",
    eyebrow: "PDF toolkit for Windows",
    heroTop: "Your documents.",
    heroBottom: "Only on your PC.",
    heroBody: "Convert, organize, and protect documents with a fast, private, fully local workflow.",
    localTools: "offline tools",
    searchPlaceholder: "Find a tool…",
    tools: "tools",
    noTool: "No tools found",
    tryKeyword: "Try a different keyword.",
    dashboardNote: "PDF → Office and form detection operate on a best-effort basis.",
    allTools: "All tools",
    chooseArrange: "Choose and arrange files",
    addFiles: "Add files",
    dropFiles: "Drop files here",
    chooseFromPc: "or choose from this PC",
    chooseFiles: "Choose files",
    workflow: "Three-zone workflow:",
    workflowCopy: "input → options → results.",
    options: "Options",
    automatic: "Automatic optimization",
    automaticCopy: "No additional setup is required.",
    outputFolder: "Output folder",
    runtimeNote: "This tool uses the bundled open-source LibreOffice runtime.",
    bestEffortNote: "Output quality depends on document structure and is generated on a best-effort basis.",
    results: "Results",
    ready: "Ready to process locally on this PC.",
    starting: "Starting…",
    complete: "Complete",
    openFolder: "Open folder",
    openResult: "Open result",
    run: "Run",
    processing: "Processing…",
    createdFiles: "Created {count} files.",
    queue: "Queue",
    pending: "Pending",
    running: "Running",
    done: "Done",
    failed: "Failed",
    retry: "Retry",
    queueSummary: "{done}/{total} files complete",
    skippedFiles: "Unsupported files were skipped.",
    failedCount: "{count} files could not be processed. Retry them individually.",
    batchHint: "Files run one at a time to keep memory usage predictable.",
    systemTheme: "Follow Windows",
    lightTheme: "Light theme",
    darkTheme: "Dark theme",
    switchLanguage: "Chuyển sang Tiếng Việt",
    native: "Local",
    runtime: "Runtime",
    bestEffort: "Best effort",
  },
} as const;

export type UiKey = keyof typeof ui.vi;

export function tx(language: Language, key: UiKey, variables: Record<string, string | number> = {}) {
  let value: string = ui[language][key];
  for (const [name, replacement] of Object.entries(variables)) {
    value = value.replace(`{${name}}`, String(replacement));
  }
  return value;
}

const categoryEnglish: Record<"all" | ToolCategory, string> = {
  all: "All tools",
  organize: "Organize PDF",
  convert: "Convert",
  edit: "Edit",
  security: "Security",
};

export function categoryLabel(language: Language, id: "all" | ToolCategory, vietnamese: string) {
  return language === "vi" ? vietnamese : categoryEnglish[id];
}

const toolEnglish: Record<ToolId, { title: string; description: string }> = {
  "merge-pdf": { title: "Merge PDF", description: "Combine PDFs in the exact order you choose." },
  "split-pdf": { title: "Split PDF", description: "Split every page or selected page groups." },
  "organize-pdf": { title: "Organize PDF", description: "Reorder, duplicate, or remove pages." },
  "pdf-to-word": { title: "PDF → Word", description: "Convert one or many PDFs into separate editable DOCX files." },
  "pdf-to-powerpoint": { title: "PDF → PowerPoint", description: "Create one presentation per PDF with a slide for each page." },
  "pdf-to-excel": { title: "PDF → Excel", description: "Convert one or many PDFs into separate workbooks." },
  "word-to-pdf": { title: "Word → PDF", description: "Convert DOC, DOCX, or ODT files with local LibreOffice." },
  "powerpoint-to-pdf": { title: "PowerPoint → PDF", description: "Convert PPT, PPTX, or ODP while preserving slide layout." },
  "excel-to-pdf": { title: "Excel → PDF", description: "Convert XLS, XLSX, or ODS spreadsheets into PDFs." },
  "pdf-to-jpg": { title: "PDF → JPG", description: "Export every PDF page as a JPG image." },
  "jpg-to-pdf": { title: "Images → PDF", description: "Combine JPG, PNG, or WebP images into one PDF." },
  "html-to-pdf": { title: "HTML → PDF", description: "Print a local HTML file or web address to PDF." },
  "pdf-to-pdfa": { title: "PDF → PDF/A", description: "Create a long-term archive-ready PDF/A-2b file." },
  "edit-pdf": { title: "Add content", description: "Add text and annotation boxes to a PDF." },
  watermark: { title: "Watermark", description: "Apply a text watermark to every page." },
  "rotate-pdf": { title: "Rotate PDF", description: "Rotate every page or selected pages." },
  "page-numbers": { title: "Page numbers", description: "Add page numbers and total page count." },
  "crop-pdf": { title: "Crop PDF", description: "Crop all four page margins in points." },
  "pdf-forms": { title: "Detect form fields", description: "Find labels and create interactive fillable fields." },
  "unlock-pdf": { title: "Unlock PDF", description: "Remove encryption with a password you know." },
  "protect-pdf": { title: "Protect PDF", description: "Encrypt a PDF with AES-256." },
  "compare-pdf": { title: "Compare PDF", description: "Create a difference report for two documents." },
  "redact-pdf": { title: "Redact information", description: "Permanently remove selected text and flatten the document." },
};

export function toolCopy(language: Language, tool: ToolDefinition) {
  return language === "vi" ? { title: tool.title, description: tool.description } : toolEnglish[tool.id];
}

const fieldEnglish: Partial<Record<ToolId, Record<string, Partial<OptionField>>>> = {
  "merge-pdf": { outputName: { label: "Merged file name", placeholder: "Blank = first PDF name", help: "The .pdf extension is optional. Existing files are never overwritten." } },
  "split-pdf": { ranges: { label: "Page groups", placeholder: "1-3; 4-6; 8", help: "Use semicolons between output files. Leave blank to split every page." } },
  "organize-pdf": { order: { label: "New page order", placeholder: "3, 1-2, 5", help: "List only pages to keep; page numbers may be repeated." } },
  "pdf-to-jpg": { scale: { label: "Resolution", choices: [{ label: "Standard", value: "1.5" }, { label: "High", value: "2" }, { label: "Very high", value: "3" }] } },
  "html-to-pdf": { source: { label: "URL or HTML file path", placeholder: "https://… or choose a local file", help: "URLs require a connection; local HTML works offline." } },
  "edit-pdf": {
    text: { label: "Text", placeholder: "Enter a note" }, page: { label: "Page" }, x: { label: "X position" }, y: { label: "Y position" },
    fontSize: { label: "Font size" }, color: { label: "HEX color" }, addBox: { label: "Add annotation box" },
  },
  watermark: { text: { label: "Watermark text" }, fontSize: { label: "Font size" }, opacity: { label: "Opacity (0–1)" }, angle: { label: "Angle" }, color: { label: "HEX color" } },
  "rotate-pdf": { pages: { label: "Pages to rotate", placeholder: "Blank = all pages" }, angle: { label: "Rotation", choices: [{ label: "90Â° right", value: "90" }, { label: "180Â°", value: "180" }, { label: "90Â° left", value: "270" }] } },
  "page-numbers": { format: { label: "Display format", defaultValue: "Page {n} / {total}" }, startAt: { label: "Start at" }, fontSize: { label: "Font size" } },
  "crop-pdf": { left: { label: "Left margin" }, right: { label: "Right margin" }, top: { label: "Top margin" }, bottom: { label: "Bottom margin" } },
  "unlock-pdf": { password: { label: "Current password" } },
  "protect-pdf": { password: { label: "New password", help: "At least 4 characters." } },
  "redact-pdf": { terms: { label: "Text to remove", placeholder: "ID number, email, name…", help: "Separate phrases with commas. Output is rasterized so old content cannot be recovered." } },
};

export function fieldCopy(language: Language, toolId: ToolId, field: OptionField) {
  if (language === "vi") return field;
  return { ...field, ...(fieldEnglish[toolId]?.[field.key] ?? {}) };
}
