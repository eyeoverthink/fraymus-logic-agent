import { useEffect, useState } from "react";
import { ArrowRight, ExternalLink, Layers, Loader2, Microscope, ScanSearch, Scissors, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export default function HypitReaShapedPanel({ capabilities, onRemixInStudio }) {
  const [projects, setProjects] = useState([]);

  // Hypit State
  const [selectedVideoUrl, setSelectedVideoUrl] = useState("");
  const [hypitTitle, setHypitTitle] = useState("Reference Short");
  const [hypitGoal, setHypitGoal] = useState("Create an original high-retention short for independent AI builders");
  const [hypitLoading, setHypitLoading] = useState(false);
  const [hypitResult, setHypitResult] = useState(null);

  // Shaped Player State
  const [shapedVideoUrl, setShapedVideoUrl] = useState("");
  const [shapedShape, setShapedShape] = useState("arch-portal");
  const [shapedLoading, setShapedLoading] = useState(false);
  const [shapedResult, setShapedResult] = useState(null);

  // REA Evidence Teardown State
  const [reaMode, setReaMode] = useState("url");
  const [reaTarget, setReaTarget] = useState("https://github.com/eyeoverthink/fraymus-logic-agent");
  const [reaFeature, setReaFeature] = useState("End-to-end local video production & cryptographic verification");
  const [reaSnippet, setReaSnippet] = useState("");
  const [reaLoading, setReaLoading] = useState(false);
  const [reaResult, setReaResult] = useState(null);

  useEffect(() => {
    api
      .listStudioProjects()
      .then((res) => {
        const withVideo = (res.items || []).filter((p) => p.video_url);
        setProjects(withVideo);
        if (withVideo.length > 0) {
          setSelectedVideoUrl(withVideo[0].video_url);
          setHypitTitle(withVideo[0].title);
          setShapedVideoUrl(withVideo[0].video_url);
        }
      })
      .catch(() => {});
  }, []);

  async function handleRunHypit() {
    setHypitLoading(true);
    try {
      const res = await api.analyzeHypit({
        video_url: selectedVideoUrl,
        title: hypitTitle.trim() || "Reference Video",
        goal: hypitGoal.trim(),
      });
      setHypitResult(res);
      toast.success(`Hypit extracted ${res.sampled_frames?.length || 0} frames & built original recreation script`);
    } catch (err) {
      toast.error(err?.message || "Hypit analysis failed");
    } finally {
      setHypitLoading(false);
    }
  }

  async function handleExportShaped() {
    if (!shapedVideoUrl) {
      toast.error("Assemble a Master MP4 in Pro Video Studio first, then select it here");
      return;
    }
    setShapedLoading(true);
    try {
      const res = await api.exportShapedVideo({
        video_url: shapedVideoUrl,
        shape: shapedShape,
        title: hypitTitle || "FRAYMUS Shaped Video",
      });
      setShapedResult(res);
      toast.success(`Exported <shaped-player> stacked H.264 MP4 (${res.shape})`);
    } catch (err) {
      toast.error(err?.message || "Shaped export failed");
    } finally {
      setShapedLoading(false);
    }
  }

  async function handleRunRea() {
    setReaLoading(true);
    try {
      const res = await api.runReaTeardown({
        mode: reaMode,
        target: reaTarget.trim(),
        feature: reaFeature.trim(),
        source_snippet: reaSnippet.trim(),
      });
      setReaResult(res);
      toast.success(`REA teardown complete (${res.evidence?.length || 0} verified evidence items)`);
    } catch (err) {
      toast.error(err?.message || "REA teardown failed");
    } finally {
      setReaLoading(false);
    }
  }

  const shapedPresets = capabilities?.shaped_presets || [
    { id: "arch-portal", label: "Arch Portal (Editorial Frame)" },
    { id: "oval-portrait", label: "Oval Portrait Cutout" },
    { id: "rounded-pill", label: "Rounded Pill Floating Card" },
    { id: "diamond-prism", label: "Diamond Prism Cutout" },
    { id: "luma-subject", label: "Bright-Subject Luma Key" },
  ];

  return (
    <div className="space-y-5">
      {/* 1. HYPIT — VIDEO SHOT-BY-SHOT DECONSTRUCTOR */}
      <Card className="border-engine-border/35">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <ScanSearch className="w-4 h-4 text-primary" />
            Hypit · Shot-by-Shot Video Deconstructor &amp; Original Remixer
          </CardTitle>
          <CardDescription className="text-xs">
            Abstracted from <strong>creator-nexus</strong>: extracts real scene-change keyframes &amp; cuts/min via FFmpeg, breaks down the 0–3s hook &amp; retention tactics, and writes an original Creator-DNA recreation ready to direct in Pro Video Studio.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Source Video (Studio Library or Concept)
              </label>
              <select
                value={selectedVideoUrl}
                onChange={(e) => {
                  setSelectedVideoUrl(e.target.value);
                  const found = projects.find((p) => p.video_url === e.target.value);
                  if (found) setHypitTitle(found.title);
                }}
                className="w-full h-9 rounded-md border border-input bg-card px-2.5 text-xs"
              >
                <option value="">Analyze Concept / Reference Brief (No MP4)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.video_url}>
                    {p.title} ({p.aspect} · {p.look_id})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Your Remix Goal
              </label>
              <Input value={hypitGoal} onChange={(e) => setHypitGoal(e.target.value)} className="text-xs" />
            </div>
          </div>

          <Button onClick={handleRunHypit} disabled={hypitLoading} className="w-full gap-1.5">
            {hypitLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanSearch className="w-4 h-4" />}
            Run Hypit Frame Extraction &amp; Hook Breakdown
          </Button>

          {hypitResult?.report && (
            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="font-mono text-[10px]">
                  {hypitResult.resolution} · {hypitResult.duration_sec}s
                </Badge>
                <Badge variant="outline" className="font-mono text-[10px] bg-stage-bg text-stage-fg">
                  Avg shot: {hypitResult.report.pacing?.average_shot_seconds}s · {hypitResult.report.pacing?.cuts_per_minute} cuts/min
                </Badge>
                <Badge variant="outline" className="font-mono text-[10px]">
                  Hook: {hypitResult.report.hook?.technique}
                </Badge>
              </div>

              {hypitResult.sampled_frames?.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {hypitResult.sampled_frames.map((f) => (
                    <div key={f.index} className="rounded border border-border overflow-hidden bg-black">
                      <img src={f.image_url} alt={`Frame ${f.index}`} className="w-full aspect-video object-cover" />
                      <div className="px-1.5 py-0.5 text-[10px] font-mono text-white/80">
                        #{f.index} · {f.timestamp_s}s
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-lg border border-stack-border/40 bg-stack-bg/20 p-3 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">Original Recreation Script (Creator DNA Aligned)</span>
                  <Button
                    type="button"
                    size="sm"
                    className="h-7 text-xs gap-1"
                    onClick={() =>
                      onRemixInStudio?.({
                        title: `Remix · ${hypitTitle}`,
                        script: hypitResult.report.recreation.narration_script,
                        aspect: hypitResult.aspect || "16:9",
                        look_id: "a24-warm-35mm",
                        caption_style: "gold-karaoke",
                      })
                    }
                  >
                    Remix in Pro Video Studio <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
                <p className="text-foreground/90 leading-relaxed">{hypitResult.report.recreation.narration_script}</p>
                {hypitResult.report.recreation.alternative_hooks?.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <div className="text-[10px] font-mono uppercase text-muted-foreground">Alternative 0-3s Hooks</div>
                    {hypitResult.report.recreation.alternative_hooks.map((h, i) => (
                      <div key={i} className="text-[11px] text-muted-foreground">
                        · {h}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. SHAPED VIDEO PLAYER EXPORTER (<shaped-player>) */}
      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Scissors className="w-4 h-4 text-primary" />
            Shaped Video Player (&lt;shaped-player&gt;) · Transparent Floating H.264 Exporter
          </CardTitle>
          <CardDescription className="text-xs">
            Abstracted from <strong>Shaped-player</strong>: packs colour (top) + grayscale alpha matte (bottom) into ONE standard H.264 MP4 rendered via WebGL so non-rectangular floating video plays with true transparent edges on <strong>iPhone Safari, Android, and desktop</strong>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={shapedVideoUrl}
              onChange={(e) => setShapedVideoUrl(e.target.value)}
              className="w-full h-9 rounded-md border border-input bg-card px-2.5 text-xs"
            >
              <option value="">Select an assembled Studio MP4...</option>
              {projects.map((p) => (
                <option key={p.id} value={p.video_url}>
                  {p.title} ({p.aspect})
                </option>
              ))}
            </select>
            <select
              value={shapedShape}
              onChange={(e) => setShapedShape(e.target.value)}
              className="w-full h-9 rounded-md border border-input bg-card px-2.5 text-xs"
            >
              {shapedPresets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <Button variant="secondary" onClick={handleExportShaped} disabled={shapedLoading || !shapedVideoUrl} className="w-full gap-1.5">
            {shapedLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Pack Stacked Color + Alpha Matte H.264 &amp; Generate &lt;shaped-player&gt; Embed
          </Button>

          {shapedResult && (
            <div className="rounded-lg border border-stack-border/40 bg-secondary/30 p-3 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="font-mono text-[10px] bg-stack-bg text-stack-fg">
                    {shapedResult.shape} · {shapedResult.dimensions.width}×{shapedResult.dimensions.height}
                  </Badge>
                  <span className="text-muted-foreground">iOS Safari / Android / Desktop WebGL ready</span>
                </div>
                <a
                  href={shapedResult.preview_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  Open Live &lt;shaped-player&gt; Demo <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <iframe
                src={shapedResult.preview_url}
                title="Shaped Video Player Live WebGL Preview"
                className="w-full h-80 rounded-lg border border-border bg-slate-950"
              />
              <pre className="rounded bg-card p-2.5 text-[11px] font-mono overflow-x-auto border border-border">
                {shapedResult.embed_snippet}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. REA (REVERSE ENGINEER ANYTHING — EVIDENCE-BACKED TEARDOWN) */}
      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Microscope className="w-4 h-4 text-engine-border" />
            REA · Reverse Engineer Anything (Evidence-Backed Teardown)
          </CardTitle>
          <CardDescription className="text-xs">
            Abstracted from <strong>creator-nexus</strong>: inspect a live public URL or pasted source into an evidence-tagged architecture map (`proven | likely | guessed`) and deterministic local rebuild plan.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <select
              value={reaMode}
              onChange={(e) => setReaMode(e.target.value)}
              className="h-9 rounded-md border border-input bg-card px-2.5 text-xs"
            >
              <option value="url">Public URL / GitHub Repo</option>
              <option value="source">Pasted Source / Spec</option>
            </select>
            <Input
              value={reaTarget}
              onChange={(e) => setReaTarget(e.target.value)}
              placeholder="https://example.com or repo name"
              className="sm:col-span-2 text-xs"
            />
          </div>
          <Input
            value={reaFeature}
            onChange={(e) => setReaFeature(e.target.value)}
            placeholder="Feature to trace (optional)"
            className="text-xs"
          />
          {reaMode === "source" && (
            <Textarea
              value={reaSnippet}
              onChange={(e) => setReaSnippet(e.target.value)}
              placeholder="Paste source code or architecture notes..."
              className="min-h-[84px] text-xs font-mono"
            />
          )}
          <Button variant="outline" onClick={handleRunRea} disabled={reaLoading} className="w-full gap-1.5">
            {reaLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Layers className="w-4 h-4" />}
            Run Evidence-Backed REA Teardown
          </Button>

          {reaResult?.report && (
            <div className="space-y-3 pt-2 text-xs">
              <div className="rounded-md border border-border bg-secondary/40 p-3 space-y-1">
                <div className="font-semibold text-foreground">{reaResult.report.executive_summary.what_it_is}</div>
                <p className="text-muted-foreground">{reaResult.report.executive_summary.how_it_works}</p>
                <Badge variant="outline" className="text-[10px] font-mono">
                  Rebuild effort: {reaResult.report.executive_summary.rebuild_effort}
                </Badge>
              </div>
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono uppercase text-muted-foreground">Feature Trace (Confidence-Tagged)</div>
                {(reaResult.report.feature_trace || []).map((t) => (
                  <div key={t.step} className="flex items-center justify-between gap-2 rounded border border-border bg-card px-2.5 py-1.5">
                    <span>
                      <strong className="font-mono">[{t.layer}]</strong> {t.what_happens}
                    </span>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[10px] font-mono shrink-0",
                        t.confidence === "proven"
                          ? "bg-stack-bg text-stack-fg"
                          : t.confidence === "likely"
                          ? "bg-stage-bg text-stage-fg"
                          : "bg-review-bg text-review-fg"
                      )}
                    >
                      {t.confidence}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
