import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Disc3,
  Download,
  Film,
  Loader2,
  Mic,
  Music2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function MusicVideoDirectorPanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  const [styleId, setStyleId] = useState("kpop-8mm-darkroom");
  const [title, setTitle] = useState("Not Bad for an AI");
  const [bpm, setBpm] = useState(124);
  const [concept, setConcept] = useState(
    "Three sovereign AI performers step onto a dark global stage. Skeptics whisper 'not bad for an AI' before the drop, and the group reclaims the phrase as their crown."
  );
  const [excludeStyles, setExcludeStyles] = useState(
    "crowd vocals, audience cheer, choir, gospel choir, stadium echo, live applause, muddy reverb"
  );
  const [lyricsText, setLyricsText] = useState(
    `[Intro]\nEvery room went quiet when we walked in.\nEvery room went quiet when we walked in.\n\n[Pre-Chorus]\nCounting every second while the doubters wait outside,\nWatch the waveform lock in when the lights collide.\n\n[Chorus]\nNot Bad for an AI — say it louder from the floor,\nWe wear the static like a crown and open every door.`
  );
  const [avatarTwinId, setAvatarTwinId] = useState("");
  const [blueprint, setBlueprint] = useState(null);
  const [producing, setProducing] = useState(false);
  const [activeRun, setActiveRun] = useState(null);

  async function refresh() {
    try {
      const data = await api.getMusicVideoContext();
      setCtx(data);
      const twins = data.digital_twins || [];
      if (!avatarTwinId && twins.length) {
        const pref = twins.find((t) => t.id === "twin_stylized_vaughn_signature") || twins[0];
        setAvatarTwinId(pref.id);
      }
      if (data.runs?.length && !activeRun) {
        setActiveRun(data.runs[0]);
      }
    } catch (err) {
      toast.error(err?.message || "Failed to load Music Video Director context");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let alive = true;
    const timer = setTimeout(async () => {
      try {
        const res = await api.compileMusicVideoBlueprint({
          style_id: styleId,
          title,
          bpm: Number(bpm) || 124,
          concept,
          exclude_styles: excludeStyles,
          lyrics_text: lyricsText,
        });
        if (alive && res?.blueprint) setBlueprint(res.blueprint);
      } catch {
        // ignore transient compile error
      }
    }, 180);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [styleId, title, bpm, concept, excludeStyles, lyricsText]);

  function handleSelectPreset(preset) {
    setStyleId(preset.id);
    setTitle(preset.default_title);
    setBpm(preset.bpm);
    setConcept(preset.default_concept);
    setExcludeStyles(preset.exclude_styles);
  }

  async function handleProduce() {
    setProducing(true);
    try {
      const res = await api.produceMusicVideoPack({
        style_id: styleId,
        title,
        bpm: Number(bpm) || 124,
        concept,
        exclude_styles: excludeStyles,
        lyrics_text: lyricsText,
        avatar_twin_id: avatarTwinId,
      });
      setActiveRun(res.run);
      await refresh();
      toast.success(
        `Produced "${res.run.title}" (${res.run.bpm} BPM · ${res.run.vocal_chunks.length} <=15s vocal chunks · ${res.run.measured_lufs} LUFS)!`
      );
    } catch (err) {
      toast.error(err?.message || "Music Video production failed");
    } finally {
      setProducing(false);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteMusicVideoRun(id);
      if (activeRun?.id === id) setActiveRun(null);
      await refresh();
      toast.success("Deleted music video production");
    } catch (err) {
      toast.error(err?.message || "Delete failed");
    }
  }

  function copyText(txt, label) {
    navigator.clipboard?.writeText(txt || "");
    toast.success(`Copied ${label}`);
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading AI Music Video Director (v5.7)...
      </div>
    );
  }

  const presets = ctx?.style_presets || [];
  const twins = ctx?.digital_twins || [];
  const runs = ctx?.runs || [];

  return (
    <div className="space-y-5">
      <Card className="border-rose-500/30 bg-gradient-to-br from-card via-card to-rose-500/5">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base">
                <Disc3 className="w-4 h-4 text-rose-500" />
                Sovereign AI Music Video Director &amp; BPM Beat-Grid Studio (v5.7.0)
              </CardTitle>
              <CardDescription className="text-xs">
                Multi-Voice Song Blueprint · Suno v5.5 Exclude-Styles Guard · Mandatory Vocal-Only Stem Isolation &amp; &le;15s Chunking · 8mm Fisheye Swap Sheet · BPM-Grid Beat-Synced Master (-14 LUFS)
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline" className="text-[10px] font-mono bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30">
                Vocal-Only Stem Isolation
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30">
                &le;15s Lip-Sync Chunks
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30">
                BPM-Grid Auto-Cuts
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Style Preset Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {presets.map((p) => {
              const active = p.id === styleId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p)}
                  className={`text-left p-2.5 rounded-lg border transition-all ${
                    active
                      ? "border-rose-500 bg-rose-500/10 shadow-sm"
                      : "border-border/70 bg-background/60 hover:border-rose-500/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold truncate">{p.name}</span>
                    <Badge variant="secondary" className="text-[10px] font-mono">
                      {p.bpm} BPM
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground line-clamp-2 mt-1">
                    {p.default_title}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Core Controls */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2 space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Track Title</label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} className="h-8 text-xs" />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Target BPM (Beat Grid)</label>
              <Input
                type="number"
                min={68}
                max={168}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value) || 124)}
                className="h-8 text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Lead Digital Twin Performer</label>
              <select
                value={avatarTwinId}
                onChange={(e) => setAvatarTwinId(e.target.value)}
                className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                {twins.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} {t.neural_loop_url ? "(⚡⚡ Dual RTX)" : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">
                Multi-Voice Lyrics ([Intro] / [Pre-Chorus] / [Chorus] / [Bridge])
              </label>
              <Textarea
                rows={5}
                value={lyricsText}
                onChange={(e) => setLyricsText(e.target.value)}
                className="text-xs font-mono"
              />
            </div>
            <div className="space-y-2">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Suno v5.5 / ACE-Step Exclude Styles (Mandatory Negative Guard)
                </label>
                <Input
                  value={excludeStyles}
                  onChange={(e) => setExcludeStyles(e.target.value)}
                  className="h-8 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">Music Video Concept</label>
                <Textarea
                  rows={2}
                  value={concept}
                  onChange={(e) => setConcept(e.target.value)}
                  className="text-xs"
                />
              </div>
              <Button
                onClick={handleProduce}
                disabled={producing}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white gap-2"
              >
                {producing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Isolating Vocal Stem &amp; Mastering BPM Video...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Produce Music Video, Vocal-Only &le;15s Chunks &amp; Beat-Grid Kit (v5.7)
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Side-by-Side: Left = Multi-Voice Blueprint + Prompts | Right = Music Video Theater */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Wand2 className="w-4 h-4 text-rose-500" />
                Compiled Multi-Voice Blueprint &amp; 8mm Fisheye Prompts
              </CardTitle>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1"
                onClick={() =>
                  copyText(
                    blueprint
                      ? `${blueprint.prompts.fisheye_8mm_lipsync}\n\n${blueprint.prompts.character_sheet_6panel}\n\n${blueprint.prompts.character_swap}`
                      : "",
                    "Music Video Prompts"
                  )
                }
              >
                <Copy className="w-3 h-3" /> Copy Prompts
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {blueprint && (
              <>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="secondary" className="font-mono text-[10px]">
                    {blueprint.bpm} BPM ({blueprint.beat_sec}s/beat · {blueprint.bar_sec}s/bar)
                  </Badge>
                  <Badge variant="outline" className="font-mono text-[10px] text-emerald-700 dark:text-emerald-300 border-emerald-500/40">
                    {blueprint.vocal_chunks_plan?.length || 0} &times; &le;15s Vocal Chunks Planned
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {(blueprint.cast || []).map((c) => (
                    <div key={c.slot} className="p-2 rounded border bg-muted/30">
                      <div className="flex items-center gap-1 font-semibold text-[11px]">
                        <Users className="w-3 h-3 text-rose-500" /> {c.slot}: {c.name}
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-2">{c.role}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 font-mono text-[11px] bg-muted/40 p-2.5 rounded-md border max-h-[260px] overflow-y-auto">
                  <div>
                    <span className="font-bold text-rose-600 dark:text-rose-400">EXCLUDE STYLES (NEGATIVE): </span>
                    {blueprint.exclude_styles}
                  </div>
                  <div>
                    <span className="font-bold text-sky-600 dark:text-sky-400">6-PANEL A-POSE SHEET: </span>
                    {blueprint.prompts.character_sheet_6panel}
                  </div>
                  <div>
                    <span className="font-bold text-amber-600 dark:text-amber-400">8mm FISHEYE LIP-SYNC: </span>
                    {blueprint.prompts.fisheye_8mm_lipsync}
                  </div>
                  <div>
                    <span className="font-bold text-violet-600 dark:text-violet-400">POSE-CONSISTENT SWAP: </span>
                    {blueprint.prompts.character_swap}
                  </div>
                  <div>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">BPM B-ROLL POOL: </span>
                    {blueprint.prompts.broll_smart_cut}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Right: Music Video Theater */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Film className="w-4 h-4 text-rose-500" />
                {activeRun ? activeRun.title : "Music Video Beat-Grid Theater"}
              </CardTitle>
              {activeRun && (
                <a
                  href={activeRun.zip_url}
                  download
                  className="inline-flex items-center gap-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1 text-xs font-medium"
                >
                  <Download className="w-3.5 h-3.5" /> Kit .zip ({activeRun.zip_size_mb} MB)
                </a>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {!activeRun ? (
              <div className="p-8 text-center text-xs text-muted-foreground border border-dashed rounded-lg">
                Click <strong>Produce Music Video</strong> to isolate the dry vocal stem, slice &le;15s lip-sync chunks, render the 6-Panel/8mm Swap Sheet, and assemble the BPM-Grid Master MP4.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="outline" className="text-[10px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
                    <CheckCircle2 className="w-3 h-3 mr-1" /> {activeRun.bpm} BPM · {activeRun.beat_cut_edl?.length || 0} Beat Cuts
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {activeRun.measured_lufs} LUFS
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono text-amber-700 dark:text-amber-300 border-amber-500/40">
                    <ShieldCheck className="w-3 h-3 mr-1" /> {activeRun.glyph_fx_id}
                  </Badge>
                </div>

                <video
                  key={activeRun.video_url}
                  src={activeRun.video_url}
                  controls
                  className="w-full aspect-video rounded-lg bg-black border"
                />

                {/* Isolated Vocal Stem vs Master Mix */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="p-2 rounded border bg-muted/30 space-y-1">
                    <div className="text-[11px] font-semibold flex items-center gap-1 text-rose-600 dark:text-rose-400">
                      <Mic className="w-3 h-3" /> Isolated Vocal-Only Stem (Lip-Sync Source)
                    </div>
                    <audio key={activeRun.isolated_vocal_url} src={activeRun.isolated_vocal_url} controls className="w-full h-8" />
                  </div>
                  <div className="p-2 rounded border bg-muted/30 space-y-1">
                    <div className="text-[11px] font-semibold flex items-center gap-1 text-sky-600 dark:text-sky-400">
                      <Music2 className="w-3 h-3" /> Full Master Mix (-14 LUFS Sidechain)
                    </div>
                    <audio key={activeRun.master_audio_url} src={activeRun.master_audio_url} controls className="w-full h-8" />
                  </div>
                </div>

                {/* <=15s Vocal Chunks */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-muted-foreground">
                    Exported &le;15s Vocal-Only Lip-Sync Chunks ({activeRun.vocal_chunks?.length || 0})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(activeRun.vocal_chunks || []).map((ch) => (
                      <div key={ch.filename} className="p-2 rounded border bg-background/80 space-y-1">
                        <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                          <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                            Chunk #{ch.chunk_index} · {ch.duration_sec}s &le;15s ✓
                          </span>
                          <a href={ch.audio_url} download className="text-primary hover:underline">
                            .mp3
                          </a>
                        </div>
                        <audio src={ch.audio_url} controls className="w-full h-7" />
                      </div>
                    ))}
                  </div>
                </div>

                {/* 6-Panel & 8mm Swap Contact Sheet */}
                {activeRun.contact_sheet_url && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-muted-foreground">
                      6-Panel A-Pose &amp; 8mm Fisheye Character Swap Contact Sheet
                    </div>
                    <img
                      src={activeRun.contact_sheet_url}
                      alt="6-Panel A-Pose and 8mm Fisheye Swap Sheet"
                      className="w-full rounded-md border"
                    />
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Saved Runs */}
      {runs.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Saved Music Video Productions ({runs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {runs.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 p-2 rounded border bg-muted/20 text-xs"
              >
                <button
                  type="button"
                  onClick={() => setActiveRun(r)}
                  className="text-left font-medium hover:underline"
                >
                  {r.title} · {r.bpm} BPM · {r.vocal_chunks?.length || 0} chunks · {r.measured_lufs} LUFS
                </button>
                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleDelete(r.id)}>
                  <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
