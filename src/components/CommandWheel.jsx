import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Compass,
  Cpu,
  Gauge,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Wrench,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const COMMAND_STUDIOS = [
  { id: "apex-cockpit", label: "Apex Cockpit · Full Coverage (v8.0)", bay: "Bay 1 · Cockpit", keywords: "dashboard telemetry emissions insurance registration roadside" },
  { id: "creator-vault", label: "Creator Vault & Global Launch (v7.2)", bay: "Bay 1 · Cockpit", keywords: "youtube eyeoverthink yt-dlp twin captions premiere" },
  { id: "launch-empire", label: "Launch Empire Autopilot (v6.3)", bay: "Bay 1 · Cockpit", keywords: "campaign autopilot 6-stage zip playbook" },
  { id: "nle-stitcher", label: "Multi-Track NLE Stitcher (v6.2)", bay: "Bay 1 · Cockpit", keywords: "timeline video editor crossfade cut lufs" },
  { id: "render-queue", label: "Render Queue & Diagnostics (v6.6)", bay: "Bay 1 · Cockpit", keywords: "overnight scheduler worker diagnostics" },
  { id: "backup-sync", label: "Backup, Restore & LAN Sync (v6.5)", bay: "Bay 1 · Cockpit", keywords: "insurance snapshot cold backup qr wifi restore" },
  { id: "distribution-command", label: "Distribution & Hardware Ops (v6.4)", bay: "Bay 1 · Cockpit", keywords: "webhooks n8n rtx telemetry vault pruner" },
  { id: "intelligence-loop", label: "Think Loop, Model Pool & RAG (v7.0)", bay: "Bay 5 · Security & AI", keywords: "self-repair merkle rfc6962 offline knowledge" },
  { id: "agency-factory", label: "Discovery, Agent Factory & ECS (v6.9)", bay: "Bay 5 · Security & AI", keywords: "leads intake client zip workspace ecs" },
  { id: "security-hub", label: "SVA v2.1 Security & Judge (v6.7)", bay: "Bay 5 · Security & AI", keywords: "emissions stego voice shield cve mcp red team" },
  { id: "creative-forge", label: "Thumb Forge, Merch & 2-Bit (v6.8)", bay: "Bay 3 · Shorts & Merch", keywords: "stl 3d print vinyl svg htv warhol gameboy" },
  { id: "viral-clips", label: "Viral Clips & Chapters (v5.0)", bay: "Bay 3 · Shorts & Merch", keywords: "9:16 shorts tiktok reels chapters" },
  { id: "ctr-lab", label: "CTR Thumbnail A/B Lab (v5.4)", bay: "Bay 3 · Shorts & Merch", keywords: "youtube titles thumbnail simulator" },
  { id: "pixel-explainer", label: "8-Bit Retro Explainer (v5.1)", bay: "Bay 3 · Shorts & Merch", keywords: "nes chiptune pixel edutainment" },
  { id: "channel-batch", label: "Channel Batch Autopilot (v5.2)", bay: "Bay 3 · Shorts & Merch", keywords: "7-day calendar csv faceless batch" },
  { id: "clone-director", label: "Clone Timeline Director (v5.6)", bay: "Bay 2 · Avatars & Voice", keywords: "dual anchor outfit avatar chunks" },
  { id: "realism-lab", label: "UGC Realism & Voice Lock (v5.5)", bay: "Bay 2 · Avatars & Voice", keywords: "24mm phone cam voice consistency" },
  { id: "global-dubbing", label: "Global Dubbing & Twin Lip-Sync (v4.9)", bay: "Bay 2 · Avatars & Voice", keywords: "translate spanish french japanese edge-tts" },
  { id: "reaction-studio", label: "Split-Screen Reaction (v5.3)", bay: "Bay 2 · Avatars & Voice", keywords: "wireframe duet tutorial commentary" },
  { id: "broadcast", label: "LooseScrew · Band · GlyphSmith", bay: "Bay 2 · Avatars & Voice", keywords: "radio live band glyphsmith provenance" },
  { id: "cartoon-bible", label: "5-Skill Show Bible (v6.0)", bay: "Bay 4 · Cinema & 3D", keywords: "cartoon episode skill.md style finish" },
  { id: "trailer-architect", label: "Game Trailer Architect (v5.9)", bay: "Bay 4 · Cinema & 3D", keywords: "8-block bpm ue5 18% gray prop" },
  { id: "ad-multiplier", label: "Ad Studio & Multiplier (v5.8)", bay: "Bay 4 · Cinema & 3D", keywords: "commercial sku label authority" },
  { id: "music-video", label: "AI Music Video Director (v5.7)", bay: "Bay 4 · Cinema & 3D", keywords: "suno vocal stem beat grid fisheye" },
  { id: "director-agent", label: "Autonomous Director & Premiere (v4.1)", bay: "Bay 4 · Cinema & 3D", keywords: "6-stage film agent screening room" },
  { id: "audio-master", label: "Audio Mastering & Foley (v4.2)", bay: "Bay 4 · Cinema & 3D", keywords: "daw sidechain ducking lufs foley" },
  { id: "virtual-switcher", label: "Live Virtual Switcher (v4.3)", bay: "Bay 4 · Cinema & 3D", keywords: "4-cam pvw pgm chyron ticker" },
  { id: "blender", label: "Blender 3D Previz & 10-Block", bay: "Bay 4 · Cinema & 3D", keywords: "3d phone-cam gyro" },
  { id: "parts3d", label: "3D Parts -> Three.js", bay: "Bay 4 · Cinema & 3D", keywords: "glb blender-by-parts webgl" },
  { id: "studio", label: "Pro Video Studio", bay: "Bay 4 · Cinema & 3D", keywords: "digital twin wan2.2" },
  { id: "cinema", label: "Cinema Sequencer", bay: "Bay 4 · Cinema & 3D", keywords: "cast locked multi shot continuity" },
  { id: "showrunner", label: "Showrunner & VFX", bay: "Bay 4 · Cinema & 3D", keywords: "style dna green screen chroma key" },
  { id: "worldbible", label: "Cast & World Bible", bay: "Bay 4 · Cinema & 3D", keywords: "character reference sheet bible" },
  { id: "hyperframes", label: "HyperFrames Video", bay: "Bay 4 · Cinema & 3D", keywords: "html timeline programmatic video mp4" },
  { id: "hypit", label: "Hypit · Shaped · REA", bay: "Bay 4 · Cinema & 3D", keywords: "shaped player remix rea" },
  { id: "dag", label: "Visual DAG & REA", bay: "Bay 4 · Cinema & 3D", keywords: "nodes flux birefnet realesrgan workflow" },
  { id: "cantor", label: "Cantor & MCP Bridges", bay: "Bay 4 · Cinema & 3D", keywords: "music stems voicestudio photocraft" },
  { id: "forge", label: "FORGE Arena & DNA", bay: "Bay 4 · Cinema & 3D", keywords: "pitch arena creator dna competition" },
  { id: "kits", label: "Media Kits", bay: "Bay 4 · Cinema & 3D", keywords: "director media kit image cascade" },
  { id: "shorts", label: "Story Shorts (18 Rules)", bay: "Bay 3 · Shorts & Merch", keywords: "ass captions kenburns 18-rule vertical" },
  { id: "distribution", label: "Coverage · B-Roll · Social", bay: "Bay 3 · Shorts & Merch", keywords: "4-angle b-roll multi-export social" },
];

