import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowUpRight,
  BookMarked,
  Bot,
  Check,
  CheckCircle2,
  Code2,
  Compass,
  Copy,
  Film,
  History,
  Layers,
  Loader2,
  Mic,
  MicOff,
  Play,
  SlidersHorizontal,
  Sparkles,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PipelineVisualizer } from "@/components/chain/PipelineVisualizer";
import { IndependentReviewCard } from "@/components/chain/IndependentReviewCard";
import RunDeliverables from "@/components/chain/RunDeliverables";
import SvaReceiptCard from "@/components/chain/SvaReceiptCard";
import { SAMPLE_CHAIN_RUN, TASK_MODES } from "@/lib/sampleChainData";
import { cn } from "@/lib/utils";

const MODE_ICONS = {
  software: Code2,
  media: Film,
  research: Compass,
};

const STAGE_ROLES = ["Architect", "Algorithm", "Critic", "Integrator"];

function parseOptionalJson(value) {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function parseRunRecord(run, ledgerEntries = []) {
  if (!run) return SAMPLE_CHAIN_RUN;
  let stages = SAMPLE_CHAIN_RUN.stages;
  let review_votes = SAMPLE_CHAIN_RUN.review_votes;
  try {
    if (run.stages_json) stages = JSON.parse(run.stages_json);
    if (run.review_votes_json) review_votes = JSON.parse(run.review_votes_json);
  } catch {
    // Keep defaults if malformed
  }
  return {
    ...run,
    stages,
    review_votes,
    ledger_entries: ledgerEntries,
    skills: parseOptionalJson(run.skills_json),
    media_kit: parseOptionalJson(run.media_kit_json),
    code_pack: parseOptionalJson(run.code_pack_json),
    protocol: parseOptionalJson(run.protocol_json),
  };
}

export default function LogicChainStudio() {
  const [taskMode, setTaskMode] = useState("software");
  const [prompt, setPrompt] = useState("");
  const [runs, setRuns] = useState([]);
  const [fleet, setFleet] = useState([]);
  const [activeRun, setActiveRun] = useState(SAMPLE_CHAIN_RUN);
  const [promotedArtifact, setPromotedArtifact] = useState(null);
  const [selectedStage, setSelectedStage] = useState("Architect");
  const [activePass, setActivePass] = useState(2);
  const [isRunning, setIsRunning] = useState(false);
  const [forgingTarget, setForgingTarget] = useState(null);
  const [launchPackMode, setLaunchPackMode] = useState("instant");
  const [launchingPack, setLaunchingPack] = useState(false);
  const [launchPackResult, setLaunchPackResult] = useState(null);
  const [promotingId, setPromotingId] = useState(null);
  const [copied, setCopied] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [jevThreshold, setJevThreshold] = useState(0.8);
  const [autoPromoteMemory, setAutoPromoteMemory] = useState(false);
  const [slotOverrides, setSlotOverrides] = useState({});
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);

  const selectedRunIdRef = useRef(null);

  function toggleVoiceDictation() {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      toast.error("Browser speech recognition is unavailable in this browser.");
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = Array.from(event.results || [])
        .map((r) => r[0]?.transcript || "")
        .join(" ")
        .trim();
      if (transcript) {
        setPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  }

  async function loadRunsAndActive(explicitRunId) {
    const [runsRes, fleetRes] = await Promise.all([
      api.listRuns({ limit: 15 }),
      api.listFleet(),
    ]);
    const list = runsRes.items || [];
    setRuns(list);
    setFleet((fleetRes.items || []).filter((a) => a.is_active));

    if (list.length > 0) {
      const desiredId = explicitRunId ?? selectedRunIdRef.current;
      const chosen = desiredId ? list.find((r) => r.id === desiredId) || list[0] : list[0];
      selectedRunIdRef.current = chosen.id;
      const ledgerRes = await api.listLedger({ chain_run_id: chosen.id, limit: 40 });
      if (selectedRunIdRef.current !== chosen.id) return;
      setActiveRun(parseRunRecord(chosen, ledgerRes.items || []));
    }
  }

  useEffect(() => {
    loadRunsAndActive().catch((err) => {
      toast.error(err?.message || "Could not connect to FRAYMUS local server");
    });
  }, []);

  async function handleSelectRun(run) {
    selectedRunIdRef.current = run.id;
    setPromotedArtifact(null);
    setActiveRun((prev) =>
      parseRunRecord(run, prev.id === run.id ? prev.ledger_entries || [] : [])
    );
    const ledgerRes = await api.listLedger({ chain_run_id: run.id, limit: 40 });
    if (selectedRunIdRef.current !== run.id) return;
    setActiveRun(parseRunRecord(run, ledgerRes.items || []));
  }

  async function handleCastJevVote({ verdict, rationale }) {
    try {
      const res = await api.castJevVote(activeRun.id, { verdict, rationale });
      setPromotedArtifact(res.promoted_artifact || null);
      setRuns((prev) => prev.map((r) => (r.id === res.run.id ? res.run : r)));
      setActiveRun((prev) =>
        parseRunRecord(res.run, prev.id === res.run.id ? prev.ledger_entries || [] : [])
      );
      toast.success(
        verdict === "approve"
          ? `JEV Approved (${Math.round((res.run.jev_score || 0) * 100)}%)${res.promoted_artifact ? " · Final artifact promoted" : ""}`
          : `JEV Disputed (${Math.round((res.run.jev_score || 0) * 100)}%)`
      );
    } catch (err) {
      toast.error(err?.message || "Could not record JEV vote");
    }
  }

  async function handleExecute() {
    if (prompt.trim().length < 5) {
      toast.error("Enter a task prompt (at least 5 characters) to run the Logic Chain.");
      return;
    }
    setIsRunning(true);
    try {
      const cleanedOverrides = Object.fromEntries(
        Object.entries(slotOverrides).filter(([, v]) => Boolean(v))
      );
      const res = await api.executeChain({
        prompt: prompt.trim(),
        task_mode: taskMode,
        jev_threshold: jevThreshold,
        auto_promote_memory: autoPromoteMemory,
        slot_overrides: Object.keys(cleanedOverrides).length ? cleanedOverrides : undefined,
      });
      setPrompt("");
      const triggeredNote =
        res.triggered_workflows?.length > 0
          ? ` · Triggered ${res.triggered_workflows.length} reactive workflow(s)`
          : "";
      toast.success(
        `Logic Chain ${res.run.jev_status} (${Math.round((res.run.jev_score || 0) * 100)}% JEV)${triggeredNote}`
      );
      await loadRunsAndActive(res.run.id);
    } catch (err) {
      toast.error(err?.message || "Failed to execute Logic Chain");
    } finally {
      setIsRunning(false);
    }
  }

  async function handlePromoteMemory(entryId) {
    if (String(entryId).startsWith("led-")) return;
    setPromotingId(entryId);
    try {
      await api.promoteLedger(entryId);
      toast.success("Promoted ledger entry to Chandra Memory Bridge");
      await loadRunsAndActive(activeRun.id);
    } catch (err) {
      toast.error(err?.message || "Could not promote entry");
    } finally {
      setPromotingId(null);
    }
  }

  async function handleForge(target) {
    if (String(activeRun.id).startsWith("sample-")) {
      toast.error("Run a Logic Chain first to forge from it.");
      return;
    }
    setForgingTarget(target);
    try {
      const res = await api.forgeFromRun(activeRun.id, target);
      toast.success(
        target === "agent"
          ? `Forged new agent "${res.created.name}" (${res.created.slot_code}) into Fleet`
          : `Forged new chain_run workflow "${res.created.name}"`
      );
    } catch (err) {
      toast.error(err?.message || "Forge synthesis failed");
    } finally {
      setForgingTarget(null);
    }
  }

  async function handleLaunchPack() {
    if (String(activeRun.id).startsWith("sample-")) {
      toast.error("Run a Logic Chain first to forge a Launch Pack.");
      return;
    }
    setLaunchingPack(true);
    try {
      const res = await api.generateLaunchPack(activeRun.id, { mode: launchPackMode });
      setLaunchPackResult(res);
      toast.success(`Launch Pack forged (${res.render_mode}) -> Client QR Handoff created!`);
    } catch (err) {
      toast.error(err?.message || "Launch Pack failed");
    } finally {
      setLaunchingPack(false);
    }
  }

  function handleCopyArtifact() {
    if (!activeRun.final_artifact) return;
    navigator.clipboard.writeText(activeRun.final_artifact);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const currentModeConfig = TASK_MODES.find((m) => m.id === taskMode) || TASK_MODES[0];
  const stages = activeRun.stages || SAMPLE_CHAIN_RUN.stages;
  const stageData = stages.find((s) => s.role === selectedStage) || stages[0];
  const ledgerEntries = activeRun.ledger_entries || [];
  const warningCount = ledgerEntries.filter((e) => e.never_drop).length;

  return (
    <div className="space-y-6">
      {/* Prompt Composer */}
      <Card className="border-border shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-xl font-bold tracking-tight">
                FRAYMUS Logic Chain
              </CardTitle>
              <CardDescription className="mt-1">
                Sequential 4-stage fleet pipeline with SQLite evidence ledger and isolated JEV consensus.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {TASK_MODES.map((mode) => {
                const Icon = MODE_ICONS[mode.id];
                const active = taskMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setTaskMode(mode.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors",
                      active
                        ? "bg-engine-bg text-engine-fg border-engine-border/40"
                        : "bg-card text-muted-foreground border-border hover:text-foreground hover:bg-muted/50"
                    )}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {mode.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={currentModeConfig.placeholder}
            className="min-h-[88px] resize-none bg-background text-sm"
            disabled={isRunning}
          />

          {showOptions && (
            <div className="rounded-lg border border-border bg-muted/35 p-3 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {STAGE_ROLES.map((role) => {
                  const roleSlots = fleet.filter((a) => a.role === role);
                  return (
                    <label key={role} className="space-y-1">
                      <span className="text-[10px] font-mono uppercase text-muted-foreground">
                        {role} Slot
                      </span>
                      <select
                        value={slotOverrides[role] || ""}
                        onChange={(e) =>
                          setSlotOverrides((prev) => ({ ...prev, [role]: e.target.value }))
                        }
                        className="w-full h-8 rounded-md border border-input bg-card px-2 text-xs"
                      >
                        <option value="">Auto ({taskMode} / core)</option>
                        {roleSlots.map((slot) => (
                          <option key={slot.id} value={slot.name}>
                            {slot.slot_code} · {slot.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-1 border-t border-border/60">
                <label className="inline-flex items-center gap-2">
                  <span className="text-muted-foreground">JEV Threshold:</span>
                  <input
                    type="number"
                    min="0.5"
                    max="0.99"
                    step="0.05"
                    value={jevThreshold}
                    onChange={(e) => setJevThreshold(Number(e.target.value) || 0.8)}
                    className="w-16 h-7 rounded border border-input bg-card px-2 font-mono text-xs"
                  />
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoPromoteMemory}
                    onChange={(e) => setAutoPromoteMemory(e.target.checked)}
                  />
                  <span className="text-muted-foreground">Auto-promote top claim to Memory Bridge</span>
                </label>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span>Deliverable: {currentModeConfig.deliverable}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant={listening ? "destructive" : "outline"}
                size="sm"
                className="gap-1.5"
                onClick={toggleVoiceDictation}
                disabled={isRunning}
                title="Dictate task by voice"
              >
                {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                {listening ? "Stop" : "Voice"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => setShowOptions((v) => !v)}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Slots &amp; Rules
              </Button>
              <Button size="sm" className="gap-1.5" onClick={handleExecute} disabled={isRunning}>
                {isRunning ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Running 4-Stage Chain...
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    Execute Logic Chain
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Runs Switcher */}
      {runs.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground shrink-0">
            <History className="w-3.5 h-3.5" />
            Recent runs:
          </span>
          {runs.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => handleSelectRun(r)}
              className={cn(
                "px-3 py-1 rounded-full text-xs border transition-colors shrink-0 max-w-[240px] truncate",
                activeRun.id === r.id
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-foreground border-border hover:bg-muted"
              )}
            >
              {r.title}
            </button>
          ))}
        </div>
      )}

      {/* Interactive Pipeline Architecture */}
      <PipelineVisualizer
        stages={stages}
        selectedStage={selectedStage}
        onSelectStage={setSelectedStage}
        currentPass={activeRun.current_pass || 2}
        ledgerCount={ledgerEntries.length}
        warningCount={warningCount}
        jevScore={activeRun.jev_score}
        jevStatus={activeRun.jev_status}
        isRunning={isRunning}
      />

      {/* Stage Inspector + Review + Stack */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-border">
          <CardHeader className="pb-3 flex flex-wrap flex-row items-center justify-between gap-2 space-y-0">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <CardTitle className="text-base">{stageData.role} Output</CardTitle>
                <Badge
                  variant="outline"
                  className="font-mono text-[11px] bg-stage-bg text-stage-fg border-stage-border/30"
                >
                  {stageData.slot_agent}
                </Badge>
                {activeRun.provider_mode && (
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {activeRun.provider_mode}
                  </Badge>
                )}
              </div>
              <CardDescription className="mt-0.5 text-xs">
                Run: {activeRun.title}
                {activeRun.duration_ms ? ` · ${activeRun.duration_ms}ms` : ""}
              </CardDescription>
            </div>
            <div className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5">
              {[1, 2].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setActivePass(p)}
                  className={cn(
                    "px-2.5 py-1 rounded-md text-xs font-medium transition-colors",
                    activePass === p
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {p === 1 ? "Pass 1 · Extract" : "Pass 2 · Refine"}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="rounded-xl bg-muted/40 border border-border p-4 text-sm leading-relaxed text-foreground whitespace-pre-wrap">
              {activePass === 1 ? stageData.pass1_extract : stageData.pass2_refine}
            </div>

            {activeRun.final_artifact && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Synthesized Deliverable / Fossil
                  </h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs gap-1"
                    onClick={handleCopyArtifact}
                  >
                    {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copied ? "Copied" : "Copy"}
                  </Button>
                </div>
                <pre className="rounded-xl bg-secondary/70 border border-border p-4 text-xs font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap text-foreground">
                  {activeRun.final_artifact}
                </pre>
              </div>
            )}

            {/* Accumulated Ledger Entries */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <BookMarked className="w-3.5 h-3.5 text-ledger-border" />
                  Accumulated Ledger Entries
                </h3>
                <Link
                  to="/ledger"
                  className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-0.5"
                >
                  Open full ledger
                  <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="space-y-2">
                {ledgerEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className={cn(
                      "rounded-lg border p-3 text-xs space-y-1.5",
                      entry.never_drop
                        ? "bg-review-bg/50 border-review-border/35"
                        : "bg-ledger-bg/40 border-ledger-border/25"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {entry.never_drop ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-review-border shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 text-ledger-border shrink-0" />
                        )}
                        <span className="font-mono font-medium text-foreground">
                          {entry.provenance}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-card border border-border text-muted-foreground">
                          dedup:{entry.dedup_key}
                        </span>
                        {entry.status !== "promoted" && !String(entry.id).startsWith("led-") && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-6 px-2 text-[10px]"
                            disabled={promotingId === entry.id}
                            onClick={() => handlePromoteMemory(entry.id)}
                          >
                            {promotingId === entry.id ? "..." : "Promote → Memory"}
                          </Button>
                        )}
                        {entry.status === "promoted" && (
                          <Badge
                            variant="outline"
                            className="text-[10px] bg-stack-bg text-stack-fg border-stack-border/30"
                          >
                            In Memory
                          </Badge>
                        )}
                      </div>
                    </div>
                    <p className="text-foreground/90 leading-relaxed">{entry.content}</p>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Independent Review + SVA Receipt + Forge */}
        <div className="space-y-6">
          <SvaReceiptCard run={activeRun} />
          <RunDeliverables run={activeRun} />
          <IndependentReviewCard
            runId={activeRun.id}
            jevScore={activeRun.jev_score}
            jevStatus={activeRun.jev_status}
            jevThreshold={activeRun.jev_threshold}
            votes={activeRun.review_votes || []}
            promotedArtifact={promotedArtifact}
            isSample={String(activeRun.id || "").startsWith("sample-")}
            onCastVote={handleCastJevVote}
          />

          <Card className="border-stack-border/30 bg-stack-bg/25">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2 text-stack-fg">
                <Layers className="w-4 h-4 text-stack-border" />
                Chandra Feedback Stack
              </CardTitle>
              <CardDescription className="text-xs">
                Synthesize verified chain outputs into new agents or workflows.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="bg-card gap-1 text-xs"
                  disabled={Boolean(forgingTarget)}
                  onClick={() => handleForge("agent")}
                >
                  {forgingTarget === "agent" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Bot className="w-3.5 h-3.5" />
                  )}
                  Forge Agent
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="bg-card gap-1 text-xs"
                  disabled={Boolean(forgingTarget)}
                  onClick={() => handleForge("workflow")}
                >
                  {forgingTarget === "workflow" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="w-3.5 h-3.5" />
                  )}
                  Forge Workflow
                </Button>
              </div>
              <div className="pt-2 border-t border-stack-border/25 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                  1-Click Launch Pack (Video + Stems + Client QR Handoff)
                </div>
                <select
                  value={launchPackMode}
                  onChange={(e) => setLaunchPackMode(e.target.value)}
                  disabled={launchingPack}
                  className="w-full h-8 rounded-md border border-input bg-card px-2 text-xs"
                >
                  <option value="instant">Instant Kit + 18-Rule Short + QR Handoff</option>
                  <option value="hyperframes-30fps">Render 30fps HyperFrames MP4 + QR Handoff</option>
                  <option value="gpu-short">Render RTX GPU Story Short MP4 + QR Handoff</option>
                </select>
                <Button
                  size="sm"
                  className="w-full gap-1.5 text-xs"
                  disabled={launchingPack}
                  onClick={handleLaunchPack}
                >
                  {launchingPack ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Film className="w-3.5 h-3.5" />
                  )}
                  {launchingPack ? "Producing Launch Pack..." : "Forge Full Launch Pack"}
                </Button>
                {launchPackResult && (
                  <div className="rounded-md border border-stack-border/35 bg-card p-2 space-y-1 text-[11px]">
                    <div className="font-medium text-foreground">
                      Launch Pack Ready ({launchPackResult.render_mode})
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {launchPackResult.video_url && (
                        <a
                          href={launchPackResult.video_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary hover:underline"
                        >
                          Open Video MP4 ↗
                        </a>
                      )}
                      {launchPackResult.hyperframes_url && (
                        <a
                          href={launchPackResult.hyperframes_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary hover:underline"
                        >
                          HyperFrames ↗
                        </a>
                      )}
                      <Link to="/engagements" className="text-primary hover:underline">
                        Client QR Handoff →
                      </Link>
                    </div>
                  </div>
                )}
              </div>
              <Button variant="ghost" size="sm" className="w-full text-stack-fg" asChild>
                <Link to="/stack">Explore Intelligence Stack →</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
