import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { pathToFileURL } from "node:url";
import { diffLines } from "diff";
import { Document, Packer, PageBreak, Paragraph, TextRun } from "docx";
import ExcelJS from "exceljs";
import PptxGenJS from "pptxgenjs";
import sharp from "sharp";
import { decryptPDF } from "@pdfsmaller/pdf-decrypt";
import { encryptPDF } from "@pdfsmaller/pdf-encrypt";
import {
  PDFDocument,
  StandardFonts,
  degrees,
  rgb,
  type PDFPage,
} from "pdf-lib";
import type { FileInfo, ToolJob, ToolResult } from "../types.js";
import { extractFragments, extractText, openPdfJs, renderPage } from "./pdf.js";
import { ensureLibreOffice, runProgram, runtimeAsset } from "./runtime.js";

type Progress = (progress: { progress: number; stage: string }) => void;
type Services = { createHtmlPdf: (source: string, outputPath: string) => Promise<void> };

export async function inspectFiles(paths: string[]): Promise<FileInfo[]> {
  return Promise.all(paths.map(async (filePath) => {
    const stat = await fs.stat(filePath);
    const extension = path.extname(filePath).toLowerCase();
    let pageCount: number | undefined;
    if (extension === ".pdf") {
      try {
        const bytes = await fs.readFile(filePath);
        pageCount = (await PDFDocument.load(bytes, { ignoreEncryption: true })).getPageCount();
      } catch {
        pageCount = undefined;
      }
    }
    return {
      path: filePath,
      name: path.basename(filePath),
      size: stat.size,
      modifiedAt: stat.mtime.toISOString(),
      extension,
      pageCount,
    };
  }));
}

export async function runTool(
  job: ToolJob,
  progress: Progress,
  services: Services,
): Promise<ToolResult> {
  validateJob(job);
  progress({ progress: 2, stage: "Đang chuẩn bị tệp…" });
  let outputPaths: string[] = [];
  let details: Record<string, unknown> | undefined;

  switch (job.toolId) {
    case "merge-pdf": outputPaths = [await mergePdf(job, progress)]; break;
    case "split-pdf": outputPaths = await splitPdf(job, progress); break;
    case "organize-pdf": outputPaths = [await organizePdf(job, progress)]; break;
    case "pdf-to-word": outputPaths = await runPerInput(job, progress, pdfToWord); break;
    case "pdf-to-powerpoint": outputPaths = await runPerInput(job, progress, pdfToPowerPoint); break;
    case "pdf-to-excel": outputPaths = await runPerInput(job, progress, pdfToExcel); break;
    case "word-to-pdf":
    case "powerpoint-to-pdf":
    case "excel-to-pdf": outputPaths = await officeToPdf(job, progress); break;
    case "pdf-to-jpg": outputPaths = await pdfToJpg(job, progress); break;
    case "jpg-to-pdf": outputPaths = [await imagesToPdf(job, progress)]; break;
    case "html-to-pdf": outputPaths = [await htmlToPdf(job, progress, services)]; break;
    case "pdf-to-pdfa": outputPaths = [await pdfToPdfA(job, progress)]; break;
    case "edit-pdf": outputPaths = [await editPdf(job, progress)]; break;
    case "watermark": outputPaths = [await watermarkPdf(job, progress)]; break;
    case "rotate-pdf": outputPaths = [await rotatePdf(job, progress)]; break;
    case "page-numbers": outputPaths = [await numberPdf(job, progress)]; break;
    case "crop-pdf": outputPaths = [await cropPdf(job, progress)]; break;
    case "pdf-forms": {
      const result = await pdfForms(job, progress);
      outputPaths = [result.path];
      details = { fieldsCreated: result.fieldsCreated };
      break;
    }
    case "unlock-pdf": outputPaths = [await unlockPdf(job, progress)]; break;
    case "protect-pdf": outputPaths = [await protectPdf(job, progress)]; break;
    case "compare-pdf": outputPaths = [await comparePdf(job, progress)]; break;
    case "redact-pdf": outputPaths = [await redactPdf(job, progress)]; break;
    default: throw new Error("Công cụ chưa được hỗ trợ.");
  }

  progress({ progress: 100, stage: "Hoàn tất" });
  return {
    jobId: job.id,
    outputPaths,
    message: `Đã tạo ${outputPaths.length} tệp.`,
    details,
  };
}