const CORE_ROUTES = [
  { to: "/", label: "Logic Chain (4-Stage Reasoning)", keywords: "chain architect critic integrator" },
  { to: "/media", label: "Media & Design Studio (41 Studios)", keywords: "cockpit forge video audio" },
  { to: "/approve", label: "Approve Queue (1-Tap Governance)", keywords: "jev vote publish" },
  { to: "/engagements", label: "Client Engagements & Runbooks", keywords: "client handoff leads" },
  { to: "/code", label: "Code Forge (Multi-File Packs)", keywords: "software generate" },
  { to: "/fleet", label: "29-Agent Fleet & Ollama Auto-Wire", keywords: "agents models" },
  { to: "/team", label: "Live Team OS (P2P Chat, Cron & Auto-Review)", keywords: "team chat cron approvals vault workspace" },
  { to: "/skills", label: "Skills & Crystallizer", keywords: "methods crystallizer" },
  { to: "/ledger", label: "Never-Drop Evidence Ledger", keywords: "memory conflicts" },
  { to: "/bus", label: "Live Event Bus (chain.*)", keywords: "audit telemetry events" },
  { to: "/stack", label: "Chandra Stack & SVA Manifest", keywords: "architecture" },
  { to: "/settings", label: "Engine, Keys & Privacy Membrane", keywords: "providers ollama api" },
];

