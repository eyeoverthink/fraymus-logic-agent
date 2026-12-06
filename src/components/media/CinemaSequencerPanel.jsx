import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Box,
  CheckCircle2,
  Clapperboard,
  Copy,
  Download,
  Edit3,
  FileJson,
  Film,
  Layers,
  Loader2,
  Lock,
  Music2,
  Plus,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function CinemaSequencerPanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  // New Sequence Form
  const [templateId, setTemplateId] = useState("sovereign-manifesto-3shot");
  const [title, setTitle] = useState("FRAYMUS Sovereign Cinema Cut");
  const [concept, setConcept] = useState(
    "A charismatic studio director introduces a 100% sovereign local AI filmmaking workstation — from real 3D Blender blocking to photoreal cinema."
  );
  const [aspect, setAspect] = useState("16:9");
  const [lookId, setLookId] = useState("cinema-35mm");
  const [transition, setTransition] = useState("smoothleft");
  const [audioMode, setAudioMode] = useState("fraymus-band");
  const [cinemascope, setCinemascope] = useState(true);
  const [avatarPip, setAvatarPip] = useState("none");
  const [characterSheetId, setCharacterSheetId] = useState("");
  const [locationSheetId, setLocationSheetId] = useState("");
  const [narratorTwinId, setNarratorTwinId] = useState("");
  const [phoneSessionId, setPhoneSessionId] = useState("");

  // Active Sequence, NLE Editor & Provenance State
  const [activeSeq, setActiveSeq] = useState(null);
  const [creating, setCreating] = useState(false);
  const [mutatingNle, setMutatingNle] = useState(false);
  const [editingShotIdx, setEditingShotIdx] = useState(null);
  const [editDraft, setEditDraft] = useState({});
  const [renderingShotKey, setRenderingShotKey] = useState("");
  const [assembling, setAssembling] = useState(false);
  const [verifyingSeal, setVerifyingSeal] = useState(false);
  const [sealCheck, setSealCheck] = useState(null);
  const [progressMsg, setProgressMsg] = useState("");
  const [progressPct, setProgressPct] = useState(0);
  const [shotViewMode, setShotViewMode] = useState({});
  const [expandedPrompt, setExpandedPrompt] = useState({});
  const [qualityTier, setQualityTier] = useState("master-hd");
  const [finishId, setFinishId] = useState("35mm-kodak-halation");
  const [beatSync, setBeatSync] = useState(true);
  const [showConverging, setShowConverging] = useState(false);
  const [convTitle, setConvTitle] = useState("Signal");
  const [convActorA, setConvActorA] = useState("DRONE");
  const [convActorB, setConvActorB] = useState("KEEPER");
  const [convLoading, setConvLoading] = useState(false);
  const [convResult, setConvResult] = useState(null);
  const sseRef = useRef(null);

  function syncSequenceInContext(seq) {
    setActiveSeq(seq);
    setCtx((prev) =>
      prev
        ? {
            ...prev,
            sequences: [seq, ...(prev.sequences || []).filter((s) => s.id !== seq.id)],
          }
        : prev
    );
  }

  async function loadContext(selectId = "") {
    try {
      const data = await api.listCinemaSequences();
      setCtx(data);
      if (!characterSheetId && data.character_sheets?.[0]?.id) {
        setCharacterSheetId(data.character_sheets[0].id);
      }
      if (!locationSheetId && data.location_sheets?.[0]?.id) {
        setLocationSheetId(data.location_sheets[0].id);
      }
      if (!narratorTwinId && data.digital_twins?.[0]?.id) {
        setNarratorTwinId(data.digital_twins[0].id);
      }
      if (!phoneSessionId && data.phone_sessions?.[0]?.id) {
        setPhoneSessionId(data.phone_sessions[0].id);
      }
      if (selectId) {
        const match = (data.sequences || []).find((s) => s.id === selectId);
        if (match) setActiveSeq(match);
      } else if (!activeSeq && data.sequences?.[0]) {
        setActiveSeq(data.sequences[0]);
      }
    } catch (err) {
      toast.error(err?.message || "Failed to load Cinema Sequencer context");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadContext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setSealCheck(null);
    setEditingShotIdx(null);
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    if (!activeSeq?.id) return;
    const es = new EventSource(`/api/media/cinema/sequences/${encodeURIComponent(activeSeq.id)}/events`);
    sseRef.current = es;
    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.message) setProgressMsg(msg.message);
        if (typeof msg.percent === "number") setProgressPct(msg.percent);
      } catch {
        // ignore ping
      }
    };
    return () => {
      es.close();
      sseRef.current = null;
    };
  }, [activeSeq?.id]);

  function handleSelectTemplate(id) {
    setTemplateId(id);
    const tpl = (ctx?.templates || []).find((t) => t.id === id);
    if (tpl) {
      setTitle(tpl.name);
      setConcept(tpl.concept);
      setLookId(tpl.look_id);
      setTransition(tpl.transition);
      setAudioMode(tpl.audio_mode);
    }
  }

  async function handleCreateSequence() {
    setCreating(true);
    try {
      const res = await api.createCinemaSequence({
        template_id: templateId,
        title: title.trim(),
        concept: concept.trim(),
        aspect,
        look_id: lookId,
        transition,
        audio_mode: audioMode,
        cinemascope,
        avatar_pip: avatarPip,
        character_sheet_id: characterSheetId,
        location_sheet_id: locationSheetId,
        narrator_twin_id: narratorTwinId,
        phone_session_id: phoneSessionId,
      });
      setActiveSeq(res.sequence);
      await loadContext(res.sequence.id);
      toast.success(`Drafted "${res.sequence.title}" with ${res.sequence.shots.length} Cast-Locked shots!`);
    } catch (err) {
      toast.error(err?.message || "Could not draft Cinema Sequence");
    } finally {
      setCreating(false);
    }
  }

  async function handleNleAction(action, shotIndex = 1, extra = {}) {
    if (!activeSeq) return;
    setMutatingNle(true);
    try {
      const res = await api.updateCinemaSequenceShots(activeSeq.id, {
        action,
        shot_index: shotIndex,
        ...extra,
      });
      syncSequenceInContext(res.sequence);
      if (action === "update") setEditingShotIdx(null);
      const label =
        action === "add"
          ? "Added new shot to timeline"
          : action === "duplicate"
          ? `Cloned Shot ${shotIndex}`
          : action === "delete"
          ? `Removed Shot ${shotIndex}`
          : action === "move"
          ? `Reordered Shot ${shotIndex}`
          : `Updated Shot ${shotIndex} & recompiled 10-Block prompt`;
      toast.success(label);
    } catch (err) {
      toast.error(err?.message || `Timeline ${action} failed`);
    } finally {
      setMutatingNle(false);
    }
  }

  function startEditShot(shot) {
    setEditingShotIdx(shot.index);
    setEditDraft({
      label: shot.label,
      scene_id: shot.scene_id,
      camera_rig: shot.camera_rig,
      lens_mm: shot.lens_mm,
      duration_sec: shot.duration_sec,
      motion: shot.motion || "push-in",
      narration: shot.narration || "",
    });
  }

  async function handleRenderShot(shotIndex, mode, animateWan22 = false) {
    if (!activeSeq) return;
    const key = `${shotIndex}:${mode}:${animateWan22 ? "wan" : "std"}`;
    setRenderingShotKey(key);
    setProgressMsg(`Starting Shot ${shotIndex} (${mode})...`);
    try {
      const res = await api.renderCinemaShot(activeSeq.id, shotIndex, {
        mode,
        animate_wan22: animateWan22,
        dual_keyframe: mode === "dual-anchor",
      });
      syncSequenceInContext(res.sequence);
      if (res.shot?.wan22_video_url) {
        setShotViewMode((prev) => ({ ...prev, [shotIndex]: "wan22" }));
      } else if (res.shot?.dual_sweep_video_url) {
        setShotViewMode((prev) => ({ ...prev, [shotIndex]: "dual" }));
      } else if (res.shot?.live_image_url) {
        setShotViewMode((prev) => ({ ...prev, [shotIndex]: "live" }));
      } else if (res.shot?.previz_video_url) {
        setShotViewMode((prev) => ({ ...prev, [shotIndex]: "blender" }));
      }
      toast.success(`Shot ${shotIndex} ready (${res.shot?.status || mode})!`);
    } catch (err) {
      toast.error(err?.message || `Shot ${shotIndex} render failed`);
    } finally {
      setRenderingShotKey("");
    }
  }

  async function handleAssembleCut(useRtx = true) {
    if (!activeSeq) return;
    setAssembling(true);
    setSealCheck(null);
    setProgressPct(8);
    setProgressMsg("Assembling Cast-Locked Director's Cut (-14 LUFS) & Ed25519 Seal...");
    try {
      const res = await api.assembleCinemaCut(activeSeq.id, {
        render_missing_shots: true,
        use_rtx_for_missing: useRtx,
        quality_tier: qualityTier,
        finish_id: finishId,
        beat_sync: beatSync,
      });
      syncSequenceInContext(res.sequence);
      setProgressPct(100);
      toast.success(
        `Director's Cut mastered (${res.sequence.master_meta?.resolution} · ${res.sequence.master_meta?.integrated_lufs} LUFS) & Ed25519 sealed!`
      );
    } catch (err) {
      toast.error(err?.message || "Cinema Cut assembly failed");
    } finally {
      setAssembling(false);
    }
  }

  async function handleVerifySeal() {
    if (!activeSeq) return;
    setVerifyingSeal(true);
    try {
      const res = await api.verifyCinemaProvenance(activeSeq.id);
      setSealCheck(res);
      if (res.ok) {
        toast.success(`Verified! SHA-256 matches MP4 on disk & Ed25519 (${res.fx_id}) is valid.`);
      } else {
        toast.error(res.error || "Provenance verification failed");
      }
    } catch (err) {
      toast.error(err?.message || "Verification request failed");
    } finally {
      setVerifyingSeal(false);
    }
  }

  async function handleCopyStegoCaption() {
    const text = activeSeq?.provenance?.stego_caption;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied GlyphSmith invisible Ed25519 caption!");
    } catch {
      toast.info(text);
    }
  }

  async function handleCompileConvergingScript() {
    setConvLoading(true);
    try {
      const res = await api.compileConvergingCinemaScript({
        title: convTitle.trim() || "Signal",
        actor_a_name: convActorA.trim() || "DRONE",
        actor_b_name: convActorB.trim() || "KEEPER",
      });
      setConvResult(res?.script || null);
      toast.success(`Compiled 120.0s Converging Script (${res?.script?.shot_count || 15} shots · V2V 0:18–0:24)`);
    } catch (err) {
      toast.error(err?.message || "Failed to compile converging script");
    } finally {
      setConvLoading(false);
    }
  }

  async function handleDeleteSequence(id) {
    try {
      await api.deleteCinemaSequence(id);
      const remaining = (ctx?.sequences || []).filter((s) => s.id !== id);
      setCtx((prev) => (prev ? { ...prev, sequences: remaining } : prev));
      if (activeSeq?.id === id) setActiveSeq(remaining[0] || null);
      toast.success("Removed sequence");
    } catch (err) {
      toast.error(err?.message || "Failed to delete sequence");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-muted-foreground gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Cast-Locked Cinema Sequencer...
      </div>
    );
  }

  const selectedChar = (ctx?.character_sheets || []).find((s) => s.id === characterSheetId) || null;
  const selectedLoc = (ctx?.location_sheets || []).find((s) => s.id === locationSheetId) || null;
  const selectedTwin = (ctx?.digital_twins || []).find((t) => t.id === narratorTwinId) || null;

  return (
    <div className="space-y-5">
      {/* ================================================= CAST & WORLD LOCK + SEQUENCE BUILDER */}
      <Card className="border-amber-500/30 bg-slate-950/95 text-slate-100">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2 text-amber-300">
                <Clapperboard className="w-4 h-4" />
                Cast-Locked Multi-Shot Cinema Sequencer &amp; Director&apos;s NLE Studio
              </CardTitle>
              <CardDescription className="text-xs text-slate-400 mt-0.5">
                Lock Cast, World, Digital Twin &amp; Phone-Cam → edit/reorder shots &amp; Start→End Dual-Anchor sweeps → master `-14 LUFS` Cinemascope MP4 with **Ed25519 + GlyphSmith Provenance Seal**.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline" className="border-amber-400/40 text-amber-300 text-[10px]">
                v3.6 · NLE + Ed25519
              </Badge>
              <Badge variant="outline" className="border-cyan-400/40 text-cyan-300 text-[10px]">
                Blender 5.3 + RTX 5070
              </Badge>
              <Badge variant="outline" className="border-emerald-400/40 text-emerald-300 text-[10px]">
                EBU R128 -14 LUFS
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* 4-Slot Cast, World, Twin & Phone Lock Bar */}
          <div className="grid gap-3 md:grid-cols-4">
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-amber-300">
                <span className="flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Cast Sheet (18% Gray)
                </span>
                {selectedChar && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              </div>
              <select
                value={characterSheetId}
                onChange={(e) => setCharacterSheetId(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
              >
                <option value="">None (Scene Default)</option>
                {(ctx?.character_sheets || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              {selectedChar?.sheet_url && (
                <img
                  src={selectedChar.sheet_url}
                  alt={selectedChar.name}
                  className="w-full h-14 object-cover rounded border border-slate-700/80"
                />
              )}
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-cyan-300">
                <span className="flex items-center gap-1">
                  <BookOpen className="w-3 h-3" /> World Location Sheet
                </span>
                {selectedLoc && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              </div>
              <select
                value={locationSheetId}
                onChange={(e) => setLocationSheetId(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
              >
                <option value="">None (Scene Default)</option>
                {(ctx?.location_sheets || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              {selectedLoc?.sheet_url && (
                <img
                  src={selectedLoc.sheet_url}
                  alt={selectedLoc.name}
                  className="w-full h-14 object-cover rounded border border-slate-700/80"
                />
              )}
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-emerald-300">
                <span className="flex items-center gap-1">
                  <UserCheck className="w-3 h-3" /> Digital Twin Narrator
                </span>
                {selectedTwin && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              </div>
              <select
                value={narratorTwinId}
                onChange={(e) => setNarratorTwinId(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
              >
                <option value="">None</option>
                {(ctx?.digital_twins || []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              {selectedTwin?.image_url && (
                <div className="flex items-center gap-2">
                  <img
                    src={selectedTwin.image_url}
                    alt={selectedTwin.name}
                    className="w-12 h-14 object-cover rounded border border-slate-700/80"
                  />
                  <select
                    value={avatarPip}
                    onChange={(e) => setAvatarPip(e.target.value)}
                    className="flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200"
                  >
                    <option value="none">PiP: Off</option>
                    <option value="bottom-right">PiP: Bottom-Right</option>
                    <option value="bottom-left">PiP: Bottom-Left</option>
                  </select>
                </div>
              )}
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-sky-300">
                <span className="flex items-center gap-1">
                  <Smartphone className="w-3 h-3" /> Phone-Cam Take (Shot 1)
                </span>
                {phoneSessionId && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              </div>
              <select
                value={phoneSessionId}
                onChange={(e) => setPhoneSessionId(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
              >
                <option value="">Use Blender Preset Rig</option>
                {(ctx?.phone_sessions || []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} ({p.recorded_count}f · {p.scene_id})
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-slate-400 leading-tight">
                Record a human arc take in Blender 3D Previz tab, then bind it directly onto Shot 1 here.
              </p>
            </div>
          </div>

          {/* Template & Config Grid */}
          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Cinema Template</label>
              <select
                value={templateId}
                onChange={(e) => handleSelectTemplate(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100"
              >
                {(ctx?.templates || []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Film Title</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-9 bg-slate-900 border-slate-700 text-slate-100 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider text-slate-400">Aspect</label>
                <select
                  value={aspect}
                  onChange={(e) => setAspect(e.target.value)}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-slate-100"
                >
                  <option value="16:9">16:9 Cinema</option>
                  <option value="9:16">9:16 Vertical</option>
                  <option value="1:1">1:1 Square</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider text-slate-400">Live-Action Look</label>
                <select
                  value={lookId}
                  onChange={(e) => setLookId(e.target.value)}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-slate-100"
                >
                  {(ctx?.looks || []).map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div className="md:col-span-1 space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Cut Transition &amp; Audio Score</label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={transition}
                  onChange={(e) => setTransition(e.target.value)}
                  className="rounded-md border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-slate-100"
                >
                  {(ctx?.transitions || []).map((tr) => (
                    <option key={tr.id} value={tr.id}>
                      {tr.label}
                    </option>
                  ))}
                </select>
                <select
                  value={audioMode}
                  onChange={(e) => setAudioMode(e.target.value)}
                  className="rounded-md border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-slate-100"
                >
                  <option value="fraymus-band">Fraymus-Band Groove</option>
                  <option value="ace-step">ACE-Step 1.5 Score</option>
                  <option value="diegetic-only">Diegetic Foley Only</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-300 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cinemascope}
                  onChange={(e) => setCinemascope(e.target.checked)}
                  className="rounded border-slate-600"
                />
                2.39:1 Cinemascope Anamorphic Matte (16:9)
              </label>
            </div>

            <div className="md:col-span-2 space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Director Concept</label>
              <Textarea
                value={concept}
                onChange={(e) => setConcept(e.target.value)}
                className="min-h-[62px] bg-slate-900 border-slate-700 text-slate-100 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={handleCreateSequence}
              disabled={creating}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs gap-1.5"
            >
              {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              Draft Cast-Locked Sequence (10-Block Prompts)
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const next = !showConverging;
                setShowConverging(next);
                if (next && !convResult) handleCompileConvergingScript();
              }}
              className="border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10 text-xs gap-1.5"
            >
              <Layers className="w-3.5 h-3.5" />
              {showConverging ? "Hide Signal 120s Dual-Vector Compiler" : "Signal 120s Dual-Vector Script (v9.8.0)"}
            </Button>
          </div>

          {showConverging && (
            <div className="rounded-lg border border-cyan-500/30 bg-slate-900/80 p-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-cyan-300">
                    Converging Dual-Vector 120.0s Montage Compiler (&ldquo;Signal&rdquo; Architecture)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Accelerating cadence (12s&rarr;10s&rarr;8s&rarr;6s&rarr;4s&rarr;3s&rarr;2s&rarr;30s Meeting = 120.0s) · Strict LEFT&rarr;RIGHT vs RIGHT&rarr;LEFT lock · V2V slot at 0:18–0:24
                  </div>
                </div>
                {convResult?.markdown_script && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard?.writeText(convResult.markdown_script);
                      toast.success("Copied full 120s Converging Cinema Script (.md)");
                    }}
                    className="h-7 text-[11px] border-cyan-500/40 text-cyan-200 gap-1"
                  >
                    <Copy className="w-3 h-3" /> Copy Full 120s Script
                  </Button>
                )}
              </div>

              <div className="grid gap-2 md:grid-cols-4">
                <Input
                  value={convTitle}
                  onChange={(e) => setConvTitle(e.target.value)}
                  placeholder="Title (Signal)"
                  className="h-8 bg-slate-950 border-slate-700 text-xs text-slate-100"
                />
                <Input
                  value={convActorA}
                  onChange={(e) => setConvActorA(e.target.value)}
                  placeholder="Actor A (LEFT->RIGHT)"
                  className="h-8 bg-slate-950 border-slate-700 text-xs text-slate-100"
                />
                <Input
                  value={convActorB}
                  onChange={(e) => setConvActorB(e.target.value)}
                  placeholder="Actor B (RIGHT->LEFT)"
                  className="h-8 bg-slate-950 border-slate-700 text-xs text-slate-100"
                />
                <Button
                  size="sm"
                  onClick={handleCompileConvergingScript}
                  disabled={convLoading}
                  className="h-8 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs gap-1"
                >
                  {convLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  Compile 120.0s Script
                </Button>
              </div>

              {convResult && (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                    <Badge variant="outline" className="border-cyan-400/40 text-cyan-300">
                      {convResult.shot_count} Shots · {convResult.total_duration_sec}.0s
                    </Badge>
                    <Badge variant="outline" className="border-amber-400/40 text-amber-300">
                      {convResult.actors?.actor_a?.name}: {convResult.actors?.actor_a?.direction}
                    </Badge>
                    <Badge variant="outline" className="border-violet-400/40 text-violet-300">
                      {convResult.actors?.actor_b?.name}: {convResult.actors?.actor_b?.direction}
                    </Badge>
                    <Badge variant="outline" className="border-emerald-400/40 text-emerald-300">
                      V2V Shot 2: {convResult.v2v_continuation?.gen_b}
                    </Badge>
                  </div>
                  <div className="font-mono text-[11px] bg-slate-950/90 p-2.5 rounded border border-slate-800 max-h-[280px] overflow-y-auto whitespace-pre-wrap text-slate-200">
                    {convResult.markdown_script}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ================================================= ACTIVE SEQUENCE NLE TIMELINE & MASTER DECK */}
      {activeSeq && (
        <Card className="border-emerald-500/30 bg-slate-950/95 text-slate-100">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2 text-emerald-300">
                  <Film className="w-4 h-4" />
                  {activeSeq.title}
                </CardTitle>
                <CardDescription className="text-xs text-slate-400 flex flex-wrap items-center gap-2 mt-1">
                  <span>{activeSeq.shots?.length || 0} shots</span>
                  <span>·</span>
                  <span>{activeSeq.aspect}</span>
                  <span>·</span>
                  <span>{activeSeq.look_name}</span>
                  <span>·</span>
                  <span className="text-amber-300">{activeSeq.audio_mode}</span>
                  {activeSeq.locks?.character_sheet_name && (
                    <Badge variant="outline" className="border-amber-500/40 text-amber-300 text-[10px]">
                      Cast: {activeSeq.locks.character_sheet_name}
                    </Badge>
                  )}
                  {activeSeq.locks?.location_sheet_name && (
                    <Badge variant="outline" className="border-cyan-500/40 text-cyan-300 text-[10px]">
                      World: {activeSeq.locks.location_sheet_name}
                    </Badge>
                  )}
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={qualityTier}
                  onChange={(e) => setQualityTier(e.target.value)}
                  className="h-8 rounded border border-slate-700 bg-slate-900 px-2 text-[11px] text-slate-200"
                >
                  <option value="master-hd">Master HD</option>
                  <option value="draft-480p">Draft 480p (Fast)</option>
                </select>
                <select
                  value={finishId}
                  onChange={(e) => setFinishId(e.target.value)}
                  className="h-8 rounded border border-slate-700 bg-slate-900 px-2 text-[11px] text-amber-200"
                >
                  {(ctx?.finish_filters || [{ id: "35mm-kodak-halation", name: "35mm Kodak Halation" }]).map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-1 text-[11px] text-cyan-200 cursor-pointer px-1">
                  <input
                    type="checkbox"
                    checked={beatSync}
                    onChange={(e) => setBeatSync(e.target.checked)}
                    className="rounded border-slate-600"
                  />
                  Beat-Sync
                </label>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleNleAction("add")}
                  disabled={mutatingNle || assembling || (activeSeq.shots?.length || 0) >= 8}
                  className="border-amber-500/40 text-amber-300 hover:bg-amber-500/10 text-xs gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Shot
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleAssembleCut(false)}
                  disabled={assembling || Boolean(renderingShotKey)}
                  className="border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10 text-xs gap-1.5"
                >
                  {assembling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Box className="w-3.5 h-3.5" />}
                  Fast Previz Cut (-14 LUFS)
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleAssembleCut(true)}
                  disabled={assembling || Boolean(renderingShotKey)}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs gap-1.5"
                >
                  {assembling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Clapperboard className="w-3.5 h-3.5" />}
                  Render All &amp; Assemble Director&apos;s Cut (-14 LUFS)
                </Button>
              </div>
            </div>

            {(assembling || Boolean(renderingShotKey) || progressMsg) && (
              <div className="mt-2 rounded-md border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs flex items-center justify-between gap-3">
                <span className="text-cyan-300 font-mono truncate">{progressMsg || "Working..."}</span>
                {progressPct > 0 && <span className="text-emerald-300 font-mono shrink-0">{progressPct}%</span>}
              </div>
            )}
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Mastered Director's Cut Video Player + Ed25519 Cinema Provenance Seal */}
            {activeSeq.master_video_url && (
              <div className="rounded-xl border border-emerald-500/40 bg-slate-900/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-emerald-500 text-slate-950 font-bold text-[10px]">
                      MASTER DIRECTOR&apos;S CUT
                    </Badge>
                    {activeSeq.master_meta && (
                      <span className="text-xs font-mono text-slate-300">
                        {activeSeq.master_meta.resolution} · {activeSeq.master_meta.duration_sec}s ·{" "}
                        {activeSeq.master_meta.integrated_lufs} LUFS
                        {activeSeq.master_meta.cinemascope ? " · 2.39:1 Scope" : ""}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <a
                      href={activeSeq.master_video_url}
                      download
                      className="inline-flex items-center gap-1 text-xs text-emerald-300 hover:underline"
                    >
                      <Download className="w-3.5 h-3.5" /> Master MP4
                    </a>
                    {activeSeq.edl_url && (
                      <a
                        href={activeSeq.edl_url}
                        download
                        className="inline-flex items-center gap-1 text-xs text-amber-300 hover:underline"
                      >
                        <FileJson className="w-3.5 h-3.5" /> Director EDL JSON
                      </a>
                    )}
                  </div>
                </div>

                <video
                  key={activeSeq.master_video_url}
                  src={activeSeq.master_video_url}
                  controls
                  className="w-full max-h-[380px] rounded-lg bg-black border border-slate-800"
                />

                {/* Cryptographic Ed25519 Cinema Provenance & GlyphSmith Invisible Seal Strip */}
                {activeSeq.provenance && (
                  <div className="rounded-lg border border-indigo-500/35 bg-slate-950/90 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-indigo-300">
                          <ShieldCheck className="w-3.5 h-3.5" /> Ed25519 Cinema Provenance Seal
                        </span>
                        <Badge variant="outline" className="border-indigo-400/40 text-indigo-200 font-mono text-[10px]">
                          {activeSeq.provenance.fx_id}
                        </Badge>
                        {sealCheck?.ok && (
                          <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 text-[10px]">
                            ✓ SHA-256 Match · Ed25519 Valid · GlyphSmith Valid
                          </Badge>
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 truncate">
                        MP4 SHA-256: {activeSeq.provenance.sha256_mp4?.slice(0, 32)}… · Sig:{" "}
                        {activeSeq.provenance.signature_hex?.slice(0, 20)}…
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleCopyStegoCaption}
                        className="h-7 px-2.5 text-[11px] border-amber-500/40 text-amber-300 hover:bg-amber-500/10 gap-1"
                      >
                        <Copy className="w-3 h-3" /> Copy GlyphSmith Stego Caption
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={verifyingSeal}
                        onClick={handleVerifySeal}
                        className="h-7 px-2.5 text-[11px] border-indigo-400/40 text-indigo-200 hover:bg-indigo-500/15 gap-1"
                      >
                        {verifyingSeal ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <ShieldCheck className="w-3 h-3" />
                        )}
                        Verify MP4 &amp; Ed25519 Seal
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Multi-Shot NLE Timeline Strip */}
            <div className="grid gap-4 md:grid-cols-3">
              {(activeSeq.shots || []).map((shot, idx) => {
                const mode =
                  shotViewMode[shot.index] ||
                  (shot.wan22_video_url
                    ? "wan22"
                    : shot.dual_sweep_video_url
                    ? "dual"
                    : shot.live_image_url
                    ? "live"
                    : "blender");
                const isBusy = renderingShotKey.startsWith(`${shot.index}:`);
                const isEditing = editingShotIdx === shot.index;

                return (
                  <div
                    key={`${shot.index}-${shot.label}`}
                    className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      {/* Top Shot Header + NLE Controls */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-100 truncate">{shot.label}</div>
                          <div className="text-[11px] text-slate-400 font-mono truncate">
                            {shot.scene_name} · {shot.lens_mm}mm · {shot.duration_sec}s
                          </div>
                        </div>
                        <Badge
                          variant="outline"
                          className={
                            shot.status === "wan22_ready"
                              ? "border-purple-400/50 text-purple-300 text-[10px]"
                              : shot.status === "dual_ready"
                              ? "border-amber-400/50 text-amber-300 text-[10px]"
                              : shot.status === "live_ready"
                              ? "border-emerald-400/50 text-emerald-300 text-[10px]"
                              : shot.status === "previz_ready"
                              ? "border-cyan-400/50 text-cyan-300 text-[10px]"
                              : "border-slate-700 text-slate-400 text-[10px]"
                          }
                        >
                          {shot.status}
                        </Badge>
                      </div>

                      {/* NLE Mini Toolbar: Move Left/Right, Edit, Clone, Delete */}
                      <div className="flex items-center justify-between gap-1 border-y border-slate-800/80 py-1">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            title="Move Shot Left"
                            disabled={idx === 0 || mutatingNle}
                            onClick={() => handleNleAction("move", shot.index, { direction: "left" })}
                            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-100 disabled:opacity-30"
                          >
                            <ArrowLeft className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            title="Move Shot Right"
                            disabled={idx === activeSeq.shots.length - 1 || mutatingNle}
                            onClick={() => handleNleAction("move", shot.index, { direction: "right" })}
                            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-100 disabled:opacity-30"
                          >
                            <ArrowRight className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            title="Edit Shot Camera / Narration"
                            onClick={() => (isEditing ? setEditingShotIdx(null) : startEditShot(shot))}
                            className={`px-1.5 py-0.5 rounded text-[10px] inline-flex items-center gap-1 ${
                              isEditing
                                ? "bg-amber-500/20 text-amber-300"
                                : "hover:bg-slate-800 text-slate-300"
                            }`}
                          >
                            <Edit3 className="w-3 h-3" /> Edit
                          </button>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            title="Duplicate Shot"
                            disabled={mutatingNle || activeSeq.shots.length >= 8}
                            onClick={() => handleNleAction("duplicate", shot.index)}
                            className="px-1.5 py-0.5 rounded text-[10px] hover:bg-slate-800 text-slate-400 hover:text-slate-200 disabled:opacity-30"
                          >
                            Clone
                          </button>
                          <button
                            type="button"
                            title="Remove Shot"
                            disabled={mutatingNle || activeSeq.shots.length <= 2}
                            onClick={() => handleNleAction("delete", shot.index)}
                            className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 disabled:opacity-30"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {/* Inline Shot Editor Drawer */}
                      {isEditing && (
                        <div className="rounded-lg border border-amber-500/35 bg-slate-950 p-2.5 space-y-2 text-[11px]">
                          <Input
                            value={editDraft.label || ""}
                            onChange={(e) => setEditDraft((d) => ({ ...d, label: e.target.value }))}
                            placeholder="Shot label"
                            className="h-7 bg-slate-900 border-slate-700 text-xs text-slate-100"
                          />
                          <div className="grid grid-cols-2 gap-1.5">
                            <select
                              value={editDraft.scene_id || "podcast-studio"}
                              onChange={(e) => setEditDraft((d) => ({ ...d, scene_id: e.target.value }))}
                              className="rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-100"
                            >
                              {(ctx?.scenes || []).map((sc) => (
                                <option key={sc.id} value={sc.id}>
                                  {sc.name}
                                </option>
                              ))}
                            </select>
                            <select
                              value={editDraft.camera_rig || "handheld-walkthrough"}
                              onChange={(e) => setEditDraft((d) => ({ ...d, camera_rig: e.target.value }))}
                              className="rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-100"
                            >
                              {(ctx?.camera_rigs || []).map((rg) => (
                                <option key={rg.id} value={rg.id}>
                                  {rg.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            <select
                              value={editDraft.lens_mm || 35}
                              onChange={(e) => setEditDraft((d) => ({ ...d, lens_mm: Number(e.target.value) }))}
                              className="rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-100"
                            >
                              {[24, 28, 35, 50, 85, 135].map((mm) => (
                                <option key={mm} value={mm}>
                                  {mm}mm
                                </option>
                              ))}
                            </select>
                            <select
                              value={editDraft.duration_sec || 3}
                              onChange={(e) => setEditDraft((d) => ({ ...d, duration_sec: Number(e.target.value) }))}
                              className="rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-100"
                            >
                              {[2, 3, 4, 5, 6].map((sec) => (
                                <option key={sec} value={sec}>
                                  {sec}s
                                </option>
                              ))}
                            </select>
                            <select
                              value={editDraft.motion || "push-in"}
                              onChange={(e) => setEditDraft((d) => ({ ...d, motion: e.target.value }))}
                              className="rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-100"
                            >
                              {(ctx?.motions || []).map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <Textarea
                            value={editDraft.narration || ""}
                            onChange={(e) => setEditDraft((d) => ({ ...d, narration: e.target.value }))}
                            placeholder="Narration beat..."
                            className="min-h-[48px] bg-slate-900 border-slate-700 text-[11px] text-slate-100"
                          />
                          <div className="flex justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setEditingShotIdx(null)}
                              className="h-6 px-2 text-[10px] text-slate-400"
                            >
                              Cancel
                            </Button>
                            <Button
                              size="sm"
                              disabled={mutatingNle}
                              onClick={() => handleNleAction("update", shot.index, { patch: editDraft })}
                              className="h-6 px-2.5 text-[10px] bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold"
                            >
                              Save &amp; Recompile
                            </Button>
                          </div>
                        </div>
                      )}

                      {shot.phone_session_id && (
                        <Badge variant="outline" className="border-sky-400/50 text-sky-300 text-[10px] gap-1">
                          <Smartphone className="w-3 h-3" /> Phone-Cam Track: {shot.phone_session_id}
                        </Badge>
                      )}

                      {/* Media Preview Box */}
                      <div className="relative rounded-lg overflow-hidden bg-slate-950 border border-slate-800 aspect-video flex items-center justify-center">
                        {mode === "wan22" && shot.wan22_video_url ? (
                          <video src={shot.wan22_video_url} controls muted className="w-full h-full object-cover" />
                        ) : mode === "dual" && shot.dual_sweep_video_url ? (
                          <video src={shot.dual_sweep_video_url} controls muted className="w-full h-full object-cover" />
                        ) : mode === "live" && shot.live_image_url ? (
                          <img src={shot.live_image_url} alt={shot.label} className="w-full h-full object-cover" />
                        ) : shot.previz_video_url ? (
                          <video src={shot.previz_video_url} controls muted className="w-full h-full object-cover" />
                        ) : shot.keyframe_url ? (
                          <img src={shot.keyframe_url} alt={shot.label} className="w-full h-full object-cover" />
                        ) : (
                          <div className="text-center px-3 space-y-1">
                            <Box className="w-5 h-5 mx-auto text-slate-600" />
                            <div className="text-[11px] text-slate-500">Ready for Blender 5.3 + RTX</div>
                          </div>
                        )}
                      </div>

                      {/* Preview Layer Switcher */}
                      {(shot.previz_video_url || shot.live_image_url || shot.dual_sweep_video_url || shot.wan22_video_url) && (
                        <div className="flex flex-wrap items-center gap-1 text-[10px]">
                          {shot.previz_video_url && (
                            <button
                              type="button"
                              onClick={() => setShotViewMode((p) => ({ ...p, [shot.index]: "blender" }))}
                              className={`px-2 py-0.5 rounded border ${
                                mode === "blender"
                                  ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                                  : "border-slate-700 text-slate-400"
                              }`}
                            >
                              Blender 3D
                            </button>
                          )}
                          {shot.live_image_url && (
                            <button
                              type="button"
                              onClick={() => setShotViewMode((p) => ({ ...p, [shot.index]: "live" }))}
                              className={`px-2 py-0.5 rounded border ${
                                mode === "live"
                                  ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                                  : "border-slate-700 text-slate-400"
                              }`}
                            >
                              RTX Live
                            </button>
                          )}
                          {shot.dual_sweep_video_url && (
                            <button
                              type="button"
                              onClick={() => setShotViewMode((p) => ({ ...p, [shot.index]: "dual" }))}
                              className={`px-2 py-0.5 rounded border ${
                                mode === "dual"
                                  ? "border-amber-400 bg-amber-500/20 text-amber-200"
                                  : "border-slate-700 text-slate-400"
                              }`}
                            >
                              Start→End
                            </button>
                          )}
                          {shot.wan22_video_url && (
                            <button
                              type="button"
                              onClick={() => setShotViewMode((p) => ({ ...p, [shot.index]: "wan22" }))}
                              className={`px-2 py-0.5 rounded border ${
                                mode === "wan22"
                                  ? "border-purple-400 bg-purple-500/20 text-purple-200"
                                  : "border-slate-700 text-slate-400"
                              }`}
                            >
                              Wan 2.2
                            </button>
                          )}
                        </div>
                      )}

                      <p className="text-xs text-slate-300 italic">&ldquo;{shot.narration}&rdquo;</p>

                      {/* Collapsible 10-Block Director Prompt */}
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedPrompt((p) => ({ ...p, [shot.index]: !p[shot.index] }))
                        }
                        className="text-[11px] text-amber-300/90 hover:underline flex items-center gap-1"
                      >
                        <Layers className="w-3 h-3" />
                        {expandedPrompt[shot.index] ? "Hide" : "Inspect"} 10-Block Director Prompt
                      </button>
                      {expandedPrompt[shot.index] && (
                        <pre className="text-[10px] leading-relaxed bg-slate-950 border border-slate-800 rounded p-2 max-h-40 overflow-y-auto whitespace-pre-wrap text-slate-300 font-mono">
                          {shot.ten_block_prompt}
                        </pre>
                      )}
                    </div>

                    {/* Per-Shot Render Buttons (4-mode Cinema Deck) */}
                    <div className="grid grid-cols-4 gap-1 pt-1">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isBusy || assembling}
                        onClick={() => handleRenderShot(shot.index, "blender-previz", false)}
                        className="h-7 px-1 text-[10px] border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10"
                      >
                        {renderingShotKey === `${shot.index}:blender-previz:std` ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          "Blender"
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isBusy || assembling}
                        onClick={() => handleRenderShot(shot.index, "full-shot", false)}
                        className="h-7 px-1 text-[10px] border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10"
                      >
                        {renderingShotKey === `${shot.index}:full-shot:std` ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          "RTX Live"
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isBusy || assembling}
                        onClick={() => handleRenderShot(shot.index, "dual-anchor", false)}
                        className="h-7 px-1 text-[10px] border-amber-500/40 text-amber-300 hover:bg-amber-500/10"
                      >
                        {renderingShotKey === `${shot.index}:dual-anchor:std` ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          "Start→End"
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isBusy || assembling}
                        onClick={() => handleRenderShot(shot.index, "rtx-live-action", true)}
                        className="h-7 px-1 text-[10px] border-purple-500/40 text-purple-300 hover:bg-purple-500/10"
                      >
                        {renderingShotKey === `${shot.index}:rtx-live-action:wan` ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          "Wan 2.2"
                        )}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ================================================= SAVED SEQUENCES VAULT */}
      {(ctx?.sequences || []).length > 0 && (
        <Card className="border-slate-800 bg-slate-950/90 text-slate-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-slate-200">
              <Music2 className="w-4 h-4 text-amber-400" />
              Saved Cinema Sequences ({ctx.sequences.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2.5 md:grid-cols-3">
              {ctx.sequences.map((seq) => (
                <div
                  key={seq.id}
                  onClick={() => setActiveSeq(seq)}
                  className={`cursor-pointer rounded-lg border p-2.5 transition-colors ${
                    activeSeq?.id === seq.id
                      ? "border-emerald-400 bg-emerald-500/10"
                      : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100 truncate">{seq.title}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {seq.shots?.length || 0} shots · {seq.aspect} · {seq.status}
                        {seq.provenance?.verified ? " · Ed25519" : ""}
                      </div>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6 text-slate-400 hover:text-rose-400"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteSequence(seq.id);
                      }}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