function validateJob(job: ToolJob) {
  if (!job.outputDir) throw new Error("Vui lòng chọn thư mục lưu kết quả.");
  if (job.toolId !== "html-to-pdf" && job.inputPaths.length === 0) {
    throw new Error("Vui lòng chọn ít nhất một tệp đầu vào.");
  }
  const exactlyTwo = job.toolId === "compare-pdf";
  if (exactlyTwo && job.inputPaths.length !== 2) throw new Error("So sánh PDF cần đúng hai tệp.");
}

async function outputPath(job: ToolJob, suffix: string, extension = ".pdf") {
  const base = path.parse(job.inputPaths[0] || "document").name;
  return uniquePath(path.join(job.outputDir, `${base}_${suffix}${extension}`));
}

async function runPerInput(
  job: ToolJob,
  progress: Progress,
  converter: (singleJob: ToolJob, singleProgress: Progress) => Promise<string>,
) {
  const results: string[] = [];
  for (let index = 0; index < job.inputPaths.length; index += 1) {
    const input = job.inputPaths[index];
    const mappedProgress: Progress = (update) => {
      const completedShare = index / job.inputPaths.length;
      const currentShare = (update.progress / 100) / job.inputPaths.length;
      progress({
        progress: Math.min(98, Math.max(2, Math.round((completedShare + currentShare) * 96 + 2))),
        stage: job.inputPaths.length > 1
          ? `Tệp ${index + 1}/${job.inputPaths.length}: ${update.stage}`
          : update.stage,
      });
    };
    results.push(await converter({ ...job, inputPaths: [input] }, mappedProgress));
  }
  return results;
}

async function uniquePath(candidate: string) {
  const parsed = path.parse(candidate);
  let current = candidate;
  for (let index = 2; ; index += 1) {
    try { await fs.access(current); current = path.join(parsed.dir, `${parsed.name}_${index}${parsed.ext}`); }
    catch { return current; }
  }
}

async function loadPdf(filePath: string) {
  return PDFDocument.load(await fs.readFile(filePath));
}

async function savePdf(document: PDFDocument, target: string) {
  await fs.writeFile(target, await document.save({ useObjectStreams: false }));
  return target;
}

function parsePageSpec(spec: unknown, pageCount: number, defaultAll = true) {
  const value = String(spec ?? "").trim();
  if (!value && defaultAll) return Array.from({ length: pageCount }, (_, index) => index);
  const pages: number[] = [];
  for (const segment of value.split(",").map((part) => part.trim()).filter(Boolean)) {
    const match = segment.match(/^(\d+)(?:-(\d+))?$/);
    if (!match) throw new Error(`Khoảng trang không hợp lệ: ${segment}`);
    const start = Number(match[1]);
    const end = Number(match[2] ?? start);
    const step = start <= end ? 1 : -1;
    for (let page = start; page !== end + step; page += step) {
      if (page < 1 || page > pageCount) throw new Error(`Trang ${page} nằm ngoài tài liệu.`);
      pages.push(page - 1);
    }
  }
  return pages;
}

async function mergePdf(job: ToolJob, progress: Progress) {
  const firstName = path.parse(job.inputPaths[0]).name;
  const requestedName = String(job.options.outputName ?? "").trim().replace(/\.pdf$/i, "");
  const safeName = (requestedName || firstName)
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/[. ]+$/g, "")
    .trim() || firstName;
  const target = await uniquePath(path.join(job.outputDir, `${safeName}.pdf`));
  const output = await PDFDocument.create();
  for (let index = 0; index < job.inputPaths.length; index += 1) {
    const source = await loadPdf(job.inputPaths[index]);
    const copied = await output.copyPages(source, source.getPageIndices());
    copied.forEach((page) => output.addPage(page));
    progress({ progress: 10 + Math.round(((index + 1) / job.inputPaths.length) * 80), stage: `Đang ghép tệp ${index + 1}/${job.inputPaths.length}…` });
  }
  return savePdf(output, target);
}

