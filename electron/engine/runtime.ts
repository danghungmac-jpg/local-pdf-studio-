import { app } from "electron";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

function runtimeRoot() {
  return app.isPackaged
    ? path.join(process.resourcesPath, "runtime")
    : path.resolve(app.getAppPath(), "build", "runtime");
}

export function runtimeAsset(name: string) {
  return path.join(runtimeRoot(), name);
}

export function findProgram(name: "soffice") {
  const roots = runtimeRoot();
  const candidates: Record<typeof name, string[]> = {
    soffice: [
      process.env.LOCALPDF_LIBREOFFICE_PATH ?? "",
      path.join(app.getPath("userData"), "runtime", "LibreOffice", "program", "soffice.exe"),
      path.join(roots, "LibreOffice", "program", "soffice.exe"),
      path.join(roots, "LibreOfficePortable", "App", "libreoffice", "program", "soffice.exe"),
      "C:\\Program Files\\LibreOffice\\program\\soffice.exe",
    ],
  };
  return candidates[name].find((candidate) => fs.existsSync(candidate));
}

export async function runProgram(
  executable: string,
  args: string[],
  options: { cwd?: string; timeoutMs?: number } = {},
) {
  return new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
    const child = spawn(executable, args, {
      cwd: options.cwd,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => (stdout += chunk.toString()));
    child.stderr.on("data", (chunk) => (stderr += chunk.toString()));
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error("Tác vụ vượt quá thời gian cho phép."));
    }, options.timeoutMs ?? 10 * 60_000);
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(stderr.trim() || stdout.trim() || `Tiến trình kết thúc với mã ${code}.`));
    });
  });
}

export async function ensureLibreOffice() {
  const existing = findProgram("soffice");
  if (existing) return existing;

  const installersDir = path.join(runtimeRoot(), "installers");
  const installer = fs.existsSync(installersDir)
    ? fs.readdirSync(installersDir).find((name) => /^LibreOffice_.+_Win_x86-64\.msi$/i.test(name))
    : undefined;
  if (!installer) throw new Error("Thiếu LibreOffice runtime trong gói ứng dụng.");

  const target = path.join(app.getPath("userData"), "runtime", "LibreOffice");
  fs.mkdirSync(target, { recursive: true });
  await runProgram("msiexec.exe", [
    "/a",
    path.join(installersDir, installer),
    `TARGETDIR=${target}`,
    "/qn",
    "/norestart",
  ], { timeoutMs: 20 * 60_000 });
  const executable = path.join(target, "program", "soffice.exe");
  if (!fs.existsSync(executable)) throw new Error("Không thể chuẩn bị LibreOffice runtime.");
  return executable;
}
