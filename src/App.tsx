import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown, ArrowUp, Check, ChevronRight, CircleAlert, CircleCheck, File,
  FolderOpen, Gauge, History, Info, Languages, LayoutGrid, ListFilter,
  LoaderCircle, Monitor, Moon, Plus, RefreshCw, Search, ShieldCheck, Sparkles,
  Sun, Trash2, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, formatBytes } from "@/lib/utils";
import {
  categoryLabel, fieldCopy, toolCopy, tx, type Language,
} from "@/i18n";
import { categories, toolById, tools, type ToolCategory, type ToolDefinition } from "@/tools";

type ThemePreference = "system" | "light" | "dark";
type HistoryEntry = { id: string; tool: string; at: string; outputs: string[] };
type BatchStatus = "pending" | "running" | "done" | "failed";
type BatchFileState = {
  status: BatchStatus;
  progress: number;
  stage?: string;
  error?: string;
  outputs?: string[];
};

export default function App() {
  const [selectedTool, setSelectedTool] = useState<ToolId | null>(null);
  const [category, setCategory] = useState<"all" | ToolCategory>("all");
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState<Language>(() => (localStorage.getItem("language") as Language) || "vi");
  const [theme, setTheme] = useState<ThemePreference>(() => (localStorage.getItem("themePreference") as ThemePreference) || "system");
  const [history, setHistory] = useState<HistoryEntry[]>(() => JSON.parse(localStorage.getItem("history") || "[]"));

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.dataset.theme = theme === "system" ? (media.matches ? "dark" : "light") : theme;
      document.documentElement.dataset.themePreference = theme;
    };
    apply();
    media.addEventListener("change", apply);
    localStorage.setItem("themePreference", theme);
    return () => media.removeEventListener("change", apply);
  }, [theme]);

  useEffect(() => { localStorage.setItem("language", language); }, [language]);

  const filtered = useMemo(() => tools.filter((tool) => {
    const matchesCategory = category === "all" || tool.category === category;
    const keyword = query.toLowerCase().trim();
    const copy = toolCopy(language, tool);
    return matchesCategory && (!keyword || `${copy.title} ${copy.description}`.toLowerCase().includes(keyword));
  }), [category, language, query]);

  const remember = (entry: HistoryEntry) => {
    const next = [entry, ...history].slice(0, 20);
    setHistory(next);
    localStorage.setItem("history", JSON.stringify(next));
  };

  const cycleTheme = () => setTheme((current) => current === "system" ? "light" : current === "light" ? "dark" : "system");
  const themeTitle = tx(language, theme === "system" ? "systemTheme" : theme === "light" ? "lightTheme" : "darkTheme");

  return (
    <div className="app-shell">
      <header className="titlebar">
        <button className="brand" onClick={() => setSelectedTool(null)}>
          <LogoMark />
          <span>LocalPDF <strong>Studio</strong></span>
          <small>Windows</small>
        </button>
        <div className="titlebar-status"><ShieldCheck size={14} /> {tx(language, "privacyStatus")}</div>
        <Button variant="ghost" size="icon" title={tx(language, "switchLanguage")} aria-label={tx(language, "switchLanguage")} onClick={() => setLanguage(language === "vi" ? "en" : "vi")}>
          <Languages size={16} /><span className="language-code">{language.toUpperCase()}</span>
        </Button>
        <Button variant="ghost" size="icon" title={themeTitle} aria-label={themeTitle} onClick={cycleTheme}>
          {theme === "system" ? <Monitor size={17} /> : theme === "light" ? <Sun size={17} /> : <Moon size={17} />}
        </Button>
      </header>

      <aside className="sidebar">
        <nav>
          {categories.map((item) => (
            <button key={item.id} className={cn("nav-item", !selectedTool && category === item.id && "active")} onClick={() => { setCategory(item.id); setSelectedTool(null); }}>
              {item.id === "all" ? <LayoutGrid size={17} /> : <ListFilter size={17} />}
              <span>{categoryLabel(language, item.id, item.label)}</span>
              {item.id !== "all" && <small>{tools.filter((tool) => tool.category === item.id).length}</small>}
            </button>
          ))}
        </nav>
        <div className="sidebar-divider" />
        <div className="sidebar-heading">{tx(language, "recent")}</div>
        <div className="history-list">
          {history.slice(0, 5).map((entry) => (
            <button key={entry.id} className="history-item" onClick={() => window.localPdf.revealFile(entry.outputs[0])}>
              <History size={15} /><span><strong>{entry.tool}</strong><small>{entry.at}</small></span>
            </button>
          ))}
          {!history.length && <div className="empty-history">{tx(language, "noRecent")}</div>}
        </div>
        <div className="privacy-card"><ShieldCheck size={18} /><div><strong>{tx(language, "privacyTitle")}</strong><span>{tx(language, "privacyCopy")}</span></div></div>
      </aside>

      <main className="main-content">
        {selectedTool ? (
          <Workspace language={language} tool={toolById[selectedTool]} onBack={() => setSelectedTool(null)} onComplete={remember} />
        ) : (
          <Dashboard language={language} tools={filtered} category={category} query={query} setQuery={setQuery} selectTool={setSelectedTool} />
        )}
      </main>
    </div>
  );
}