async function splitPdf(job: ToolJob, progress: Progress) {
  const source = await loadPdf(job.inputPaths[0]);
  const spec = String(job.options.ranges ?? "").trim();
  const groups = spec
    ? spec.split(";").map((group) => parsePageSpec(group, source.getPageCount()))
    : source.getPageIndices().map((page) => [page]);
  const results: string[] = [];
  for (let index = 0; index < groups.length; index += 1) {
    const document = await PDFDocument.create();
    const pages = await document.copyPages(source, groups[index]);
    pages.forEach((page) => document.addPage(page));
    const base = path.parse(job.inputPaths[0]).name;
    const target = await uniquePath(path.join(job.outputDir, `${base}_part_${index + 1}.pdf`));
    results.push(await savePdf(document, target));
    progress({ progress: 10 + Math.round(((index + 1) / groups.length) * 85), stage: `Đang tạo phần ${index + 1}/${groups.length}…` });
  }
  return results;
}

async function organizePdf(job: ToolJob, progress: Progress) {
  const source = await loadPdf(job.inputPaths[0]);
  const order = parsePageSpec(job.options.order, source.getPageCount());
  if (!order.length) throw new Error("Danh sách trang không được để trống.");
  const output = await PDFDocument.create();
  (await output.copyPages(source, order)).forEach((page) => output.addPage(page));
  progress({ progress: 85, stage: "Đang sắp xếp lại các trang…" });
  return savePdf(output, await outputPath(job, "organized"));
}

async function pdfToWord(job: ToolJob, progress: Progress) {
  const pages = await extractText(job.inputPaths[0]);
  const children: Paragraph[] = [];
  pages.forEach((text, index) => {
    if (index) children.push(new Paragraph({ children: [new PageBreak()] }));
    text.split(/\r?\n/).forEach((line) => children.push(new Paragraph({ children: [new TextRun(line || " ")] })));
    progress({ progress: 15 + Math.round(((index + 1) / pages.length) * 70), stage: `Đang dựng trang Word ${index + 1}/${pages.length}…` });
  });
  const document = new Document({ sections: [{ properties: {}, children }] });
  const target = await outputPath(job, "converted", ".docx");
  await fs.writeFile(target, await Packer.toBuffer(document));
  return target;
}

async function pdfToPowerPoint(job: ToolJob, progress: Progress) {
  const document = await openPdfJs(job.inputPaths[0]);
  // pptxgenjs v4's NodeNext type export is a namespace at compile time even
  // though its ESM default export is the constructor at runtime.
  const presentation = new (PptxGenJS as unknown as new () => any)();
  presentation.layout = "LAYOUT_WIDE";
  try {
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const rendered = await renderPage(document, pageNumber, 1.6, "jpeg");
      const slide = presentation.addSlide();
      const pageRatio = rendered.width / rendered.height;
      const boxRatio = 13.333 / 7.5;
      const w = pageRatio > boxRatio ? 13.333 : 7.5 * pageRatio;
      const h = pageRatio > boxRatio ? 13.333 / pageRatio : 7.5;
      slide.background = { color: "F4F4F1" };
      slide.addImage({ data: `data:image/jpeg;base64,${rendered.buffer.toString("base64")}`, x: (13.333 - w) / 2, y: (7.5 - h) / 2, w, h });
      progress({ progress: 8 + Math.round((pageNumber / document.numPages) * 84), stage: `Đang dựng slide ${pageNumber}/${document.numPages}…` });
    }
  } finally { await document.destroy(); }
  const target = await outputPath(job, "converted", ".pptx");
  await presentation.writeFile({ fileName: target });
  return target;
}

async function pdfToExcel(job: ToolJob, progress: Progress) {
  const pages = await extractText(job.inputPaths[0]);
  const workbook = new ExcelJS.Workbook();
  pages.forEach((text, index) => {
    const sheet = workbook.addWorksheet(`Trang ${index + 1}`);
    text.split(/\r?\n/).forEach((line) => {
      const cells = line.includes("\t") ? line.split("\t") : line.split(/\s{2,}/);
      sheet.addRow(cells);
    });
    sheet.columns.forEach((column) => { column.width = 22; });
    progress({ progress: 15 + Math.round(((index + 1) / pages.length) * 70), stage: `Đang trích xuất trang ${index + 1}/${pages.length}…` });
  });
  const target = await outputPath(job, "converted", ".xlsx");
  await workbook.xlsx.writeFile(target);
  return target;
}

