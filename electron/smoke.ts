import fs from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import sharp from "sharp";
import { runTool } from "./engine/index.js";
import type { ToolId, ToolJob } from "./types.js";

export async function runEngineSmoke(root: string) {
  await fs.rm(root, { recursive: true, force: true });
  await fs.mkdir(root, { recursive: true });
  const inputDir = path.join(root, "input");
  const outputDir = path.join(root, "output");
  await fs.mkdir(inputDir);
  await fs.mkdir(outputDir);

  const first = path.join(inputDir, "first.pdf");
  const second = path.join(inputDir, "second.pdf");
  await createPdf(first, ["Name:", "Email:", "Secret: 123456"]);
  await createPdf(second, ["Name: Nguyen Van B", "Email: second@example.com"]);
  const image = path.join(inputDir, "photo.png");
  await sharp({ create: { width: 320, height: 180, channels: 4, background: "#d94e3f" } }).png().toFile(image);

  const cases: Array<{ toolId: ToolId; inputs: string[]; options?: Record<string, unknown> }> = [
    { toolId: "merge-pdf", inputs: [first, second], options: { outputName: "bao-cao-ghep" } },
    { toolId: "split-pdf", inputs: [first], options: { ranges: "1;2;3" } },
    { toolId: "organize-pdf", inputs: [first], options: { order: "3,1" } },
    { toolId: "pdf-to-word", inputs: [first, second] },
    { toolId: "pdf-to-powerpoint", inputs: [first, second] },
    { toolId: "pdf-to-excel", inputs: [first, second] },
    { toolId: "pdf-to-jpg", inputs: [first], options: { scale: 1 } },
    { toolId: "jpg-to-pdf", inputs: [image] },
    { toolId: "html-to-pdf", inputs: [], options: { source: "offline-smoke.html" } },
    { toolId: "edit-pdf", inputs: [first], options: { text: "Smoke test", page: 1 } },
    { toolId: "watermark", inputs: [first], options: { text: "TEST" } },
    { toolId: "rotate-pdf", inputs: [first], options: { pages: "1-2", angle: 90 } },
    { toolId: "page-numbers", inputs: [first] },
    { toolId: "crop-pdf", inputs: [first], options: { left: 5, right: 5, top: 5, bottom: 5 } },
    { toolId: "pdf-forms", inputs: [first] },
    { toolId: "compare-pdf", inputs: [first, second] },
    { toolId: "redact-pdf", inputs: [first], options: { terms: "123456" } },
  ];

  const report: Array<{ toolId: ToolId; ok: boolean; outputs?: string[]; error?: string }> = [];
  for (const item of cases) {
    const job: ToolJob = {
      id: `smoke-${item.toolId}`,
      toolId: item.toolId,
      inputPaths: item.inputs,
      outputDir,
      options: item.options ?? {},
    };
    try {
      const result = await runTool(job, () => undefined, {
        createHtmlPdf: async (_source, target) => createPdf(target, ["HTML smoke"]),
      });
      for (const output of result.outputPaths) await fs.access(output);
      report.push({ toolId: item.toolId, ok: true, outputs: result.outputPaths.map((itemPath) => path.basename(itemPath)) });
    } catch (reason) {
      report.push({ toolId: item.toolId, ok: false, error: reason instanceof Error ? reason.stack ?? reason.message : String(reason) });
    }
  }
  if (process.env.LOCALPDF_REAL_CORPUS) {
    const realPdfs = ["sample-brochure.pdf", "sample-contract.pdf", "sample-ebook.pdf", "sample-pdf-1mb.pdf"]
      .map((name) => path.join(process.env.LOCALPDF_REAL_CORPUS!, name));
    const realCases: Array<{ toolId: ToolId; options?: Record<string, unknown> }> = [
      { toolId: "merge-pdf" },
      { toolId: "merge-pdf", options: { outputName: "hop-dong-tong-hop.pdf" } },
      { toolId: "pdf-to-word" },
      { toolId: "pdf-to-powerpoint" },
      { toolId: "pdf-to-excel" },
    ];
    for (const [index, realCase] of realCases.entries()) {
      try {
        const result = await runTool({
          id: `real-${realCase.toolId}-${index}`,
          toolId: realCase.toolId,
          inputPaths: realPdfs,
          outputDir,
          options: realCase.options ?? {},
        }, () => undefined, { createHtmlPdf: async (_source, target) => createPdf(target, ["HTML smoke"]) });
        for (const output of result.outputPaths) await fs.access(output);
        report.push({ toolId: realCase.toolId, ok: true, outputs: result.outputPaths.map((itemPath) => path.basename(itemPath)) });
      } catch (reason) {
        report.push({ toolId: realCase.toolId, ok: false, error: reason instanceof Error ? reason.stack ?? reason.message : String(reason) });
      }
    }
  }
  try {
    const protectedResult = await runTool({
      id: "smoke-protect-pdf", toolId: "protect-pdf", inputPaths: [first], outputDir,
      options: { password: "localpdf-test" },
    }, () => undefined, { createHtmlPdf: async (_source, target) => createPdf(target, ["HTML smoke"]) });
    report.push({ toolId: "protect-pdf", ok: true, outputs: protectedResult.outputPaths.map((itemPath) => path.basename(itemPath)) });
    const unlockedResult = await runTool({
      id: "smoke-unlock-pdf", toolId: "unlock-pdf", inputPaths: protectedResult.outputPaths, outputDir,
      options: { password: "localpdf-test" },
    }, () => undefined, { createHtmlPdf: async (_source, target) => createPdf(target, ["HTML smoke"]) });
    report.push({ toolId: "unlock-pdf", ok: true, outputs: unlockedResult.outputPaths.map((itemPath) => path.basename(itemPath)) });
  } catch (reason) {
    report.push({ toolId: "protect-pdf", ok: false, error: reason instanceof Error ? reason.stack ?? reason.message : String(reason) });
  }
  if (process.env.LOCALPDF_LIBREOFFICE_PATH) {
    const runtimeCases: Array<{ toolId: ToolId; input: string }> = [
      { toolId: "word-to-pdf", input: path.join(outputDir, "first_converted.docx") },
      { toolId: "powerpoint-to-pdf", input: path.join(outputDir, "first_converted.pptx") },
      { toolId: "excel-to-pdf", input: path.join(outputDir, "first_converted.xlsx") },
      { toolId: "pdf-to-pdfa", input: first },
    ];
    for (const runtimeCase of runtimeCases) {
      try {
        const result = await runTool({
          id: `smoke-${runtimeCase.toolId}`, toolId: runtimeCase.toolId,
          inputPaths: [runtimeCase.input], outputDir, options: {},
        }, () => undefined, { createHtmlPdf: async (_source, target) => createPdf(target, ["HTML smoke"]) });
        report.push({ toolId: runtimeCase.toolId, ok: true, outputs: result.outputPaths.map((itemPath) => path.basename(itemPath)) });
      } catch (reason) {
        report.push({ toolId: runtimeCase.toolId, ok: false, error: reason instanceof Error ? reason.stack ?? reason.message : String(reason) });
      }
    }
  }
  await fs.writeFile(path.join(root, "report.json"), JSON.stringify(report, null, 2));
  const failed = report.filter((item) => !item.ok);
  if (failed.length) throw new Error(`Engine smoke test failed: ${failed.map((item) => item.toolId).join(", ")}`);
}

async function createPdf(target: string, lines: string[]) {
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);
  lines.forEach((line, index) => {
    const page = document.addPage([595, 842]);
    page.drawText(line, { x: 54, y: 760, size: 18, font, color: rgb(0.12, 0.14, 0.12) });
    page.drawText(`Page ${index + 1}`, { x: 54, y: 720, size: 12, font });
  });
  await fs.writeFile(target, await document.save());
}