function LogoMark() {
  return <span className="brand-mark" aria-hidden="true">
    <svg viewBox="0 0 32 32" role="presentation">
      <path d="M9 7.5h10.5l4 4V24a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9.5a2 2 0 0 1 2-2Z" />
      <path className="brand-fold" d="M19.5 7.5V12h4" />
      <path className="brand-flow" d="M11 17h8m-8 4h5" />
    </svg>
  </span>;
}

function Dashboard({ language, tools: visibleTools, category, query, setQuery, selectTool }: {
  language: Language; tools: ToolDefinition[]; category: "all" | ToolCategory; query: string; setQuery: (value: string) => void; selectTool: (id: ToolId) => void;
}) {
  return (
    <div className="dashboard">
      <section className="hero">
        <div>
          <div className="eyebrow"><Sparkles size={14} /> {tx(language, "eyebrow")}</div>
          <h1>{tx(language, "heroTop")}<br /><span>{tx(language, "heroBottom")}</span></h1>
          <p>{tx(language, "heroBody")}</p>
        </div>
        <div className="hero-stat"><Gauge size={22} /><strong>23</strong><span>{tx(language, "localTools")}</span></div>
      </section>
      <div className="toolbar-row">
        <div className="search-box"><Search size={17} /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={tx(language, "searchPlaceholder")} /></div>
        <span>{visibleTools.length} {tx(language, "tools")}</span>
      </div>
      <section className="tool-grid">
        {visibleTools.map((tool) => {
          const Icon = tool.icon;
          const copy = toolCopy(language, tool);
          const quality = tool.quality === "native" ? tx(language, "native") : tool.quality === "runtime" ? tx(language, "runtime") : tx(language, "bestEffort");
          return (
            <button type="button" key={tool.id} className="card tool-card" onClick={() => selectTool(tool.id)}>
              <div className={`tool-icon category-${tool.category}`}><Icon size={22} /></div>
              <div className="tool-copy"><h2>{copy.title}</h2><p>{copy.description}</p></div>
              <div className="tool-meta"><span className={`quality quality-${tool.quality}`}>{quality}</span><ChevronRight size={17} /></div>
            </button>
          );
        })}
      </section>
      {!visibleTools.length && <div className="no-results"><Search size={28} /><strong>{tx(language, "noTool")}</strong><span>{tx(language, "tryKeyword")}</span></div>}
      {category === "all" && <p className="dashboard-note"><Info size={14} /> {tx(language, "dashboardNote")}</p>}
    </div>
  );
}