async function officeToPdf(job: ToolJob, progress: Progress) {
  const soffice = await ensureLibreOffice();
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), "localpdf-lo-"));
  const results: string[] = [];
  try {
    for (let index = 0; index < job.inputPaths.length; index += 1) {
      const input = job.inputPaths[index];
      await runProgram(soffice, [
        `-env:UserInstallation=${pathToFileURL(profile).href}`,
        "--headless", "--convert-to", "pdf", "--outdir", job.outputDir, input,
      ]);
      const generated = path.join(job.outputDir, `${path.parse(input).name}.pdf`);
      const target = await uniquePath(path.join(job.outputDir, `${path.parse(input).name}_converted.pdf`));
      await fs.rename(generated, target).catch(async () => {
        await fs.copyFile(generated, target);
        await fs.unlink(generated);
      });
      results.push(target);
      progress({ progress: 10 + Math.round(((index + 1) / job.inputPaths.length) * 84), stage: `Đang chuyển đổi tệp ${index + 1}/${job.inputPaths.length}…` });
    }
  } finally { await fs.rm(profile, { recursive: true, force: true }); }
  return results;
}

async function pdfToJpg(job: ToolJob, progress: Progress) {
  const document = await openPdfJs(job.inputPaths[0]);
  const results: string[] = [];
  try {
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const rendered = await renderPage(document, pageNumber, Number(job.options.scale ?? 2), "jpeg");
      const base = path.parse(job.inputPaths[0]).name;
      const target = await uniquePath(path.join(job.outputDir, `${base}_page_${pageNumber}.jpg`));
      await fs.writeFile(target, rendered.buffer);
      results.push(target);
      progress({ progress: 8 + Math.round((pageNumber / document.numPages) * 86), stage: `Đang xuất ảnh ${pageNumber}/${document.numPages}…` });
    }
  } finally { await document.destroy(); }
  return results;
}

async function imagesToPdf(job: ToolJob, progress: Progress) {
  const output = await PDFDocument.create();
  for (let index = 0; index < job.inputPaths.length; index += 1) {
    const input = job.inputPaths[index];
    const normalized = await sharp(input).rotate().png().toBuffer();
    const metadata = await sharp(normalized).metadata();
    const image = await output.embedPng(normalized);
    const sourceWidth = metadata.width ?? image.width;
    const sourceHeight = metadata.height ?? image.height;
    const maxW = 595.28;
    const maxH = 841.89;
    const scale = Math.min(maxW / sourceWidth, maxH / sourceHeight, 1);
    const width = sourceWidth * scale;
    const height = sourceHeight * scale;
    const page = output.addPage([maxW, maxH]);
    page.drawImage(image, { x: (maxW - width) / 2, y: (maxH - height) / 2, width, height });
    progress({ progress: 8 + Math.round(((index + 1) / job.inputPaths.length) * 86), stage: `Đang thêm ảnh ${index + 1}/${job.inputPaths.length}…` });
  }
  return savePdf(output, await outputPath(job, "images"));
}

async function htmlToPdf(job: ToolJob, progress: Progress, services: Services) {
  const source = String(job.options.source ?? job.inputPaths[0] ?? "").trim();
  if (!source) throw new Error("Vui lòng nhập URL hoặc chọn một tệp HTML local.");
  const target = await outputPath(job, "webpage");
  progress({ progress: 30, stage: "Đang tải và dựng trang HTML…" });
  await services.createHtmlPdf(source, target);
  return target;
}

async function pdfToPdfA(job: ToolJob, progress: Progress) {
  const soffice = await ensureLibreOffice();
  const target = await outputPath(job, "pdfa");
  progress({ progress: 20, stage: "Đang chuyển sang chuẩn PDF/A-2b…" });
  const python = path.join(path.dirname(soffice), "python.exe");
  const script = runtimeAsset("libreoffice_pdfa.py");
  await runProgram(python, [script, soffice, job.inputPaths[0], target], { timeoutMs: 15 * 60_000 });
  return target;
}

