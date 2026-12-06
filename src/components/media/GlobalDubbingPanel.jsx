import { useEffect, useState } from "react";
import {
  Archive,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  Film,
  Globe,
  Languages,
  Loader2,
  Music2,
  Rocket,
  ShieldCheck,
  Sparkles,
  Subtitles,
  Trash2,
  UserCheck,
  Volume2,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const DEFAULT_SCRIPT =
  "Stop paying monthly cloud bills to rent your own creative studio. With FRAYMUS Studio running locally on your RTX GPU, you animate your stylized digital twin, master broadcast audio, and ship Ed25519 verified cinema worldwide.";

function pickDefaultVideo(videos = []) {
  if (!Array.isArray(videos) || videos.length === 0) return "";
  const neuralMaster = videos.find((v) => /proj_.*_master_.*\.mp4$/i.test(v.file || v.url || ""));
  if (neuralMaster) return neuralMaster.url;
  const master = videos.find((v) => /master|broadcast|director|cinema/i.test(v.file || v.url || ""));
  return (master || videos[0])?.url || "";
}

function fmtBytes(bytes = 0) {
  const n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(n / 1024))} KB`;
}

export default function GlobalDubbingPanel({ handoffAsset = null, onClearHandoff = null }) {
  const [loading, setLoading] = useState(true);
  const [dubbing, setDubbing] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const [languages, setLanguages] = useState([]);
  const [ollamaOnline, setOllamaOnline] = useState(false);
  const [ollamaModel, setOllamaModel] = useState("");
  const [videos, setVideos] = useState([]);
  const [twins, setTwins] = useState([]);
  const [runs, setRuns] = useState([]);
  const [activeRun, setActiveRun] = useState(null);

  // Command Deck Form
  const [title, setTitle] = useState("FRAYMUS Sovereign Global Launch");
  const [sourceVideoUrl, setSourceVideoUrl] = useState("");
  const [sourceScript, setSourceScript] = useState(DEFAULT_SCRIPT);
  const [selectedLangs, setSelectedLangs] = useState(["es", "fr", "ja"]);
  const [voiceGender, setVoiceGender] = useState("male");
  const [burnSubtitles, setBurnSubtitles] = useState(true);
  const [includeMusicBed, setIncludeMusicBed] = useState(true);
  const [includeNeuralTwinPip, setIncludeNeuralTwinPip] = useState(true);
  const [avatarTwinId, setAvatarTwinId] = useState("");
  const [pipPosition, setPipPosition] = useState("bottom-right");

  useEffect(() => {
    if (!handoffAsset?.videoUrl) return;
    setSourceVideoUrl(handoffAsset.videoUrl);
    if (handoffAsset.title) setTitle(handoffAsset.title);
    setVideos((prev) =>
      prev.some((v) => v.url === handoffAsset.videoUrl)
        ? prev
        : [{ url: handoffAsset.videoUrl, file: `${handoffAsset.title || "NLE Master"} (Handoff)` }, ...prev]
    );
    toast.success(`Loaded "${handoffAsset.title || "NLE Master"}" into Global Dubbing`);
    onClearHandoff?.();
  }, [handoffAsset, onClearHandoff]);

  useEffect(() => {
    let active = true;
    api
      .getGlobalDubbingContext()
      .then((res) => {
        if (!active) return;
        setLanguages(res.languages || []);
        setOllamaOnline(Boolean(res.ollama_online));
        setOllamaModel(res.ollama_model || "");
        const vids = res.available_videos || [];
        setVideos(vids);
        setSourceVideoUrl((prev) => prev || pickDefaultVideo(vids));
        const dTwins = res.digital_twins || [];
        setTwins(dTwins);
        const bestTwin =
          dTwins.find((t) => t.neural_loop_url && t.neural_idle_url) ||
          dTwins.find((t) => t.neural_loop_url) ||
          dTwins[0];
        if (bestTwin) setAvatarTwinId((prev) => prev || bestTwin.id);
        const savedRuns = res.runs || [];
        setRuns(savedRuns);
        if (savedRuns.length > 0) setActiveRun(savedRuns[0]);
      })
      .catch((err) => toast.error(err?.message || "Could not load Global Dubbing Studio"))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function toggleLang(code) {
    setSelectedLangs((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }

  async function handleRunDubbing() {
    if (selectedLangs.length === 0) {
      toast.error("Select at least one target language.");
      return;
    }
    if (sourceScript.trim().length < 10) {
      toast.error("Enter a narration script (at least 10 characters).");
      return;
    }
    setDubbing(true);
    try {
      const res = await api.runGlobalDubbing({
        title: title.trim() || "FRAYMUS Sovereign Global Launch",
        source_video_url: sourceVideoUrl,
        source_script: sourceScript.trim(),
        target_languages: selectedLangs,
        voice_gender: voiceGender,
        burn_subtitles: burnSubtitles,
        include_music_bed: includeMusicBed,
        include_neural_twin_pip: includeNeuralTwinPip,
        avatar_twin_id: avatarTwinId,
        pip_position: pipPosition,
      });
      const run = res.run;
      setActiveRun(run);
      setRuns((prev) => [run, ...prev.filter((r) => r.id !== run.id)]);
      toast.success(
        `Dubbed "${run.title}" into ${run.language_count} languages + ${fmtBytes(run.zip_bytes)} Global Release .zip!`
      );
    } catch (err) {
      toast.error(err?.message || "Multi-language auto-dubbing failed");
    } finally {
      setDubbing(false);
    }
  }

  async function handleDeleteRun(runId) {
    try {
      const res = await api.deleteGlobalDubRun(runId);
      const next = res.items || [];
      setRuns(next);
      if (activeRun?.id === runId) {
        setActiveRun(next[0] || null);
      }
      toast.success("Deleted global dub pack");
    } catch (err) {
      toast.error(err?.message || "Failed to delete dub pack");
    }
  }

  async function handlePublishMultilingualPremiere() {
    if (!activeRun?.id) return;
    setPublishing(true);
    try {
      const res = await api.publishPremierePortal({
        dub_run_id: activeRun.id,
        client_name: "Global Premiere Audience",
        notes: `Multilingual Screening Room (${(activeRun.releases || []).map((x) => x.flag).join(" / ")}) published from Global Auto-Dubbing Studio.`,
      });
      const p = res.portal;
      const patched = {
        ...activeRun,
        premiere_id: p.id,
        premiere_slug: p.slug,
        premiere_url: p.premiere_url,
      };
      setActiveRun(patched);
      setRuns((prev) => prev.map((r) => (r.id === activeRun.id ? patched : r)));
      toast.success(`Published Multilingual Premiere Screening Room at ${p.premiere_url}!`);
    } catch (err) {
      toast.error(err?.message || "Failed to publish Multilingual Premiere Portal");
    } finally {
      setPublishing(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-muted-foreground gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Global Auto-Dubbing Studio…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Command Deck */}
      <Card className="border-border bg-card/80">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-emerald-500" />
              <CardTitle className="text-base">
                1-Click Sovereign Multi-Language Auto-Dubbing &amp; Global Release Studio (v4.7)
              </CardTitle>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px] font-mono",
                  ollamaOnline
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40"
                )}
              >
                <Cpu className="w-3 h-3 mr-1" />
                {ollamaOnline ? `Ollama Live · ${ollamaModel}` : "Offline Studio Translator"}
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono bg-primary/10 text-primary border-primary/30">
                7 Native Neural Voices · $0.00 Cloud
              </Badge>
            </div>
          </div>
          <CardDescription className="text-xs leading-relaxed">
            Translate your script locally via Ollama, synthesize native-speaker neural voiceovers with exact word
            timings, burn Unicode/CJK-safe subtitles, master sidechain-ducked audio to <code>-14 LUFS</code>, and
            bundle every localized <code>.mp4</code> + <code>.srt</code> + Ed25519 manifest into one downloadable{" "}
            <code>.zip</code> Release Kit.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Global Release Title</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="FRAYMUS Sovereign Global Launch"
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                <Film className="w-3.5 h-3.5 text-primary" /> Source Master Video (Vault MP4)
              </label>
              <select
                value={sourceVideoUrl}
                onChange={(e) => setSourceVideoUrl(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs font-mono text-foreground"
              >
                {videos.length === 0 && <option value="">Auto-generate 16:9 Sovereign Studio Slate</option>}
                {videos.map((v) => (
                  <option key={v.url} value={v.url}>
                    {v.file} ({v.size_kb} KB)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Source English Script (Auto-Translated Locally)</label>
            <Textarea
              rows={3}
              value={sourceScript}
              onChange={(e) => setSourceScript(e.target.value)}
              className="text-xs leading-relaxed"
              placeholder="Enter narration script to dub across target languages..."
            />
          </div>

          {/* 7-Language Selector */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                <Languages className="w-3.5 h-3.5 text-emerald-500" />
                Target Languages ({selectedLangs.length} of {languages.length} selected)
              </label>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-6 px-2 text-[10px]"
                  onClick={() => setSelectedLangs(["es", "fr", "ja"])}
                >
                  Top 3 (ES / FR / JP)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-6 px-2 text-[10px]"
                  onClick={() => setSelectedLangs(languages.map((l) => l.code))}
                >
                  Select All 7
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {languages.map((lang) => {
                const active = selectedLangs.includes(lang.code);
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => toggleLang(lang.code)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
                      active
                        ? "bg-emerald-500/15 border-emerald-500/60 text-emerald-700 dark:text-emerald-200 shadow-xs"
                        : "bg-background border-border text-muted-foreground hover:border-foreground/30"
                    )}
                  >
                    <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded bg-muted text-foreground">
                      {lang.flag}
                    </span>
                    <span>{lang.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* v4.9.0 Speech-Reactive Neural Twin Multi-Language Lip-Sync Re-Timing */}
          <div className="rounded-lg border border-amber-500/35 bg-amber-500/5 p-3 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs font-medium text-foreground">
              <input
                type="checkbox"
                checked={includeNeuralTwinPip}
                onChange={(e) => setIncludeNeuralTwinPip(e.target.checked)}
                className="accent-amber-500"
              />
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span>Re-Time Speech-Reactive RTX Neural Twin PiP per Language (v4.9)</span>
              <Badge
                variant="outline"
                className="text-[10px] font-mono bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40"
              >
                Talking + Idle/Blink + Gold Halo
              </Badge>
            </label>

            {includeNeuralTwinPip && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <UserCheck className="w-3.5 h-3.5 text-amber-500" />
                <select
                  value={avatarTwinId}
                  onChange={(e) => setAvatarTwinId(e.target.value)}
                  className="h-8 rounded-md border border-input bg-background px-2 text-xs font-mono text-foreground"
                >
                  {twins.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} {t.neural_loop_url && t.neural_idle_url ? "(⚡⚡ Dual RTX Cached)" : t.neural_loop_url ? "(⚡ RTX Cached)" : ""}
                    </option>
                  ))}
                </select>
                <select
                  value={pipPosition}
                  onChange={(e) => setPipPosition(e.target.value)}
                  className="h-8 rounded-md border border-input bg-background px-2 text-xs font-mono text-foreground"
                >
                  <option value="bottom-right">Bottom-Right Corner</option>
                  <option value="bottom-left">Bottom-Left Corner</option>
                </select>
              </div>
            )}
          </div>

          {/* Controls + Launch CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="inline-flex rounded-md border border-border overflow-hidden">
                <button
                  type="button"
                  onClick={() => setVoiceGender("male")}
                  className={cn(
                    "px-2.5 py-1 text-xs font-medium cursor-pointer",
                    voiceGender === "male"
                      ? "bg-primary text-primary-foreground"
                      : "bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  Male Native
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceGender("female")}
                  className={cn(
                    "px-2.5 py-1 text-xs font-medium cursor-pointer",
                    voiceGender === "female"
                      ? "bg-primary text-primary-foreground"
                      : "bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  Female Native
                </button>
              </div>

              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={burnSubtitles}
                  onChange={(e) => setBurnSubtitles(e.target.checked)}
                  className="accent-emerald-500"
                />
                <Subtitles className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Burn Localized Subtitles</span>
              </label>

              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeMusicBed}
                  onChange={(e) => setIncludeMusicBed(e.target.checked)}
                  className="accent-emerald-500"
                />
                <Music2 className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Sidechain-Ducked Music Bed (-14 LUFS)</span>
              </label>
            </div>

            <Button
              type="button"
              onClick={handleRunDubbing}
              disabled={dubbing || selectedLangs.length === 0}
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
            >
              {dubbing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Dubbing {selectedLangs.length} Languages Locally…
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Dub &amp; Build Global Release Kit (v4.7)
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Global Release Theater */}
      {activeRun && (
        <Card className="border-emerald-500/40 bg-card shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <CardTitle className="text-base">{activeRun.title}</CardTitle>
                  <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 text-[10px] font-mono">
                    {activeRun.language_count} LANGUAGES DUBBED
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    <ShieldCheck className="w-3 h-3 mr-1 text-amber-500" />
                    GlyphSmith {activeRun.fx_id}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono text-muted-foreground">
                    {(Number(activeRun.total_duration_ms || 0) / 1000).toFixed(1)}s local render
                  </Badge>
                </div>
                <CardDescription className="text-xs">
                  Each master below is individually translated, voiced in a native neural voice, captioned in Unicode,
                  and mastered to broadcast loudness.
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={handlePublishMultilingualPremiere}
                  disabled={publishing}
                  className="gap-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-xs h-9"
                >
                  {publishing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Rocket className="w-3.5 h-3.5" />
                  )}
                  {activeRun.premiere_url
                    ? "Republish Multilingual Screening Room"
                    : "Publish Multilingual Premiere (v4.8)"}
                </Button>
                {activeRun.premiere_url && (
                  <a
                    href={activeRun.premiere_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/50 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:opacity-90"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open {activeRun.premiere_url}
                  </a>
                )}
                <a
                  href={activeRun.zip_url}
                  download
                  className="inline-flex items-center gap-2 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 shadow-xs"
                >
                  <Archive className="w-4 h-4" />
                  Download Global Release .zip ({fmtBytes(activeRun.zip_bytes)})
                </a>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {(activeRun.releases || []).map((rel) => (
                <div
                  key={rel.code}
                  className="rounded-xl border border-border bg-background/70 overflow-hidden flex flex-col"
                >
                  <div className="px-3 py-2 border-b border-border bg-muted/40 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                        {rel.flag}
                      </span>
                      <span className="text-xs font-semibold text-foreground truncate">{rel.name}</span>
                    </div>
                    <Badge variant="outline" className="text-[10px] font-mono shrink-0">
                      <Volume2 className="w-2.5 h-2.5 mr-1 text-cyan-500" />
                      {Number(rel.measured_lufs ?? -14).toFixed(1)} LUFS
                    </Badge>
                  </div>

                  <div className="bg-black aspect-video relative">
                    <video
                      key={rel.video_url}
                      src={rel.video_url}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-muted-foreground">
                        <span className="px-1.5 py-0.5 rounded bg-muted">{rel.voice}</span>
                        <span className="px-1.5 py-0.5 rounded bg-muted">{rel.translator}</span>
                        <span>{rel.duration_sec}s</span>
                        {rel.neural_twin_retime && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/40">
                            ⚡⚡ Twin Re-Timed ({rel.neural_twin_retime.speech_spans} spans)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-foreground/90 leading-relaxed bg-muted/35 rounded-md p-2 border border-border/60">
                        {rel.translated_script}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <a
                        href={rel.video_url}
                        download
                        className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-[11px] font-medium hover:bg-muted"
                      >
                        <Download className="w-3 h-3" /> .mp4 ({fmtBytes(rel.bytes)})
                      </a>
                      <a
                        href={rel.srt_url}
                        download
                        className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-[11px] font-medium hover:bg-muted"
                      >
                        <FileText className="w-3 h-3" /> .srt Captions
                      </a>
                      <a
                        href={rel.audio_url}
                        download
                        className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-[11px] font-medium hover:bg-muted"
                      >
                        <Volume2 className="w-3 h-3" /> .mp3 Stem
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Saved Global Dub Packs Vault */}
      {runs.length > 0 && (
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Archive className="w-4 h-4 text-primary" />
              Saved Global Dub Release Packs ({runs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {runs.map((r) => (
              <div
                key={r.id}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs",
                  activeRun?.id === r.id ? "border-emerald-500/50 bg-emerald-500/5" : "border-border bg-card"
                )}
              >
                <button
                  type="button"
                  onClick={() => setActiveRun(r)}
                  className="flex flex-wrap items-center gap-2 text-left cursor-pointer"
                >
                  <span className="font-semibold text-foreground">{r.title}</span>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {(r.releases || []).map((x) => x.flag).join(" · ")}
                  </Badge>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    {fmtBytes(r.zip_bytes)} · {r.fx_id}
                  </span>
                </button>
                <div className="flex items-center gap-2">
                  <a
                    href={r.zip_url}
                    download
                    className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] hover:bg-muted"
                  >
                    <Download className="w-3 h-3" /> .zip
                  </a>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() => handleDeleteRun(r.id)}
                    aria-label="Delete global dub pack"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
