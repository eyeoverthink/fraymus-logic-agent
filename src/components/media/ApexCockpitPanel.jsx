import { useEffect, useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Gauge,
  HardDrive,
  LifeBuoy,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const GEAR_SHIFT_BAYS = [
  { gear: "G1", label: "Creator Vault", sub: "@eyeoverthink4709", tab: "creator-vault" },
  { gear: "G2", label: "Multi-Track NLE", sub: "1080p -14 LUFS", tab: "nle-stitcher" },
  { gear: "G3", label: "Viral 9:16 Shorts", sub: "Hook AI + Chapters", tab: "viral-clips" },
  { gear: "G4", label: "Merch & 3D .STL", sub: "SVG · HTV · Warhol", tab: "creative-forge" },
  { gear: "G5", label: "Global Dubbing", sub: "7 Langs + WebVTT", tab: "global-dubbing" },
  { gear: "G6", label: "SVA v2.1 & Merkle", sub: "14-Attack · RAG", tab: "intelligence-loop" },
];

export default function ApexCockpitPanel({ onNavigateTab }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");

  async function refresh() {
    try {
      const res = await api.getApexCockpitSummary();
      setData(res);
    } catch (err) {
      toast.error(err.message || "Failed to load Apex Cockpit v8.0");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // Handle pending quick-ignition action dispatched from Ctrl+K Command Wheel
    const pendingAction = window.sessionStorage.getItem("fraymus_pending_action");
    if (pendingAction) {
      window.sessionStorage.removeItem("fraymus_pending_action");
      if (pendingAction === "run-emissions") handleRunEmissions();
      if (pendingAction === "snapshot-backup") handleRoadside("snapshot-backup");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleRunEmissions() {
    setBusy("emissions");
    try {
      const res = await api.runApexEmissionsCheck();
      toast.success(
        `Emissions Check ${res.certificate.status === "STREET_LEGAL_PASS" ? "PASSED" : "COMPLETE"} (${res.certificate.passed_count}/${res.certificate.total_checks} · Ed25519 Signed)`
      );
      await refresh();
    } catch (err) {
      toast.error(err.message || "Emissions check failed");
    } finally {
      setBusy("");
    }
  }

  async function handleRoadside(action) {
    setBusy(`road_${action}`);
    try {
      const res = await api.runApexRoadside({ action });
      toast.success(res.result.summary);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Roadside action failed");
    } finally {
      setBusy("");
    }
  }

  function runSuggestion(sug) {
    if (sug.action_type === "external_url") {
      window.open(sug.target, "_blank", "noopener");
    } else if (sug.action_type === "navigate_tab" && onNavigateTab) {
      onNavigateTab(sug.target);
    } else if (sug.action_type === "run_emissions") {
      handleRunEmissions();
    } else if (sug.action_type === "run_roadside") {
      handleRoadside(sug.target);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground p-6">
        <Loader2 className="w-4 h-4 animate-spin" /> Igniting FRAYMUS v8.0.0 Grand Touring Apex Cockpit...
      </div>
    );
  }

  const passport = data?.passport || {};
  const gpu = data?.telemetry?.gpu || {};
  const counts = data?.counts || {};
  const readiness = data?.readiness || { readiness_pct: 88, passed: 7, total: 8 };
  const emissions = data?.latest_emissions || null;
  const insurance = data?.insurance || {};
  const latestRoad = data?.roadside_logs?.[0] || null;

  return (
    <div className="space-y-3">
      {/* Aero Hero Instrument Cluster */}
      <Card className="apex-hero-surface border-primary/35 shadow-sm overflow-hidden">
        <CardHeader className="py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="text-[10px] font-mono bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/40 whitespace-nowrap">
                  GRAND TOURING · v8.0.0
                </Badge>
                <Badge variant="outline" className="text-[10px] font-mono bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 whitespace-nowrap">
                  {emissions?.status === "STREET_LEGAL_PASS" ? "EMISSIONS: STREET LEGAL ✓" : `ENGINE: ${readiness.readiness_pct}% READY`}
                </Badge>
                <Badge variant="outline" className="text-[10px] font-mono whitespace-nowrap">
                  {insurance.coverage_tier === "FULL_COVERAGE" ? "INSURANCE: FULL COVERAGE ✓" : "INSURANCE: ARMED"}
                </Badge>
              </div>
              <CardTitle className="text-lg sm:text-xl font-bold tracking-tight flex items-center gap-2 pt-0.5">
                <Gauge className="w-5 h-5 text-primary shrink-0" />
                Apex Sovereign Cockpit — {passport.brand || "Eyeoverthink®"} ({passport.owner_name || "Vaughn Scott"})
              </CardTitle>
              <CardDescription className="text-xs">
                Unified command deck for all <strong>{counts.studios || 41} sovereign studios</strong> — live RTX telemetry, Auto-Drive suggestions, 6-gear cross-studio shifting, 6-point Emissions Gate, Owner Registration Passport, Backup Insurance &amp; Roadside Assistance.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <Button
                onClick={handleRunEmissions}
                disabled={Boolean(busy)}
                size="sm"
                className="h-8 px-3 text-xs whitespace-nowrap bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {busy === "emissions" ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5 mr-1" />}
                Run 6-Point Emissions Check
              </Button>
              <Button
                onClick={() => handleRoadside("snapshot-backup")}
                disabled={Boolean(busy)}
                size="sm"
                variant="outline"
                className="h-8 px-3 text-xs whitespace-nowrap border-amber-500/40 hover:bg-amber-500/10"
              >
                {busy === "road_snapshot-backup" ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <HardDrive className="w-3.5 h-3.5 mr-1 text-amber-500" />}
                Mint Insurance Backup
              </Button>
              <Button
                onClick={() => handleRoadside("diagnose")}
                disabled={Boolean(busy)}
                size="sm"
                variant="outline"
                className="h-8 px-3 text-xs whitespace-nowrap"
              >
                {busy === "road_diagnose" ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Wrench className="w-3.5 h-3.5 mr-1 text-sky-500" />}
                Roadside Doctor
              </Button>
            </div>
          </div>

          {/* 4-Gauge Live Telemetry Ribbon */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-3">
            <div className="rounded-xl border border-border/80 bg-background/60 p-2.5">
              <div className="text-[10px] font-mono uppercase text-muted-foreground flex items-center justify-between">
                <span>Powertrain · RTX GPU</span>
                <Cpu className="w-3.5 h-3.5 text-emerald-500" />
              </div>
              <div className="text-xs font-bold mt-1 truncate">
                {gpu.detected || gpu.available ? gpu.name?.replace(/^NVIDIA GeForce\s+/i, "") : "Local Deterministic Core"}
              </div>
              <div className="text-[10px] font-mono text-muted-foreground mt-0.5">
                {gpu.detected || gpu.available
                  ? `${gpu.temperature_c ?? "--"}°C · ${gpu.vram_used_mb ?? 0}/${gpu.vram_total_mb ?? 0} MB VRAM`
                  : `${readiness.passed}/${readiness.total} Subsystems Live`}
              </div>
            </div>

            <div className="rounded-xl border border-border/80 bg-background/60 p-2.5">
              <div className="text-[10px] font-mono uppercase text-muted-foreground flex items-center justify-between">
                <span>Real Creator Fuel</span>
                <Sparkles className="w-3.5 h-3.5 text-rose-500" />
              </div>
              <div className="text-xs font-bold mt-1">
                {counts.creator_imports || 0} Videos · {counts.creator_premieres || 0} Live Premiere
              </div>
              <div className="text-[10px] font-mono text-muted-foreground mt-0.5">
                {counts.vault_files || 0} Local Vault Assets · {counts.creator_benchmarks || 0} Benchmarks
              </div>
            </div>

            <div className="rounded-xl border border-border/80 bg-background/60 p-2.5">
              <div className="text-[10px] font-mono uppercase text-muted-foreground flex items-center justify-between">
                <span>Emissions &amp; Security</span>
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
              </div>
              <div className="text-xs font-bold mt-1">
                {emissions ? `${emissions.passed_count}/${emissions.total_checks} Passed (${emissions.score_pct}%)` : "Ready to Certify"}
              </div>
              <div className="text-[10px] font-mono text-muted-foreground mt-0.5">
                SVA v2.1 · 14-Attack · RFC 6962 Merkle
              </div>
            </div>

            <div className="rounded-xl border border-border/80 bg-background/60 p-2.5">
              <div className="text-[10px] font-mono uppercase text-muted-foreground flex items-center justify-between">
                <span>Backup Insurance</span>
                <Award className="w-3.5 h-3.5 text-amber-500" />
              </div>
              <div className="text-xs font-bold mt-1">
                {insurance.snapshot_count || 0} Signed Snapshot{(insurance.snapshot_count || 0) === 1 ? "" : "s"}
              </div>
              <div className="text-[10px] font-mono text-muted-foreground mt-0.5">
                {insurance.latest_snapshot
                  ? `Latest: ${insurance.latest_snapshot.size_kb} KB · Secrets Redacted`
                  : "Ed25519 Cold-Backup Ready"}
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* 6-Gear Cross-Studio Transmission Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {GEAR_SHIFT_BAYS.map((g) => (
          <button
            key={g.tab}
            type="button"
            onClick={() => onNavigateTab && onNavigateTab(g.tab)}
            className="rounded-xl border border-border bg-card hover:border-primary/50 hover:bg-primary/5 p-2.5 text-left transition-all group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-primary">{g.gear}</span>
              <ArrowRight className="w-3 h-3 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
            </div>
            <div className="text-xs font-semibold text-foreground mt-1 truncate">{g.label}</div>
            <div className="text-[10px] font-mono text-muted-foreground truncate">{g.sub}</div>
          </button>
        ))}
      </div>

      {/* Main 2-Column Supercar Instrumentation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left: Auto-Drive Suggestions + 6-Point Emissions Certificate */}
        <div className="lg:col-span-7 space-y-3">
          <Card className="border-primary/25">
            <CardHeader className="py-2.5 pb-1.5">
              <CardTitle className="text-sm flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-primary shrink-0" />
                  Auto-Drive Co-Pilot · Next Recommended Moves
                </span>
                <Badge variant="outline" className="text-[10px] font-mono whitespace-nowrap shrink-0">
                  Live State-Driven
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3 space-y-1.5">
              {(data?.autopilot_suggestions || []).map((sug) => (
                <div
                  key={sug.id}
                  className="rounded-lg border border-border/80 bg-muted/25 p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className="text-[9px] font-mono whitespace-nowrap shrink-0 border-primary/35 text-primary">
                        {sug.badge}
                      </Badge>
                      <span className="text-xs font-semibold truncate">{sug.title}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-snug">{sug.reason}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2.5 text-[11px] whitespace-nowrap shrink-0 hover:border-primary/50"
                    onClick={() => runSuggestion(sug)}
                    disabled={Boolean(busy)}
                  >
                    {sug.cta} <ArrowRight className="w-3 h-3 ml-1" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* 6-Point Emissions & Roadworthiness Gate */}
          <Card className="border-emerald-500/35">
            <CardHeader className="py-2.5 pb-1.5">
              <CardTitle className="text-sm flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  6-Point Emissions &amp; Roadworthiness Certificate
                </span>
                <Badge variant="outline" className="text-[10px] font-mono whitespace-nowrap shrink-0">
                  {emissions ? `${emissions.passed_count}/${emissions.total_checks} PASS · ${emissions.elapsed_ms}ms` : "Not Run Yet"}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3 space-y-1.5">
              {emissions ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {(emissions.checks || []).map((c) => (
                      <div key={c.id} className="rounded-lg border border-border/70 bg-background/70 p-2 text-xs">
                        <div className="flex items-center justify-between gap-1.5 font-semibold text-[11px]">
                          <span className="truncate flex items-center gap-1">
                            <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${c.passed ? "text-emerald-500" : "text-amber-500"}`} />
                            <span className="truncate">{c.name}</span>
                          </span>
                          <Badge variant="outline" className="text-[9px] font-mono shrink-0">
                            {c.passed ? "PASS" : "CHECK"}
                          </Badge>
                        </div>
                        <div className="text-[10px] font-mono text-muted-foreground truncate mt-0.5">{c.metric}</div>
                      </div>
                    ))}
                  </div>
                  <div className="text-[10px] font-mono text-muted-foreground truncate pt-0.5">
                    Cert ID: {emissions.id} · Agency: {emissions.agency_fx_id} · Ed25519: {String(emissions.signature_hex || "").slice(0, 32)}...
                  </div>
                </>
              ) : (
                <div className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground flex items-center justify-between gap-2">
                  <span>Run the 6-Point Emissions Check to mint your signed Ed25519 Roadworthiness Certificate.</span>
                  <Button size="sm" className="h-7 text-xs whitespace-nowrap shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white" onClick={handleRunEmissions}>
                    Certify Now
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Owner Registration Passport + Full-Coverage Insurance & Roadside Assistance */}
        <div className="lg:col-span-5 space-y-3">
          <Card className="border-amber-500/35 bg-amber-500/5">
            <CardHeader className="py-2.5 pb-1.5">
              <CardTitle className="text-sm flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-300">
                  <Award className="w-4 h-4 shrink-0" />
                  Owner Registration &amp; Brand Passport
                </span>
                <Badge variant="outline" className="text-[9px] font-mono whitespace-nowrap shrink-0 border-amber-500/40 text-amber-600 dark:text-amber-300">
                  TITLE VERIFIED
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3 space-y-1.5 text-xs">
              <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
                <div className="rounded border border-border/70 bg-background/80 p-2">
                  <div className="text-[9px] uppercase text-muted-foreground">Owner / Brand</div>
                  <div className="font-semibold truncate">{passport.owner_name} · {passport.brand}</div>
                </div>
                <div className="rounded border border-border/70 bg-background/80 p-2">
                  <div className="text-[9px] uppercase text-muted-foreground">Agency fx_id</div>
                  <div className="font-semibold truncate">{passport.agency_fx_id}</div>
                </div>
              </div>
              <div className="rounded border border-border/70 bg-background/80 p-2 font-mono text-[10px] space-y-0.5">
                <div className="truncate">Ed25519 Key: <strong>{passport.ed25519_fingerprint}</strong></div>
                <div className="truncate text-muted-foreground">{passport.license}</div>
              </div>
              <div className="flex flex-wrap gap-2.5 pt-0.5">
                <a
                  href="/showcase"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-500 hover:underline font-semibold"
                >
                  <ExternalLink className="w-3 h-3" /> Public /showcase
                </a>
                <a
                  href="/.well-known/agent-card.json"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-mono text-primary hover:underline"
                >
                  <ExternalLink className="w-3 h-3" /> Agent Card JSON
                </a>
                <a
                  href="/intake"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  <ExternalLink className="w-3 h-3" /> Public /intake Funnel
                </a>
              </div>
            </CardContent>
          </Card>

          <Card className="border-sky-500/35">
            <CardHeader className="py-2.5 pb-1.5">
              <CardTitle className="text-sm flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-sky-600 dark:text-sky-400">
                  <LifeBuoy className="w-4 h-4 shrink-0" />
                  Insurance &amp; Roadside Assistance
                </span>
                <Badge variant="outline" className="text-[9px] font-mono whitespace-nowrap shrink-0">
                  24/7 Local Self-Heal
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3 space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-[11px] justify-start whitespace-nowrap"
                  onClick={() => handleRoadside("diagnose")}
                  disabled={Boolean(busy)}
                >
                  <Wrench className="w-3 h-3 mr-1.5 text-sky-500 shrink-0" /> 8-Pt Engine Doctor
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-[11px] justify-start whitespace-nowrap"
                  onClick={() => handleRoadside("snapshot-backup")}
                  disabled={Boolean(busy)}
                >
                  <HardDrive className="w-3 h-3 mr-1.5 text-amber-500 shrink-0" /> Insurance Backup
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-[11px] justify-start whitespace-nowrap"
                  onClick={() => handleRoadside("prune-temp")}
                  disabled={Boolean(busy)}
                >
                  <Trash2 className="w-3 h-3 mr-1.5 text-rose-500 shrink-0" /> Prune Temp Files
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-[11px] justify-start whitespace-nowrap"
                  onClick={() => handleRoadside("unstick-queue")}
                  disabled={Boolean(busy)}
                >
                  <Gauge className="w-3 h-3 mr-1.5 text-emerald-500 shrink-0" /> Resume Queue
                </Button>
              </div>
              {latestRoad && (
                <div className="rounded-lg border border-border/70 bg-muted/30 p-2 text-[11px] font-mono space-y-0.5">
                  <div className="text-[10px] text-sky-600 dark:text-sky-400 font-semibold">
                    Latest Roadside Dispatch ({latestRoad.action} · {latestRoad.elapsed_ms}ms)
                  </div>
                  <div className="text-muted-foreground leading-snug">{latestRoad.summary}</div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