function parseColor(value: unknown) {
  const hex = String(value ?? "#d44a3a").replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(hex)) return rgb(0.83, 0.29, 0.23);
  return rgb(parseInt(hex.slice(0, 2), 16) / 255, parseInt(hex.slice(2, 4), 16) / 255, parseInt(hex.slice(4, 6), 16) / 255);
}

async function editPdf(job: ToolJob, progress: Progress) {
  const document = await loadPdf(job.inputPaths[0]);
  const pageNumber = Math.max(1, Number(job.options.page ?? 1));
  const page = document.getPage(Math.min(pageNumber, document.getPageCount()) - 1);
  const text = String(job.options.text ?? "Ghi chú");
  const font = await document.embedFont(StandardFonts.Helvetica);
  page.drawText(text, {
    x: Number(job.options.x ?? 50), y: Number(job.options.y ?? 70),
    size: Number(job.options.fontSize ?? 18), font, color: parseColor(job.options.color),
  });
  if (Boolean(job.options.addBox)) {
    page.drawRectangle({ x: Number(job.options.x ?? 50) - 8, y: Number(job.options.y ?? 70) - 8, width: Number(job.options.width ?? 240), height: Number(job.options.height ?? 42), borderWidth: 1.5, borderColor: parseColor(job.options.color), opacity: 0.08 });
  }
  progress({ progress: 88, stage: "Đang ghi nội dung vào PDF…" });
  return savePdf(document, await outputPath(job, "edited"));
}

async function watermarkPdf(job: ToolJob, progress: Progress) {
  const document = await loadPdf(job.inputPaths[0]);
  const font = await document.embedFont(StandardFonts.HelveticaBold);
  const text = String(job.options.text ?? "LOCALPDF");
  const size = Number(job.options.fontSize ?? 42);
  const opacity = Number(job.options.opacity ?? 0.18);
  document.getPages().forEach((page, index) => {
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(text, size);
    page.drawText(text, { x: (width - textWidth) / 2, y: height / 2, size, font, color: parseColor(job.options.color), opacity, rotate: degrees(Number(job.options.angle ?? 35)) });
    progress({ progress: 8 + Math.round(((index + 1) / document.getPageCount()) * 84), stage: `Đang đóng dấu trang ${index + 1}/${document.getPageCount()}…` });
  });
  return savePdf(document, await outputPath(job, "watermarked"));
}

async function rotatePdf(job: ToolJob, progress: Progress) {
  const document = await loadPdf(job.inputPaths[0]);
  const pages = parsePageSpec(job.options.pages, document.getPageCount());
  const amount = Number(job.options.angle ?? 90);
  pages.forEach((pageIndex, index) => {
    const page = document.getPage(pageIndex);
    page.setRotation(degrees((page.getRotation().angle + amount) % 360));
    progress({ progress: 10 + Math.round(((index + 1) / pages.length) * 80), stage: `Đang xoay trang ${pageIndex + 1}…` });
  });
  return savePdf(document, await outputPath(job, "rotated"));
}

async function numberPdf(job: ToolJob, progress: Progress) {
  const document = await loadPdf(job.inputPaths[0]);
  const font = await document.embedFont(StandardFonts.Helvetica);
  const startAt = Number(job.options.startAt ?? 1);
  const size = Number(job.options.fontSize ?? 11);
  document.getPages().forEach((page, index) => {
    const label = String(job.options.format ?? "Trang {n} / {total}")
      .replace("{n}", String(startAt + index)).replace("{total}", String(document.getPageCount()));
    const width = font.widthOfTextAtSize(label, size);
    page.drawText(label, { x: (page.getWidth() - width) / 2, y: 22, font, size, color: rgb(0.28, 0.3, 0.28) });
    progress({ progress: 8 + Math.round(((index + 1) / document.getPageCount()) * 84), stage: `Đang đánh số trang ${index + 1}…` });
  });
  return savePdf(document, await outputPath(job, "numbered"));
}

