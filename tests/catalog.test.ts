import { describe, expect, it } from "vitest";
import { categories, tools } from "../src/tools";

describe("tool catalog", () => {
  it("contains exactly 23 offline tools", () => {
    expect(tools).toHaveLength(23);
    expect(new Set(tools.map((tool) => tool.id)).size).toBe(23);
    expect(tools.some((tool) => tool.id.includes("sign"))).toBe(false);
  });

  it("matches the agreed category totals", () => {
    expect(tools.filter((tool) => tool.category === "organize")).toHaveLength(3);
    expect(tools.filter((tool) => tool.category === "convert")).toHaveLength(10);
    expect(tools.filter((tool) => tool.category === "edit")).toHaveLength(6);
    expect(tools.filter((tool) => tool.category === "security")).toHaveLength(4);
    expect(categories.map((category) => category.id)).toEqual(["all", "organize", "convert", "edit", "security"]);
  });

  it("declares accepted extensions for every file-based tool", () => {
    expect(tools.every((tool) => tool.accepts.length > 0)).toBe(true);
  });

  it("supports batch conversion in both directions for Office formats", () => {
    for (const id of [
      "pdf-to-word", "pdf-to-powerpoint", "pdf-to-excel",
      "word-to-pdf", "powerpoint-to-pdf", "excel-to-pdf",
    ]) {
      expect(tools.find((tool) => tool.id === id)?.maxFiles).toBeUndefined();
      expect(tools.find((tool) => tool.id === id)?.batchMode).toBe("per-file");
    }
  });

  it("offers an optional merged PDF output name", () => {
    const merge = tools.find((tool) => tool.id === "merge-pdf");
    expect(merge?.fields?.some((field) => field.key === "outputName")).toBe(true);
  });
});
