import fs from "node:fs/promises";
import { createCanvas } from "@napi-rs/canvas";
import { getDocument, type PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";

export interface TextFragment {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  page: number;
  pageWidth: number;
  pageHeight: number;
}

export async function openPdfJs(filePath: string): Promise<PDFDocumentProxy> {
  const bytes = await fs.readFile(filePath);
  return getDocument({
    data: new Uint8Array(bytes),
    useSystemFonts: true,
  }).promise;
}

export async function renderPage(
  document: PDFDocumentProxy,
  pageNumber: number,
  scale = 1.65,
  format: "png" | "jpeg" = "png",
) {
  const page = await document.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
  const context = canvas.getContext("2d");
  await page.render({
    canvas: canvas as never,
    canvasContext: context as never,
    viewport,
    intent: "print",
  }).promise;
  const buffer = format === "jpeg" ? canvas.toBuffer("image/jpeg", 88) : canvas.toBuffer("image/png");
  page.cleanup();
  return { buffer, width: canvas.width, height: canvas.height, viewport };
}

export async function extractText(filePath: string) {
  const document = await openPdfJs(filePath);
  const pages: string[] = [];
  try {
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      let lastY: number | undefined;
      let output = "";
      for (const rawItem of content.items) {
        if (!("str" in rawItem)) continue;
        const item = rawItem as { str: string; transform: number[]; hasEOL?: boolean };
        const y = item.transform[5];
        if (lastY !== undefined && Math.abs(lastY - y) > 3) output += "\n";
        else if (output && !output.endsWith("\n")) output += " ";
        output += item.str;
        if (item.hasEOL) output += "\n";
        lastY = y;
      }
      pages.push(output.trim());
      page.cleanup();
    }
  } finally {
    await document.destroy();
  }
  return pages;
}

export async function extractFragments(filePath: string) {
  const document = await openPdfJs(filePath);
  const fragments: TextFragment[] = [];
  try {
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();
      for (const rawItem of content.items) {
        if (!("str" in rawItem)) continue;
        const item = rawItem as { str: string; transform: number[]; width: number; height: number };
        if (!item.str.trim()) continue;
        fragments.push({
          text: item.str,
          x: item.transform[4],
          y: item.transform[5],
          width: item.width,
          height: Math.max(item.height, Math.abs(item.transform[3]), 10),
          page: pageNumber,
          pageWidth: viewport.width,
          pageHeight: viewport.height,
        });
      }
      page.cleanup();
    }
  } finally {
    await document.destroy();
  }
  return fragments;
}
