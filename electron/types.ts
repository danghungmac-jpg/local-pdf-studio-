export type ToolId =
  | "merge-pdf" | "split-pdf" | "organize-pdf"
  | "pdf-to-word" | "pdf-to-powerpoint" | "pdf-to-excel"
  | "word-to-pdf" | "powerpoint-to-pdf" | "excel-to-pdf"
  | "pdf-to-jpg" | "jpg-to-pdf" | "html-to-pdf" | "pdf-to-pdfa"
  | "edit-pdf" | "watermark" | "rotate-pdf" | "page-numbers"
  | "crop-pdf" | "pdf-forms" | "unlock-pdf" | "protect-pdf"
  | "compare-pdf" | "redact-pdf";

export interface ToolJob {
  id: string;
  toolId: ToolId;
  inputPaths: string[];
  outputDir: string;
  options: Record<string, unknown>;
}

export interface ToolResult {
  jobId: string;
  outputPaths: string[];
  message: string;
  details?: Record<string, unknown>;
}

export interface FileInfo {
  path: string;
  name: string;
  size: number;
  modifiedAt: string;
  extension: string;
  pageCount?: number;
}

export interface JobProgress {
  jobId: string;
  progress: number;
  stage: string;
}