export function dispatchStudioJump(navigate, tabId, extraAction = null) {
  window.sessionStorage.setItem("fraymus_pending_tab", tabId);
  if (extraAction) {
    window.sessionStorage.setItem("fraymus_pending_action", extraAction);
  }
  navigate({ to: "/media" });
  window.dispatchEvent(new CustomEvent("fraymus:navigate-studio", { detail: { tab: tabId, action: extraAction } }));
}

export function CommandWheel({ open, onClose, theme, onToggleTheme, onOpenTour }) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const quickActions = [
      {
        kind: "Ignition",
        label: "Run 6-Point Emissions & Roadworthiness Check",
        meta: "SVA v2.1 · 14-Attack · Merkle · -14 LUFS",
        keywords: "emissions check compliance preflight security certificate",
        run: () => dispatchStudioJump(navigate, "apex-cockpit", "run-emissions"),
      },
      {
        kind: "Ignition",
        label: "Mint Ed25519 Cold-Backup Insurance Snapshot",
        meta: "Secret-Redacted Portable .zip",
        keywords: "insurance backup snapshot recovery save",
        run: () => dispatchStudioJump(navigate, "apex-cockpit", "snapshot-backup"),
      },
      {
        kind: "Ignition",
        label: `Switch Paint Mode -> ${theme === "dark" ? "Pearl Silver (Light)" : "Obsidian Carbon (Dark)"}`,
        meta: "Instant Theme Switch",
        keywords: "theme dark light paint obsidian pearl",
        run: () => onToggleTheme(),
      },
      {
        kind: "Ignition",
        label: "Open First-Drive Guided Cockpit Tour",
        meta: "4-Step Supercar Walkthrough",
        keywords: "tour guide help onboarding start",
        run: () => onOpenTour(),
      },
      {
        kind: "External",
        label: "Open Public Eyeoverthink® Showcase & Portfolio (/showcase)",
        meta: "Zero-Login Showroom Floor",
        keywords: "showcase portfolio showroom public eyeoverthink",
        run: () => window.open("/showcase", "_blank", "noopener"),
      },
      {
        kind: "External",
        label: "Open Public Client Lead Funnel (/intake)",
        meta: "Zero-Login Lead Capture Page",
        keywords: "intake funnel public leads form",
        run: () => window.open("/intake", "_blank", "noopener"),
      },
    ];

    const studioEntries = COMMAND_STUDIOS.map((s) => ({
      kind: s.bay,
      label: s.label,
      meta: "Jump to Studio",
      keywords: `${s.label} ${s.bay} ${s.keywords}`.toLowerCase(),
      run: () => dispatchStudioJump(navigate, s.id),
    }));

    const routeEntries = CORE_ROUTES.map((r) => ({
      kind: "Navigation",
      label: r.label,
      meta: r.to,
      keywords: `${r.label} ${r.to} ${r.keywords}`.toLowerCase(),
      run: () => navigate({ to: r.to }),
    }));

    const all = [...quickActions, ...studioEntries, ...routeEntries];
    if (!q) return all.slice(0, 14);
    return all
      .filter((x) => x.label.toLowerCase().includes(q) || x.keywords.includes(q) || x.kind.toLowerCase().includes(q))
      .slice(0, 16);
  }, [query, theme, navigate, onToggleTheme, onOpenTour]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl rounded-2xl border border-primary/35 bg-card shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border bg-muted/30">
          <Search className="w-4 h-4 text-primary shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "Enter" && items[0]) {
                items[0].run();
                onClose();
              }
            }}
            placeholder="Smart Steering Wheel — jump to any of 41 studios, run Emissions, Backup, Dubbing, Merch..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <Badge variant="outline" className="text-[10px] font-mono shrink-0">ESC</Badge>
          <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={onClose} aria-label="Close command wheel">
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              No matching studio or command for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            items.map((item, idx) => (
              <button
                key={`${item.kind}-${item.label}-${idx}`}
                type="button"
                onClick={() => {
                  item.run();
                  onClose();
                }}
                className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-left hover:bg-primary/10 transition-colors group"
              >
                <div className="min-w-0 flex items-center gap-2.5">
                  <Badge variant="outline" className="text-[9px] font-mono whitespace-nowrap shrink-0">
                    {item.kind}
                  </Badge>
                  <span className="text-xs font-medium text-foreground truncate">{item.label}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] font-mono text-muted-foreground hidden sm:inline">{item.meta}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2 border-t border-border bg-muted/20 flex items-center justify-between text-[10px] font-mono text-muted-foreground">
          <span>FRAYMUS v8.0.0 · Smart Steering Wheel (41 Studios + Instant Ignition)</span>
          <span>Enter to launch · Ctrl+K anytime</span>
        </div>
      </div>
    </div>
  );
}