async function cropPdf(job: ToolJob, progress: Progress) {
  const document = await loadPdf(job.inputPaths[0]);
  const left = Number(job.options.left ?? 0);
  const right = Number(job.options.right ?? 0);
  const top = Number(job.options.top ?? 0);
  const bottom = Number(job.options.bottom ?? 0);
  document.getPages().forEach((page, index) => {
    const { width, height } = page.getSize();
    if (left + right >= width || top + bottom >= height) throw new Error("Lề cắt lớn hơn kích thước trang.");
    page.setCropBox(left, bottom, width - left - right, height - top - bottom);
    progress({ progress: 8 + Math.round(((index + 1) / document.getPageCount()) * 84), stage: `Đang cắt trang ${index + 1}…` });
  });
  return savePdf(document, await outputPath(job, "cropped"));
}

async function pdfForms(job: ToolJob, progress: Progress) {
  const document = await loadPdf(job.inputPaths[0]);
  const form = document.getForm();
  const fields = (job.options.fields ?? {}) as Record<string, string | boolean>;
  if (Object.keys(fields).length) {
    for (const [name, value] of Object.entries(fields)) {
      const field = form.getFieldMaybe(name);
      if (!field) continue;
      if (typeof value === "boolean" && "check" in field) value ? (field as never as { check: () => void }).check() : (field as never as { uncheck: () => void }).uncheck();
      else if ("setText" in field) (field as never as { setText: (value: string) => void }).setText(String(value));
    }
    progress({ progress: 86, stage: "Đang điền biểu mẫu…" });
    return { path: await savePdf(document, await outputPath(job, "filled_form")), fieldsCreated: 0 };
  }

  const fragments = await extractFragments(job.inputPaths[0]);
  const labelPattern = /(họ.?tên|full.?name|\bname\b|\bemail\b|e-mail|địa.?chỉ|\baddress\b|điện.?thoại|\bphone\b|\bdate\b|\bcode\b|ghi.?chú|\bnote\b)/i;
  const matches = fragments.filter((fragment) => labelPattern.test(fragment.text.trim())).slice(0, 80);
  const existingNames = new Set(form.getFields().map((field) => field.getName()));
  let created = 0;
  for (const fragment of matches) {
    const page = document.getPage(fragment.page - 1);
    const base = fragment.text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "field";
    let name = base;
    while (existingNames.has(name)) name = `${base}_${created + 1}`;
    existingNames.add(name);
    const field = form.createTextField(name);
    const fieldWidth = Math.min(Math.max(150, page.getWidth() - fragment.x - fragment.width - 30), 280);
    field.addToPage(page, { x: Math.min(fragment.x + fragment.width + 12, page.getWidth() - fieldWidth - 12), y: Math.max(12, fragment.y - 4), width: fieldWidth, height: Math.max(20, fragment.height + 8), borderWidth: 1, borderColor: rgb(0.58, 0.61, 0.56), backgroundColor: rgb(1, 1, 1) });
    created += 1;
    progress({ progress: 18 + Math.round((created / Math.max(matches.length, 1)) * 70), stage: `Đã phát hiện ${created} trường…` });
  }
  if (!created) throw new Error("Không phát hiện được nhãn trường rõ ràng trong tài liệu này.");
  return { path: await savePdf(document, await outputPath(job, "detected_form")), fieldsCreated: created };
}

async function unlockPdf(job: ToolJob, progress: Progress) {
  const target = await outputPath(job, "unlocked");
  const password = String(job.options.password ?? "");
  progress({ progress: 35, stage: "Đang gỡ bảo vệ bằng mật khẩu đã cung cấp…" });
  const input = new Uint8Array(await fs.readFile(job.inputPaths[0]));
  const decrypted = await decryptPDF(input, password);
  await fs.writeFile(target, decrypted);
  return target;
}

async function protectPdf(job: ToolJob, progress: Progress) {
  const target = await outputPath(job, "protected");
  const password = String(job.options.password ?? "");
  if (password.length < 4) throw new Error("Mật khẩu cần có ít nhất 4 ký tự.");
  progress({ progress: 35, stage: "Đang mã hóa PDF bằng AES-256…" });
  const input = new Uint8Array(await fs.readFile(job.inputPaths[0]));
  const encrypted = await encryptPDF(input, password, {
    algorithm: "AES-256",
    ownerPassword: password,
    allowPrinting: true,
    allowModifying: false,
    allowCopying: false,
    allowAnnotating: true,
    allowFillingForms: true,
    allowExtraction: true,
    allowAssembly: false,
    allowHighQualityPrint: true,
  });
  await fs.writeFile(target, encrypted);
  return target;
}

