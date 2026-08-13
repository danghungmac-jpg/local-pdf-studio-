import { app, BrowserWindow, dialog, ipcMain, shell } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs/promises";
import { inspectFiles, runTool } from "./engine/index.js";
import type { JobProgress, ToolJob } from "./types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 940,
    minWidth: 1120,
    minHeight: 720,
    backgroundColor: "#f7f7f4",
    titleBarStyle: "hidden",
    titleBarOverlay: { color: "#f7f7f4", symbolColor: "#2f332f", height: 44 },
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) void mainWindow.loadURL(devUrl);
  else void mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));

  // Used by CI and maintainers for a deterministic visual smoke test.
  // This branch is inert in normal application launches.
  if (process.env.LOCALPDF_SCREENSHOT) {
    mainWindow.webContents.once("did-finish-load", async () => {
      await new Promise((resolve) => setTimeout(resolve, 800));
      const image = await mainWindow!.webContents.capturePage();
      await fs.writeFile(process.env.LOCALPDF_SCREENSHOT!, image.toPNG());
      app.quit();
    });
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) void shell.openExternal(url);
    return { action: "deny" };
  });
}

app.whenReady().then(async () => {
  if (process.env.LOCALPDF_ENGINE_SMOKE) {
    const { runEngineSmoke } = await import("./smoke.js");
    await runEngineSmoke(path.resolve(process.env.LOCALPDF_ENGINE_SMOKE));
    app.quit();
    return;
  }
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}).catch((error) => {
  console.error(error);
  app.exit(1);
});

app.on("window-all-closed", () => {
  app.quit();
});

ipcMain.handle("dialog:pick-files", async (_event, extensions: string[] = []) => {
  const filters = extensions.length
    ? [{ name: "Tệp hỗ trợ", extensions: extensions.map((item) => item.replace(/^\./, "")) }]
    : undefined;
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ["openFile", "multiSelections"],
    filters,
  });
  return result.canceled ? [] : result.filePaths;
});

ipcMain.handle("dialog:pick-folder", async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ["openDirectory", "createDirectory"],
  });
  return result.canceled ? null : result.filePaths[0];
});
ipcMain.handle("dialog:default-output", () => path.join(app.getPath("documents"), "LocalPDF Studio"));

ipcMain.handle("files:inspect", (_event, paths: string[]) => inspectFiles(paths));
ipcMain.handle("files:reveal", (_event, targetPath: string) => shell.showItemInFolder(targetPath));
ipcMain.handle("files:open", async (_event, targetPath: string) => shell.openPath(targetPath));

ipcMain.handle("engine:run", async (event, job: ToolJob) => {
  const output = path.resolve(job.outputDir);
  await fs.mkdir(output, { recursive: true });
  const progress = (value: Omit<JobProgress, "jobId">) => {
    event.sender.send("engine:progress", { jobId: job.id, ...value } satisfies JobProgress);
  };
  return runTool(job, progress, { createHtmlPdf });
});

async function createHtmlPdf(source: string, outputPath: string) {
  const win = new BrowserWindow({ show: false, webPreferences: { sandbox: true } });
  try {
    if (/^https?:\/\//i.test(source)) await win.loadURL(source);
    else await win.loadFile(path.resolve(source));
    const pdf = await win.webContents.printToPDF({
      printBackground: true,
      preferCSSPageSize: true,
      pageSize: "A4",
      margins: { marginType: "default" },
    });
    await fs.writeFile(outputPath, pdf);
  } finally {
    win.destroy();
  }
}