export function FirstDriveTourModal({ open, onClose }) {
  const [step, setStep] = useState(0);
  const navigate = useNavigate();

  const steps = [
    {
      icon: Gauge,
      title: "1. Your Apex Cockpit & Live Telemetry HUD",
      body: "The top cockpit bar tracks your local RTX GPU, active render queue, and Paint Mode (Obsidian Carbon Dark / Pearl Silver Light) from every screen. Press Ctrl+K anywhere to grab the Smart Steering Wheel.",
      cta: "Open Apex Cockpit",
      tab: "apex-cockpit",
    },
    {
      icon: Sparkles,
      title: "2. Fuel It With Your Real Footage (@eyeoverthink4709)",
      body: "Creator Vault & Global Launch pulls your real YouTube videos via local yt-dlp, extracts <=12s vocal clips & portrait frames, promotes them straight into your Digital Twin Vault, and publishes verified ES/FR/JA Screening Rooms.",
      cta: "Open Creator Vault",
      tab: "creator-vault",
    },
    {
      icon: ShieldCheck,
      title: "3. 6-Point Emissions Check & Owner Registration Passport",
      body: "Before publishing, run the 1-Click Emissions Gate to verify SVA v2.1 PII/Stego defense, 14/14 Adversarial Firewall, -14 LUFS broadcast loudness, and Pinned-Key RFC 6962 Merkle proofs — sealed with your Eyeoverthink® Ed25519 Passport.",
      cta: "Run Emissions Check",
      tab: "apex-cockpit",
      action: "run-emissions",
    },
    {
      icon: Wrench,
      title: "4. Full-Coverage Insurance & Roadside Assistance",
      body: "Mint secret-redacted Ed25519 Cold-Backup Insurance snapshots in 1 click, safely prune orphaned temp files without touching published Premieres, and run 8-point Roadside Diagnostics whenever an engine needs attention.",
      cta: "Open Roadside & Insurance",
      tab: "apex-cockpit",
    },
  ];

  if (!open) return null;
  const current = steps[step];
  const Icon = current.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/65 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-primary/35 bg-card shadow-2xl overflow-hidden">
        <div className="apex-hero-surface p-5 border-b border-border flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/40 flex items-center justify-center text-primary shrink-0">
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-primary">
                First-Drive Cockpit Tour · Step {step + 1} of {steps.length}
              </div>
              <h3 className="text-base font-bold text-foreground mt-0.5">{current.title}</h3>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-muted-foreground leading-relaxed">{current.body}</p>
          <div className="flex items-center justify-between gap-2 pt-2">
            <div className="flex gap-1.5">
              {steps.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setStep(i)}
                  className={`h-2 rounded-full transition-all ${i === step ? "w-6 bg-primary" : "w-2 bg-muted-foreground/30"}`}
                  aria-label={`Step ${i + 1}`}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => {
                  dispatchStudioJump(navigate, current.tab, current.action || null);
                  onClose();
                }}
              >
                <Compass className="w-3.5 h-3.5 mr-1" /> {current.cta}
              </Button>
              {step < steps.length - 1 ? (
                <Button size="sm" className="h-8 text-xs" onClick={() => setStep(step + 1)}>
                  Next
                </Button>
              ) : (
                <Button size="sm" className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white" onClick={onClose}>
                  Start Driving
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PaintToggleIcon({ theme }) {
  return theme === "dark" ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-500" />;
}
export { Cpu };