function Workspace({ language, tool, onBack, onComplete }: { language: Language; tool: ToolDefinition; onBack: () => void; onComplete: (entry: HistoryEntry) => void }) {
  const copy = toolCopy(language, tool);
  const [files, setFiles] = useState<FileInfo[]>([]);
  const [options, setOptions] = useState<Record<string, unknown>>(() => Object.fromEntries((tool.fields ?? []).map((field) => [field.key, field.defaultValue ?? ""])));
  const [outputDir, setOutputDir] = useState("");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<ToolResult | null>(null);
  const [batchStates, setBatchStates] = useState<Record<string, BatchFileState>>({});
  const activeJobs = useRef<Record<string, { path: string; index: number; total: number }>>({});

  useEffect(() => { void window.localPdf.defaultOutputFolder().then(setOutputDir); }, []);
  useEffect(() => window.localPdf.onProgress((update) => {
    const active = activeJobs.current[update.jobId];
    if (active) {
      setBatchStates((current) => ({ ...current, [active.path]: { ...current[active.path], status: "running", progress: update.progress, stage: update.stage } }));
      setProgress(Math.round(((active.index + update.progress / 100) / active.total) * 100));
      setStage(`${tx(language, "running")} ${active.index + 1}/${active.total}`);
    } else {
      setProgress(update.progress);
      setStage(language === "vi" ? update.stage : `${tx(language, "processing")} ${update.progress}%`);
    }
  }), [language]);

  const addPaths = async (paths: string[]) => {
    if (!paths.length) return;
    const inspected = await window.localPdf.inspectFiles(paths);
    const accepted = inspected.filter((file) => tool.accepts.includes(file.extension.replace(".", "").toLowerCase()));
    setFiles((current) => {
      const unique = [...current, ...accepted].filter((file, index, all) => all.findIndex((candidate) => candidate.path === file.path) === index);
      return tool.maxFiles ? unique.slice(0, tool.maxFiles) : unique;
    });
    setBatchStates((current) => {
      const next = { ...current };
      accepted.forEach((file) => { next[file.path] ??= { status: "pending", progress: 0 }; });
      return next;
    });
    setResult(null);
    setError(accepted.length !== inspected.length ? tx(language, "skippedFiles") : "");
  };

  const chooseFiles = async () => addPaths(await window.localPdf.pickFiles(tool.accepts));
  const move = (index: number, direction: -1 | 1) => setFiles((current) => {
    const next = [...current]; const target = index + direction;
    if (target < 0 || target >= next.length) return current;
    [next[index], next[target]] = [next[target], next[index]]; return next;
  });
  const removeFile = (index: number) => setFiles((current) => current.filter((_, item) => item !== index));
  const canRun = (tool.id === "html-to-pdf" && Boolean(options.source)) || files.length >= (tool.minFiles ?? 1);

  const executeBatchFile = async (file: FileInfo, index: number, total: number) => {
    const jobId = crypto.randomUUID();
    activeJobs.current[jobId] = { path: file.path, index, total };
    setBatchStates((current) => ({ ...current, [file.path]: { status: "running", progress: 0 } }));
    try {
      const response = await window.localPdf.runTool({ id: jobId, toolId: tool.id, inputPaths: [file.path], outputDir, options });
      setBatchStates((current) => ({ ...current, [file.path]: { status: "done", progress: 100, outputs: response.outputPaths } }));
      return { response };
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : String(reason);
      setBatchStates((current) => ({ ...current, [file.path]: { status: "failed", progress: 100, error: message } }));
      return { error: message };
    } finally {
      delete activeJobs.current[jobId];
    }
  };

  const runBatch = async () => {
    setBatchStates(Object.fromEntries(files.map((file) => [file.path, { status: "pending", progress: 0 } satisfies BatchFileState])));
    const outputs: string[] = [];
    let failed = 0;
    for (let index = 0; index < files.length; index += 1) {
      const outcome = await executeBatchFile(files[index], index, files.length);
      if (outcome.response) outputs.push(...outcome.response.outputPaths);
      else failed += 1;
    }
    if (outputs.length) {
      const response: ToolResult = { jobId: crypto.randomUUID(), outputPaths: outputs, message: tx(language, "createdFiles", { count: outputs.length }), details: { failedCount: failed } };
      setResult(response);
      onComplete({ id: response.jobId, tool: copy.title, at: new Date().toLocaleString(language === "vi" ? "vi-VN" : "en-US"), outputs });
    }
    if (failed) setError(tx(language, "failedCount", { count: failed }));
  };

  const run = async () => {
    setRunning(true); setProgress(0); setStage(tx(language, "starting")); setError(""); setResult(null);
    try {
      if (tool.batchMode === "per-file" && files.length) {
        await runBatch();
      } else {
        const response = await window.localPdf.runTool({ id: crypto.randomUUID(), toolId: tool.id, inputPaths: files.map((file) => file.path), outputDir, options });
        setResult(response);
        onComplete({ id: response.jobId, tool: copy.title, at: new Date().toLocaleString(language === "vi" ? "vi-VN" : "en-US"), outputs: response.outputPaths });
      }
    } catch (reason) { setError(reason instanceof Error ? reason.message : String(reason)); }
    finally { setRunning(false); }
  };

  const retryFile = async (file: FileInfo) => {
    setRunning(true); setError("");
    const outcome = await executeBatchFile(file, 0, 1);
    if (outcome.response) {
      const outputPaths = [...new Set([...(result?.outputPaths ?? []), ...outcome.response.outputPaths])];
      const response = { ...outcome.response, outputPaths, message: tx(language, "createdFiles", { count: outputPaths.length }) };
      setResult(response);
      onComplete({ id: response.jobId, tool: copy.title, at: new Date().toLocaleString(language === "vi" ? "vi-VN" : "en-US"), outputs: outcome.response.outputPaths });
    } else {
      setError(tx(language, "failedCount", { count: 1 }));
    }
    setRunning(false);
  };

  const completedCount = files.filter((file) => batchStates[file.path]?.status === "done").length;

  return (
    <div className="workspace">
      <div className="breadcrumb"><button onClick={onBack}>{tx(language, "allTools")}</button><ChevronRight size={14} /><span>{copy.title}</span></div>
      <div className="workspace-header"><div className={`tool-icon large category-${tool.category}`}><tool.icon size={26} /></div><div><h1>{copy.title}</h1><p>{copy.description}</p></div></div>
      <div className="workspace-grid">
        <section className="file-pane">
          <div className="pane-header"><div><span className="step">1</span><strong>{tx(language, "chooseArrange")}</strong></div><Button size="sm" onClick={chooseFiles}><Plus size={15} /> {tx(language, "addFiles")}</Button></div>
          <div className={cn("drop-zone", files.length && "has-files")}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); void addPaths(window.localPdf.getDroppedPaths(Array.from(event.dataTransfer.files))); }}>
            {!files.length ? <><FolderOpen size={34} /><strong>{tx(language, "dropFiles")}</strong><span>{tx(language, "chooseFromPc")} · {tool.accepts.map((item) => `.${item}`).join(", ")}</span><Button variant="secondary" onClick={chooseFiles}>{tx(language, "chooseFiles")}</Button></> : (
              <div className="file-list">
                {files.map((file, index) => {
                  const state = batchStates[file.path] ?? { status: "pending", progress: 0 };
                  return <div className={cn("file-row", tool.batchMode && `file-${state.status}`)} key={file.path}>
                    <div className="file-order">{index + 1}</div><File size={20} />
                    <div className="file-name"><strong>{file.name}</strong><span>{formatBytes(file.size)}{file.pageCount ? ` · ${file.pageCount} ${language === "vi" ? "trang" : "pages"}` : ""}</span>{tool.batchMode && state.status === "running" && <div className="file-progress"><span style={{ width: `${state.progress}%` }} /></div>}</div>
                    {tool.batchMode && <FileStatus language={language} state={state} onRetry={() => void retryFile(file)} disabled={running} />}
                    <div className="file-actions"><Button variant="ghost" size="icon" disabled={index === 0 || running} onClick={() => move(index, -1)}><ArrowUp size={15} /></Button><Button variant="ghost" size="icon" disabled={index === files.length - 1 || running} onClick={() => move(index, 1)}><ArrowDown size={15} /></Button><Button variant="ghost" size="icon" disabled={running} onClick={() => removeFile(index)}><Trash2 size={15} /></Button></div>
                  </div>;
                })}
              </div>
            )}
          </div>
          <div className="yazi-hint"><LayoutGrid size={14} /><span><strong>{tx(language, "workflow")}</strong> {tx(language, "workflowCopy")}</span></div>
        </section>

        <aside className="options-pane">
          <div className="pane-header"><div><span className="step">2</span><strong>{tx(language, "options")}</strong></div></div>
          {!tool.fields?.length && <div className="automatic-options"><Check size={20} /><strong>{tx(language, "automatic")}</strong><span>{tx(language, "automaticCopy")}</span></div>}
          <div className="option-fields">{tool.fields?.map((field) => {
            const display = fieldCopy(language, tool.id, field);
            const placeholder = field.key === "outputName" && files[0] ? files[0].name.replace(/\.[^.]+$/, "") : display.placeholder;
            return <label key={field.key} className={cn("field", field.type === "checkbox" && "checkbox-field")}>
              {field.type === "checkbox" ? <><input type="checkbox" checked={Boolean(options[field.key])} onChange={(event) => setOptions({ ...options, [field.key]: event.target.checked })} /><span>{display.label}</span></> : <><span>{display.label}</span>{field.type === "select" ? <select value={String(options[field.key] ?? "")} onChange={(event) => setOptions({ ...options, [field.key]: event.target.value })}>{field.choices?.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}</select> : <Input type={field.type} value={String(options[field.key] ?? "")} placeholder={placeholder} onChange={(event) => setOptions({ ...options, [field.key]: field.type === "number" ? Number(event.target.value) : event.target.value })} />}{display.help && <small>{display.help}</small>}</>}
            </label>;
          })}</div>
          <label className="field output-field"><span>{tx(language, "outputFolder")}</span><div><Input readOnly value={outputDir} /><Button variant="secondary" size="icon" onClick={async () => setOutputDir((await window.localPdf.pickFolder()) ?? outputDir)}><FolderOpen size={16} /></Button></div></label>
          {tool.batchMode && <div className="batch-note"><RefreshCw size={15} /><span>{tx(language, "batchHint")}</span></div>}
          {tool.quality !== "native" && <div className="quality-note"><Info size={16} /><span>{tool.quality === "runtime" ? tx(language, "runtimeNote") : tx(language, "bestEffortNote")}</span></div>}
        </aside>

        <aside className="result-pane">
          <div className="pane-header"><div><span className="step">3</span><strong>{tx(language, "results")}</strong></div></div>
          <div className="result-content">
            {tool.batchMode && files.length > 0 && <div className="queue-summary"><span>{tx(language, "queue")}</span><strong>{tx(language, "queueSummary", { done: completedCount, total: files.length })}</strong></div>}
            {running && <div className="result-progress"><LoaderCircle className="spin" size={23} /><div className="progress-copy"><span>{stage}</span><strong>{progress}%</strong></div><div className="progress-track"><div style={{ width: `${progress}%` }} /></div></div>}
            {!running && result && <div className="success result-message"><CircleCheck size={24} /><div><strong>{tx(language, "complete")}</strong><span>{language === "vi" && tool.batchMode !== "per-file" ? result.message : tx(language, "createdFiles", { count: result.outputPaths.length })}</span></div></div>}
            {!running && error && <div className="error result-message"><CircleAlert size={22} /><span>{error}</span><button onClick={() => setError("")}><X size={14} /></button></div>}
            {!running && !result && !error && <div className="ready-state"><ShieldCheck size={30} /><strong>{tx(language, "ready")}</strong><span>{tx(language, "privacyCopy")}</span></div>}
          </div>
          <div className="result-actions">
            {result?.outputPaths.length ? <><Button variant="secondary" onClick={() => window.localPdf.revealFile(result.outputPaths[0])}>{tx(language, "openFolder")}</Button><Button variant="secondary" onClick={() => window.localPdf.openFile(result.outputPaths[0])}>{tx(language, "openResult")}</Button></> : null}
            <Button size="lg" disabled={!canRun || !outputDir || running} onClick={run}>{running ? tx(language, "processing") : `${tx(language, "run")} ${copy.title}`}</Button>
          </div>
        </aside>
      </div>
    </div>
  );
}

function FileStatus({ language, state, onRetry, disabled }: { language: Language; state: BatchFileState; onRetry: () => void; disabled: boolean }) {
  if (state.status === "running") return <span className="file-status status-running"><LoaderCircle className="spin" size={13} /> {tx(language, "running")}</span>;
  if (state.status === "done") return <span className="file-status status-done"><Check size={13} /> {tx(language, "done")}</span>;
  if (state.status === "failed") return <button className="file-status status-failed" disabled={disabled} title={state.error} onClick={onRetry}><RefreshCw size={12} /> {tx(language, "retry")}</button>;
  return <span className="file-status status-pending">{tx(language, "pending")}</span>;
}