function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

async function comparePdf(job: ToolJob, progress: Progress) {
  const [leftPages, rightPages] = await Promise.all(job.inputPaths.map(extractText));
  progress({ progress: 58, stage: "Đang đối chiếu nội dung…" });
  const left = leftPages.join("\n\n--- Trang mới ---\n\n");
  const right = rightPages.join("\n\n--- Trang mới ---\n\n");
  const changes = diffLines(left, right);
  const blocks = changes.map((change) => {
    const kind = change.added ? "added" : change.removed ? "removed" : "same";
    return `<pre class="${kind}">${escapeHtml(change.value)}</pre>`;
  }).join("");
  const html = `<!doctype html><meta charset="utf-8"><title>Báo cáo so sánh PDF</title><style>body{font:14px/1.55 system-ui;margin:40px;color:#252825}h1{font-size:24px}.meta{color:#687068}.diff{border:1px solid #dfe2db;border-radius:14px;overflow:hidden}.diff pre{white-space:pre-wrap;margin:0;padding:4px 14px;font:13px/1.5 ui-monospace}.added{background:#e8f6ec;color:#176b37}.removed{background:#fdebea;color:#9d2d27;text-decoration:line-through}.same{color:#727972}</style><h1>Báo cáo so sánh PDF</h1><p class="meta">A: ${escapeHtml(path.basename(job.inputPaths[0]))}<br>B: ${escapeHtml(path.basename(job.inputPaths[1]))}</p><div class="diff">${blocks}</div>`;
  const target = await outputPath(job, "comparison", ".html");
  await fs.writeFile(target, html, "utf8");
  return target;
}

async function redactPdf(job: ToolJob, progress: Progress) {
  const terms = String(job.options.terms ?? "").split(",").map((term) => term.trim().toLowerCase()).filter(Boolean);
  if (!terms.length) throw new Error("Vui lòng nhập ít nhất một từ hoặc cụm từ cần xóa vĩnh viễn.");
  const fragments = await extractFragments(job.inputPaths[0]);
  const hits = fragments.filter((fragment) => terms.some((term) => fragment.text.toLowerCase().includes(term)));
  if (!hits.length) throw new Error("Không tìm thấy cụm từ cần xóa trong lớp văn bản của PDF.");
  const source = await openPdfJs(job.inputPaths[0]);
  const output = await PDFDocument.create();
  try {
    for (let pageNumber = 1; pageNumber <= source.numPages; pageNumber += 1) {
      const rendered = await renderPage(source, pageNumber, 2, "png");
      const pageHits = hits.filter((hit) => hit.page === pageNumber);
      const fragment = fragments.find((item) => item.page === pageNumber);
      const pageWidth = fragment?.pageWidth ?? rendered.width / 2;
      const pageHeight = fragment?.pageHeight ?? rendered.height / 2;
      const scaleX = rendered.width / pageWidth;
      const scaleY = rendered.height / pageHeight;
      const overlays = pageHits.map((hit) => ({
        input: { create: { width: Math.max(2, Math.ceil(hit.width * scaleX + 8)), height: Math.max(2, Math.ceil(hit.height * scaleY + 6)), channels: 4 as const, background: "#000000" } },
        left: Math.max(0, Math.floor(hit.x * scaleX - 4)),
        top: Math.max(0, Math.floor((pageHeight - hit.y - hit.height) * scaleY - 3)),
      }));
      const flattened = await sharp(rendered.buffer).composite(overlays).jpeg({ quality: 92 }).toBuffer();
      const image = await output.embedJpg(flattened);
      const page = output.addPage([pageWidth, pageHeight]);
      page.drawImage(image, { x: 0, y: 0, width: pageWidth, height: pageHeight });
      progress({ progress: 8 + Math.round((pageNumber / source.numPages) * 86), stage: `Đang làm phẳng trang ${pageNumber}/${source.numPages}…` });
    }
  } finally { await source.destroy(); }
  return savePdf(output, await outputPath(job, "redacted"));
}
