import { ArrowRight, CheckCircle2, Clock, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const STAGE_ROLES = ["Architect", "Algorithm", "Critic", "Integrator"];

export function PipelineVisualizer({
  stages = [],
  selectedStage,
  onSelectStage,
  currentPass = 2,
  ledgerCount = 0,
  warningCount = 0,
  jevScore = 0,
  jevStatus = "pending",
  isRunning = false,
}) {
  const stageMap = Object.fromEntries(stages.map((s) => [s.role, s]));

  return (
    <div className="rounded-2xl border border-engine-border/35 bg-engine-bg/60 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-engine-fg">Chain Engine</h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-card/80 text-engine-fg border border-engine-border/25">
              server/chain/
            </span>
          </div>
          <p className="text-xs text-engine-fg/75 mt-0.5">
            Sequential agent pipeline · Pass 1 extract → Pass 2 refine
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-card border border-engine-border/30 text-engine-fg">
            {isRunning ? `Running Pass ${currentPass}...` : `Pass 1 & Pass 2 Complete`}
          </span>
        </div>
      </div>

      {/* Sequential 4-stage pipeline */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {STAGE_ROLES.map((role, idx) => {
          const stage = stageMap[role];
          const isSelected = selectedStage === role;
          const status = stage?.status || (isRunning ? "running" : "idle");

          return (
            <div key={role} className="relative flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectStage(role)}
                className={cn(
                  "w-full text-left rounded-xl p-3.5 border transition-all bg-stage-bg/85 hover:bg-stage-bg",
                  isSelected
                    ? "border-stage-border ring-2 ring-stage-border/25 shadow-sm"
                    : "border-stage-border/35"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-stage-fg/70">0{idx + 1}</span>
                  {status === "completed" ? (
                    <CheckCircle2 className="w-4 h-4 text-stage-border shrink-0" />
                  ) : status === "running" ? (
                    <Loader2 className="w-4 h-4 text-stage-border animate-spin shrink-0" />
                  ) : (
                    <Clock className="w-4 h-4 text-stage-fg/40 shrink-0" />
                  )}
                </div>
                <div className="mt-1.5 text-sm font-semibold text-stage-fg">{role}</div>
                <div className="mt-0.5 text-[11px] font-mono text-stage-fg/75 truncate">
                  {stage?.slot_agent || "Unassigned slot"}
                </div>
                {stage?.latency_ms ? (
                  <div className="mt-2 text-[10px] font-mono text-stage-fg/70">
                    {stage.latency_ms}ms · 2 passes
                  </div>
                ) : null}
              </button>
              {idx < STAGE_ROLES.length - 1 && (
                <ArrowRight className="hidden lg:block w-4 h-4 text-engine-fg/40 shrink-0 -mr-1" />
              )}
            </div>
          );
        })}
      </div>

      {/* Accumulated Ledger + Independent Review bar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
        <div className="rounded-xl border border-ledger-border/40 bg-ledger-bg/85 px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-ledger-fg flex items-center gap-1.5">
              Accumulated Ledger
              {warningCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-review-bg text-review-fg border border-review-border/30">
                  <ShieldAlert className="w-3 h-3" />
                  {warningCount} never-drop
                </span>
              )}
            </div>
            <div className="text-[11px] text-ledger-fg/80 truncate mt-0.5">
              Provenance, dedup, never-drop warnings
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-lg font-bold font-mono text-ledger-fg leading-none">
              {ledgerCount}
            </div>
            <div className="text-[10px] text-ledger-fg/75">entries</div>
          </div>
        </div>

        <div className="rounded-xl border border-review-border/40 bg-review-bg/85 px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-review-fg flex items-center gap-1.5">
              Independent Review
              <ShieldCheck className="w-3.5 h-3.5 text-review-border" />
            </div>
            <div className="text-[11px] text-review-fg/80 truncate mt-0.5">
              Multi-agent voting · JEV agreement rules
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-lg font-bold font-mono text-review-fg leading-none">
              {jevScore ? `${Math.round(jevScore * 100)}%` : "—"}
            </div>
            <div className="text-[10px] uppercase font-mono text-review-fg/80">
              {jevStatus}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PipelineVisualizer;