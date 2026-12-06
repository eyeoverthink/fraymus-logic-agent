import { useEffect, useState } from "react";
import {
  BookOpen,
  Bot,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  Film,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function CartoonSkillBiblePanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  const [presetId, setPresetId] = useState("adult-sitcom-2d");
  const [showTitle, setShowTitle] = useState("Cold Storage");
  const [locationName, setLocationName] = useState("Suburban Attic Storage Room");
  const [doorwayHeightM, setDoorwayHeightM] = useState(2.0);
  const [outfitEdit, setOutfitEdit] = useState("Deep charcoal utility hoodie, worn denim jeans, matte canvas sneakers");
  const [scriptText, setScriptText] = useState(
    `DAN: Where is the 2010 laptop from that cardboard box?\nBRUISER: Sold it yesterday for thirty dollars and a clean attic floor.\nDAN: That drive had forty bitcoin sitting on the desktop.\nBRUISER: Good news — the attic now meets fire code.`
  );
  const [bible, setBible] = useState(null);
  const [activeSkillIdx, setActiveSkillIdx] = useState(0);
  const [producing, setProducing] = useState(false);
  const [activeRun, setActiveRun] = useState(null);

  async function refresh() {
    try {
      const data = await api.getCartoonSkillBibleContext();
      setCtx(data);
      if (data.runs?.length && !activeRun) {
        setActiveRun(data.runs[0]);
      }
    } catch (err) {
      toast.error(err?.message || "Failed to load 5-Skill Cartoon Show Bible");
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
    const t = setTimeout(async () => {
      try {
        const res = await api.compileCartoonSkillBible({
          preset_id: presetId,
          show_title: showTitle,
          location_name: locationName,
          doorway_height_m: Number(doorwayHeightM) || 2.0,
          outfit_edit: outfitEdit,
          script_text: scriptText,
        });
        if (alive && res?.bible) setBible(res.bible);
      } catch {
        // ignore transient compile error
      }
    }, 180);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [presetId, showTitle, locationName, doorwayHeightM, outfitEdit, scriptText]);

  async function handleProduce() {
    setProducing(true);
    try {
      const res = await api.produceCartoonEpisodePack({
        preset_id: presetId,
        show_title: showTitle,
        location_name: locationName,
        doorway_height_m: Number(doorwayHeightM) || 2.0,
        outfit_edit: outfitEdit,
        script_text: scriptText,
      });
      setActiveRun(res.run);
      await refresh();
      toast.success(
        `Exported 5-Skill Show Bible "${res.run.show_title}" (${res.run.timed_beats.length} voice-timed beats · ${res.run.measured_lufs} LUFS · 3s Tail)!`
      );
    } catch (err) {
      toast.error(err?.message || "Cartoon episode production failed");
    } finally {
      setProducing(false);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteCartoonSkillBibleRun(id);
      if (activeRun?.id === id) setActiveRun(null);
      await refresh();
      toast.success("Deleted cartoon show bible run");
    } catch (err) {
      toast.error(err?.message || "Delete failed");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading 5-Skill Modular Cartoon Show Bible (v6.0)...
      </div>
    );
  }

  const presets = ctx?.presets || [];
  const runs = ctx?.runs || [];
  const skills = bible?.skills || [];
  const selectedSkill = skills[activeSkillIdx] || skills[0];

  return (
    <div className="space-y-5">
      <Card className="border-violet-500/30 bg-gradient-to-br from-card via-card to-violet-500/5">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base">
                <BookOpen className="w-4 h-4 text-violet-500" />
                5-Skill Modular Cartoon Show Bible &amp; Voice-Timed Episode Engine (v6.0.0)
              </CardTitle>
              <CardDescription className="text-xs">
                5 Portable SKILL.md Files (STYLE vs Broadcast FINISH) · Outfit-Only @image1 Lock · Empty Location Plate + 2.0m Doorway Anchor · ffprobe Voice-Timed Hard Cuts + Mouthless Robot Lock + 3s Tail Continuity
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline" className="text-[10px] font-mono bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/30">
                5 Portable SKILL.md Files
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30">
                STYLE vs FINISH Split
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30">
                <Bot className="w-3 h-3 mr-1" /> Mouthless Robot Lock
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Show Style Bible Preset</label>
              <select
                value={presetId}
                onChange={(e) => setPresetId(e.target.value)}
                className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                {presets.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Show / Episode Title</label>
              <Input value={showTitle} onChange={(e) => setShowTitle(e.target.value)} className="h-8 text-xs" />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Empty Location Plate Set</label>
              <Input value={locationName} onChange={(e) => setLocationName(e.target.value)} className="h-8 text-xs" />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Doorway Scale Anchor (m)</label>
              <Input
                type="number"
                step="0.1"
                value={doorwayHeightM}
                onChange={(e) => setDoorwayHeightM(Number(e.target.value) || 2.0)}
                className="h-8 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">
                Multi-Speaker Episode Dialogue (SPEAKER: line &rarr; Auto-Timed via ffprobe + Robot DSP)
              </label>
              <Textarea rows={4} value={scriptText} onChange={(e) => setScriptText(e.target.value)} className="text-xs font-mono" />
            </div>
            <div className="space-y-2">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Outfit-Only Turnaround Edit Wardrobe (Locks @image1 Head/Scale)
                </label>
                <Input value={outfitEdit} onChange={(e) => setOutfitEdit(e.target.value)} className="h-8 text-xs" />
              </div>
              <Button
                onClick={handleProduce}
                disabled={producing}
                className="w-full h-auto py-2 whitespace-normal text-center bg-violet-600 hover:bg-violet-700 text-white gap-2 text-xs"
              >
                {producing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Synthesizing Voices, Timing Hard Cuts &amp; Exporting 5-Skill Pack...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Export 5-Skill Show Bible, Voice-Timed Episode, Broadcast FINISH &amp; 3s Tail (v6.0)
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Side-by-side: Left = 5 Portable SKILL.md Browser + STYLE/FINISH | Right = Voice-Timed Broadcast Theater */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <FileCode2 className="w-4 h-4 text-violet-500" />
                5 Portable Show Bible Skills &amp; Verbatim STYLE / FINISH
              </CardTitle>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1"
                onClick={() => {
                  navigator.clipboard?.writeText(activeRun?.voice_timed_prompt || bible?.visual_style_md || "");
                  toast.success("Copied Voice-Timed Prompt / Show Bible");
                }}
              >
                <Copy className="w-3 h-3" /> Copy
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {/* 5 Skill Pill Tabs */}
            <div className="flex flex-wrap gap-1.5">
              {skills.map((sk, idx) => (
                <button
                  key={sk.skill_id}
                  type="button"
                  onClick={() => setActiveSkillIdx(idx)}
                  className={`px-2 py-1 rounded text-[10px] font-mono border transition-colors ${
                    idx === activeSkillIdx
                      ? "bg-violet-600 text-white border-violet-600"
                      : "bg-muted/40 border-border hover:border-violet-500/50"
                  }`}
                >
                  /{sk.skill_id}
                </button>
              ))}
            </div>

            {selectedSkill && (
              <div className="font-mono text-[11px] bg-muted/40 p-2.5 rounded-md border max-h-[175px] overflow-y-auto whitespace-pre-wrap">
                <div className="font-bold text-violet-600 dark:text-violet-400 mb-1">{selectedSkill.path}</div>
                {selectedSkill.content}
              </div>
            )}

            {activeRun?.voice_timed_prompt ? (
              <div className="font-mono text-[11px] bg-muted/40 p-2.5 rounded-md border max-h-[205px] overflow-y-auto whitespace-pre-wrap">
                <div className="font-bold text-amber-600 dark:text-amber-400 mb-1">
                  VOICE-TIMED HARD-CUT ANIMATION PROMPT (MEASURED VIA FFPROBE)
                </div>
                {activeRun.voice_timed_prompt}
              </div>
            ) : (
              bible && (
                <div className="font-mono text-[11px] bg-muted/40 p-2.5 rounded-md border max-h-[205px] overflow-y-auto whitespace-pre-wrap">
                  <div className="font-bold text-sky-600 dark:text-sky-400 mb-1">
                    references/visual-style.md (STYLE vs FINISH)
                  </div>
                  {bible.visual_style_md}
                </div>
              )
            )}
          </CardContent>
        </Card>

        {/* Right: Voice-Timed Broadcast Episode Theater */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Film className="w-4 h-4 text-violet-500" />
                {activeRun ? `${activeRun.show_title} · Broadcast FINISH Theater` : "Broadcast FINISH & 3s Tail Theater"}
              </CardTitle>
              {activeRun && (
                <a
                  href={activeRun.zip_url}
                  download
                  className="inline-flex items-center gap-1 rounded-md bg-violet-600 hover:bg-violet-700 text-white px-2.5 py-1 text-xs font-medium"
                >
                  <Download className="w-3.5 h-3.5" /> 5-Skill Pack .zip ({activeRun.zip_size_mb} MB)
                </a>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {!activeRun ? (
              <div className="p-8 text-center text-xs text-muted-foreground border border-dashed rounded-lg">
                Click <strong>Export 5-Skill Show Bible &amp; Voice-Timed Episode</strong> to measure dialogue timestamps via ffprobe, render the Broadcast FINISH MP4 + 3s Tail Continuity clip, and bundle all 5 portable <code>SKILL.md</code> files into one <code>.zip</code>.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="outline" className="text-[10px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
                    <CheckCircle2 className="w-3 h-3 mr-1" /> {activeRun.skills_count} SKILL.md · {activeRun.timed_beats.length} Voice-Timed Cuts
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    Broadcast FINISH ✓ · {activeRun.measured_lufs} LUFS
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono text-amber-700 dark:text-amber-300 border-amber-500/40">
                    <ShieldCheck className="w-3 h-3 mr-1" /> {activeRun.glyph_fx_id}
                  </Badge>
                </div>

                <video
                  key={activeRun.episode_video_url}
                  src={activeRun.episode_video_url}
                  controls
                  className="w-full aspect-video rounded-lg bg-black border"
                />

                {/* Measured ffprobe Hard-Cut Beat Pills */}
                <div className="flex flex-wrap gap-1">
                  {activeRun.timed_beats.map((b) => (
                    <span key={b.beat_index} className="text-[10px] font-mono px-2 py-0.5 rounded border bg-muted/40">
                      {b.start_sec.toFixed(1)}s–{b.end_sec.toFixed(1)}s · {b.speaker}
                      {b.robot_dsp ? " (Robot DSP)" : ""}
                    </span>
                  ))}
                </div>

                {/* Character Shot Gallery */}
                {Array.isArray(activeRun.shot_frames) && activeRun.shot_frames.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[10px] font-mono text-muted-foreground">
                      Rendered Cast &amp; Scene Hard-Cut Frames ({activeRun.visual_engine || "rtx"})
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {activeRun.shot_frames.map((sf) => (
                        <div key={sf.key} className="space-y-0.5">
                          <img src={sf.url} alt={sf.label} className="w-full aspect-video object-cover rounded border" />
                          <div className="text-[9px] font-mono text-muted-foreground truncate">{sf.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 3s Tail Continuity + Part 2 Start Frame + Empty Location Plate */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <div className="text-[10px] font-mono text-muted-foreground">3s Tail Continuity Clip (-sseof -3)</div>
                    <video
                      key={activeRun.tail_3s_video_url}
                      src={activeRun.tail_3s_video_url}
                      controls
                      className="w-full aspect-video rounded bg-black border"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="text-[10px] font-mono text-muted-foreground">Empty Plate + 2.0m Doorway Anchor</div>
                    <img
                      src={activeRun.location_plate_url}
                      alt="Empty Location Plate with 2.0m Doorway Scale Anchor"
                      className="w-full aspect-video object-cover rounded border"
                    />
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {runs.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Saved 5-Skill Cartoon Show Bible Packs ({runs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {runs.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-2 rounded border bg-muted/20 text-xs">
                <button type="button" onClick={() => setActiveRun(r)} className="text-left font-medium hover:underline">
                  {r.show_title} · {r.skills_count} skills · {r.timed_beats?.length || 0} cuts · {r.measured_lufs} LUFS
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
