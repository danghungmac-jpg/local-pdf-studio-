/// <reference types="vite/client" />

type ToolId = import("../electron/types").ToolId;
type ToolJob = import("../electron/types").ToolJob;
type ToolResult = import("../electron/types").ToolResult;
type FileInfo = import("../electron/types").FileInfo;
type JobProgress = import("../electron/types").JobProgress;

interface Window {
  localPdf: {
    pickFiles: (extensions?: string[]) => Promise<string[]>;
    pickFolder: () => Promise<string | null>;
    defaultOutputFolder: () => Promise<string>;
    getDroppedPaths: (files: File[]) => string[];
    inspectFiles: (paths: string[]) => Promise<FileInfo[]>;
    runTool: (job: ToolJob) => Promise<ToolResult>;
    revealFile: (path: string) => Promise<void>;
    openFile: (path: string) => Promise<string>;
    onProgress: (callback: (progress: JobProgress) => void) => () => void;
  };
}
