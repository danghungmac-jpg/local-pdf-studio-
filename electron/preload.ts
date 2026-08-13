import { contextBridge, ipcRenderer, webUtils } from "electron";
import type { JobProgress, ToolJob, ToolResult } from "./types.js";

contextBridge.exposeInMainWorld("localPdf", {
  pickFiles: (extensions?: string[]) => ipcRenderer.invoke("dialog:pick-files", extensions),
  pickFolder: () => ipcRenderer.invoke("dialog:pick-folder"),
  defaultOutputFolder: () => ipcRenderer.invoke("dialog:default-output"),
  getDroppedPaths: (files: File[]) => files.map((file) => webUtils.getPathForFile(file)),
  inspectFiles: (paths: string[]) => ipcRenderer.invoke("files:inspect", paths),
  runTool: (job: ToolJob): Promise<ToolResult> => ipcRenderer.invoke("engine:run", job),
  revealFile: (path: string) => ipcRenderer.invoke("files:reveal", path),
  openFile: (path: string) => ipcRenderer.invoke("files:open", path),
  onProgress: (callback: (progress: JobProgress) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: JobProgress) => callback(progress);
    ipcRenderer.on("engine:progress", listener);
    return () => ipcRenderer.removeListener("engine:progress", listener);
  },
});
