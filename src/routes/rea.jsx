import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  Binary,
  CheckCircle2,
  Code2,
  Copy,
  FileSearch,
  GitCompare,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Failed to read selected file"));
    reader.readAsDataURL(file);
  });
}

export default function ReaWorkbenchPage() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  // Target selection state
  const [sourceMode, setSourceMode] = useState("workspace"); // workspace | upload | host
  const [workspacePath, setWorkspacePath] = useState("");
  const [localPath, setLocalPath] = useState("");
  const [uploadedFile, setUploadedFile] = useState(null); // { name, size, base64 }

  // Active Evidence & comparison state
  const [activeEvidence, setActiveEvidence] = useState(null);
  const [compareLeftId, setCompareLeftId] = useState("");
  const [compareRightId, setCompareRightId] = useState("");
  const [showRawJson, setShowRawJson] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      setError("");
      const data = await api.getReaStatus();
      setStatus(data);
      const files = data.workspace_files || [];
      setWorkspacePath((prev) => prev || files[0]?.path || "");
      const history = data.evidence_history || [];
      setActiveEvidence((prev) => prev || history[0] || null);
      if (history.length >= 2) {
        setCompareLeftId((prev) => prev || history[1].evidence_id);
        setCompareRightId((prev) => prev || history[0].evidence_id);
      }
    } catch (err) {
      setError(err?.message || "Failed to load REA status");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const buildPayload = () => {
    if (sourceMode === "upload") {
      if (!uploadedFile?.base64) throw new Error("Choose a local file to analyze first.");
      return { base64_content: uploadedFile.base64, filename: uploadedFile.name };
    }
    if (sourceMode === "host") {
      if (!localPath.trim()) throw new Error("Enter a host file or directory path.");
      return { local_path: localPath.trim() };
    }
    if (!workspacePath.trim()) throw new Error("Select or enter a /workspace path.");
    return { workspace_path: workspacePath.trim() };
  };

  const runOperation = async (op) => {
    try {
      setRunning(true);
      setError("");
      setBanner("");
      const payload = buildPayload();
      let res;
      if (op === "inspect") res = await api.reaInspectArtifact(payload);
      else if (op === "entropy") res = await api.reaByteEntropy(payload);
      else if (op === "js") res = await api.reaAnalyzeJs(payload);
      else if (op === "exposure") res = await api.reaAuditExposure(payload);
      if (res?.evidence) {
        setActiveEvidence(res.evidence);
        setBanner(`Recorded ${res.evidence.operation} · ${res.evidence.evidence_id}`);
        await loadStatus();
      }
    } catch (err) {
      setError(err?.message || "REA analysis failed");
    } finally {
      setRunning(false);
    }
  };

  const runCompare = async () => {
    if (!compareLeftId || !compareRightId) {
      setError("Select two retained Evidence records to compare.");
      return;
    }
    try {
      setRunning(true);
      setError("");
      const res = await api.reaCompareArtifacts({
        left_evidence_id: compareLeftId,
        right_evidence_id: compareRightId,
      });
      if (res?.evidence) {
        setActiveEvidence(res.evidence);
        setBanner(`Compared artifacts · ${res.evidence.evidence_id}`);
        await loadStatus();
      }
    } catch (err) {
      setError(err?.message || "Comparison failed");
    } finally {
      setRunning(false);
    }
  };

  const handleFilePick = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) {
      setError("Upload exceeds 10 MiB browser analysis cap.");
      return;
    }
    try {
      setError("");
      const base64 = await readFileAsBase64(f);
      setUploadedFile({ name: f.name, size: f.size, base64 });
      setSourceMode("upload");
    } catch (err) {
      setError(err?.message || "Could not read file");
    }
  };

  const copyEvidenceJson = async () => {
    if (!activeEvidence) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(activeEvidence, null, 2));
      setBanner(`Copied ${activeEvidence.evidence_id} JSON to clipboard.`);
    } catch {
      setBanner("Copy failed (clipboard unavailable).");
    }
  };

  const workspaceFiles = status?.workspace_files || [];
  const history = status?.evidence_history || [];
  const providers = status?.capabilities?.external_providers || {};
  const reaAgent = status?.agent;
  const entropyWindows = activeEvidence?.normalized_result?.windows || [];
  const findings = activeEvidence?.normalized_result?.findings || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Binary className="h-5 w-5 text-primary" />
            <h1 className="text-xl font-bold tracking-tight">REA · Reverse Engineer Anything</h1>
            <Badge variant="outline" className="font-mono text-[10px]">
              {status?.capabilities?.version || "7.0.0-fraymus"}
            </Badge>
            {reaAgent && (
              <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 font-mono text-[10px]">
                {reaAgent.slot_code} · {reaAgent.name}
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Read-only static binary, Electron/ASAR, JavaScript, archive, byte-entropy & release-exposure workbench
            abstracted from <span className="font-mono">morluto/rea</span>. Targets are never executed.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/team">
            <Button size="sm" variant="outline" className="gap-1.5 text-xs">
              <MessageSquare className="h-3.5 w-3.5" />
              Chat with REA-01 in Team OS
            </Button>
          </Link>
          <Button size="sm" variant="ghost" onClick={loadStatus} disabled={loading} className="gap-1.5 text-xs">
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}
      {banner && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
          {banner}
        </div>
      )}

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Control Column */}
        <div className="lg:col-span-5 space-y-4">
          {/* Target Selector */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold flex items-center gap-1.5">
                <FileSearch className="h-4 w-4 text-primary" />
                Target Artifact
              </h2>
              <div className="flex gap-1">
                {[
                  { id: "workspace", label: "/workspace" },
                  { id: "upload", label: "Upload File" },
                  ...(status?.host_paths_enabled ? [{ id: "host", label: "Host Path" }] : []),
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSourceMode(m.id)}
                    className={cn(
                      "px-2 py-1 rounded text-[11px] font-medium border transition-colors",
                      sourceMode === m.id
                        ? "bg-primary/15 border-primary/40 text-primary"
                        : "border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {sourceMode === "workspace" && (
              <div className="space-y-2">
                <select
                  value={workspacePath}
                  onChange={(e) => setWorkspacePath(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-2.5 py-2 text-xs font-mono"
                >
                  <option value="">-- Select /workspace artifact --</option>
                  {workspaceFiles.map((f) => (
                    <option key={f.path} value={f.path}>
                      /workspace/{f.path} ({f.size} B)
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={workspacePath}
                  onChange={(e) => setWorkspacePath(e.target.value)}
                  placeholder="Or type relative path (e.g. engineering/system-blueprint.md)"
                  className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
            )}

            {sourceMode === "upload" && (
              <label className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-background/50 p-4 cursor-pointer hover:border-primary/50 transition-colors">
                <Upload className="h-5 w-5 text-muted-foreground mb-1.5" />
                <span className="text-xs font-medium">
                  {uploadedFile
                    ? `${uploadedFile.name} (${uploadedFile.size.toLocaleString()} bytes)`
                    : "Drop or choose binary (.exe, .dll, .elf, .wasm, .asar, .zip, .js, .db)"}
                </span>
                <span className="text-[10px] text-muted-foreground mt-0.5">
                  Analyzed read-only in memory · max 10 MiB · never executed
                </span>
                <input type="file" onChange={handleFilePick} className="hidden" />
              </label>
            )}

            {sourceMode === "host" && (
              <input
                type="text"
                value={localPath}
                onChange={(e) => setLocalPath(e.target.value)}
                placeholder="Absolute local path (requires FRAYMUS_ALLOW_HOST_REA_PATHS=1)"
                className="w-full rounded-md border border-border bg-background px-2.5 py-2 text-xs font-mono"
              />
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button size="sm" onClick={() => runOperation("inspect")} disabled={running} className="gap-1.5 text-xs">
                <Binary className="h-3.5 w-3.5" />
                Inspect Artifact
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => runOperation("entropy")}
                disabled={running}
                className="gap-1.5 text-xs"
              >
                <Activity className="h-3.5 w-3.5" />
                Byte Entropy
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => runOperation("js")}
                disabled={running}
                className="gap-1.5 text-xs"
              >
                <Code2 className="h-3.5 w-3.5" />
                Analyze JS / ASAR
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => runOperation("exposure")}
                disabled={running}
                className="gap-1.5 text-xs"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Exposure Audit
              </Button>
            </div>
          </div>

          {/* Evidence Comparison */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
            <h2 className="text-sm font-semibold flex items-center gap-1.5">
              <GitCompare className="h-4 w-4 text-primary" />
              Compare Retained Evidence
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={compareLeftId}
                onChange={(e) => setCompareLeftId(e.target.value)}
                className="rounded-md border border-border bg-background px-2 py-1.5 text-[11px] font-mono"
              >
                <option value="">Left Evidence...</option>
                {history.map((h) => (
                  <option key={h.evidence_id} value={h.evidence_id}>
                    {h.evidence_id} · {h.subject?.label?.slice(-22)}
                  </option>
                ))}
              </select>
              <select
                value={compareRightId}
                onChange={(e) => setCompareRightId(e.target.value)}
                className="rounded-md border border-border bg-background px-2 py-1.5 text-[11px] font-mono"
              >
                <option value="">Right Evidence...</option>
                {history.map((h) => (
                  <option key={h.evidence_id} value={h.evidence_id}>
                    {h.evidence_id} · {h.subject?.label?.slice(-22)}
                  </option>
                ))}
              </select>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={runCompare}
              disabled={running || !compareLeftId || !compareRightId}
              className="w-full text-xs gap-1.5"
            >
              <GitCompare className="h-3.5 w-3.5" />
              Diff SHA-256, Imports & IPC Channels
            </Button>
          </div>

          {/* External Deep-Analysis Providers */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Deep Provider Readiness
              </h2>
              <Badge variant="secondary" className="text-[10px] font-mono">
                Built-in Engine Ready
              </Badge>
            </div>
            <div className="space-y-1.5">
              {Object.entries(providers).map(([k, p]) => (
                <div
                  key={k}
                  className="flex items-center justify-between rounded-md border border-border/60 bg-background/40 px-2.5 py-1.5 text-[11px]"
                >
                  <div className="min-w-0">
                    <div className="font-medium truncate">{p.label}</div>
                    <div className="text-[10px] text-muted-foreground font-mono truncate">
                      {p.available ? p.detail : p.install_hint}
                    </div>
                  </div>
                  <Badge
                    variant={p.available ? "default" : "outline"}
                    className={cn(
                      "text-[10px] shrink-0 ml-2",
                      p.available ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : "text-muted-foreground"
                    )}
                  >
                    {p.available ? "Detected" : "Optional"}
                  </Badge>
                </div>
              ))}
            </div>
          </div>

          {/* Retained Evidence Ledger */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-2">
            <h2 className="text-sm font-semibold">Retained Evidence Ledger ({history.length})</h2>
            {history.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Run an inspection to record canonical REA Evidence with SHA-256 identity.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {history.map((item) => (
                  <button
                    key={item.evidence_id}
                    type="button"
                    onClick={() => setActiveEvidence(item)}
                    className={cn(
                      "w-full text-left rounded-md border px-2.5 py-2 text-xs transition-colors",
                      activeEvidence?.evidence_id === item.evidence_id
                        ? "border-primary/50 bg-primary/10"
                        : "border-border/60 hover:bg-muted/40"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-primary">{item.evidence_id}</span>
                      <Badge variant="outline" className="text-[10px] font-mono">
                        {item.operation}
                      </Badge>
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate mt-0.5">{item.subject?.label}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Evidence Report Column */}
        <div className="lg:col-span-7 space-y-4">
          {!activeEvidence ? (
            <div className="rounded-xl border border-dashed border-border bg-card/50 p-10 text-center space-y-2">
              <Binary className="h-8 w-8 mx-auto text-muted-foreground" />
              <p className="text-sm font-medium">No Evidence Selected Yet</p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Pick a file from <span className="font-mono">/workspace</span> or upload any local binary, archive,
                Electron ASAR, or JavaScript bundle to inspect headers, hardening flags, byte entropy, IPC channels,
                and release exposure.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card p-5 space-y-4">
              {/* Evidence Identity Header */}
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className="font-mono text-xs">{activeEvidence.evidence_id}</Badge>
                    <Badge variant="secondary" className="font-mono text-[11px]">
                      {activeEvidence.operation}
                    </Badge>
                    <Badge variant="outline" className="font-mono text-[11px]">
                      format: {activeEvidence.subject?.format || "unknown"}
                    </Badge>
                    <Badge variant="outline" className="font-mono text-[11px]">
                      coverage: {activeEvidence.coverage?.status || "unknown"}
                    </Badge>
                  </div>
                  <div className="text-xs font-mono text-foreground break-all">{activeEvidence.subject?.label}</div>
                  <div className="text-[11px] font-mono text-muted-foreground break-all">
                    SHA-256: {activeEvidence.subject?.sha256}
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="outline" onClick={copyEvidenceJson} className="text-xs gap-1">
                    <Copy className="h-3.5 w-3.5" />
                    Copy JSON
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowRawJson((v) => !v)}
                    className="text-xs font-mono"
                  >
                    {showRawJson ? "Structured" : "Raw JSON"}
                  </Button>
                </div>
              </div>

              {showRawJson ? (
                <pre className="rounded-lg bg-background border border-border p-3 text-[11px] font-mono overflow-x-auto max-h-[640px]">
                  {JSON.stringify(activeEvidence, null, 2)}
                </pre>
              ) : (
                <div className="space-y-4">
                  {/* Provenance Quadrants */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <ProvenanceCard
                      title="Observations"
                      tone="emerald"
                      items={activeEvidence.observations || []}
                    />
                    <ProvenanceCard
                      title="Derivations"
                      tone="sky"
                      items={activeEvidence.derivations || []}
                    />
                    <ProvenanceCard
                      title="Inferences"
                      tone="amber"
                      items={activeEvidence.inferences || []}
                    />
                    <ProvenanceCard
                      title="Unknowns & Limitations"
                      tone="slate"
                      items={[...(activeEvidence.unknowns || []), ...(activeEvidence.limitations || [])]}
                    />
                  </div>

                  {/* Entropy Bar Visualizer */}
                  {entropyWindows.length > 0 && (
                    <div className="rounded-lg border border-border bg-background/50 p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">
                          Windowed Byte Entropy ({activeEvidence.normalized_result.overall_entropy} bits/byte overall)
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {entropyWindows.length} blocks · {activeEvidence.normalized_result.block_size} B/block
                        </span>
                      </div>
                      <div className="flex items-end gap-0.5 h-24 pt-2">
                        {entropyWindows.slice(0, 64).map((w) => {
                          const pct = Math.max(4, Math.min(100, (w.entropy / 8) * 100));
                          const color =
                            w.entropy >= 7.2
                              ? "bg-rose-500"
                              : w.entropy >= 5.5
                              ? "bg-amber-400"
                              : "bg-emerald-500";
                          return (
                            <div
                              key={w.offset}
                              title={`${w.offset_hex}: ${w.entropy} bits/byte`}
                              style={{ height: `${pct}%` }}
                              className={cn("flex-1 rounded-t-sm min-w-[3px]", color)}
                            />
                          );
                        })}
                      </div>
                      <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                        <span>0.0 (uniform/padding)</span>
                        <span>7.2+ (compressed/encrypted candidate)</span>
                      </div>
                    </div>
                  )}

                  {/* Release Exposure Findings */}
                  {findings.length > 0 && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 space-y-2">
                      <div className="text-xs font-semibold text-amber-400">
                        Release Exposure Findings ({findings.length} · Secret Values Redacted)
                      </div>
                      <div className="space-y-1.5 max-h-52 overflow-y-auto">
                        {findings.map((f, idx) => (
                          <div key={`${f.check_id}-${idx}`} className="rounded border border-border/60 bg-background/60 p-2 text-[11px]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono font-semibold">{f.check_id}</span>
                              <Badge variant="outline" className="text-[10px] uppercase">
                                {f.severity}
                              </Badge>
                            </div>
                            <div className="font-mono text-[10px] text-muted-foreground">
                              {f.file}:{f.line}
                            </div>
                            <div className="text-muted-foreground mt-0.5">{f.remediation}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Normalized Result Preview */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold">Normalized Structural Result</div>
                    <pre className="rounded-lg bg-background border border-border p-3 text-[11px] font-mono overflow-x-auto max-h-80">
                      {JSON.stringify(activeEvidence.normalized_result, null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ProvenanceCard({ title, tone, items }) {
  const styles = {
    emerald: "border-emerald-500/30 bg-emerald-500/5 text-emerald-400",
    sky: "border-sky-500/30 bg-sky-500/5 text-sky-400",
    amber: "border-amber-500/30 bg-amber-500/5 text-amber-400",
    slate: "border-border bg-muted/20 text-muted-foreground",
  };
  return (
    <div className={cn("rounded-lg border p-3 space-y-1.5", styles[tone] || styles.slate)}>
      <div className="text-[11px] font-semibold uppercase tracking-wide flex items-center gap-1.5">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {title}
      </div>
      {items.length === 0 ? (
        <div className="text-[11px] text-muted-foreground italic">None recorded.</div>
      ) : (
        <ul className="space-y-1 text-[11px] text-foreground/90 list-disc pl-4">
          {items.map((line, i) => (
            <li key={i} className="break-words">
              {line}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
