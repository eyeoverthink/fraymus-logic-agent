import { useEffect, useState } from "react";
import {
  ArrowRightLeft,
  Download,
  FileJson,
  Film,
  Loader2,
  Plus,
  Radio,
  ShieldCheck,
  Sparkles,
  Trash2,
  Tv,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

function StagePreview({ layout, camUrls, camA, camB, graphics, isProgram }) {
  const urlA = camUrls[(camA || 1) - 1] || camUrls[0] || "";
  const urlB = camUrls[(camB || 2) - 1] || camUrls[1] || urlA;

  return (
    <div
      className={`relative aspect-video w-full overflow-hidden rounded-lg bg-black border-2 ${
        isProgram ? "border-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.25)]" : "border-emerald-500/80"
      }`}
    >
      {layout === "side-by-side" ? (
        <div className="grid grid-cols-2 w-full h-full gap-0.5 bg-sky-500">
          {urlA ? <video src={urlA} muted autoPlay loop playsInline className="w-full h-full object-cover" /> : <div className="bg-slate-900" />}
          {urlB ? <video src={urlB} muted autoPlay loop playsInline className="w-full h-full object-cover" /> : <div className="bg-slate-950" />}
        </div>
      ) : layout === "quad-multiview" ? (
        <div className="grid grid-cols-2 grid-rows-2 w-full h-full gap-0.5 bg-slate-800">
          {[0, 1, 2, 3].map((i) =>
            camUrls[i] ? (
              <video key={i} src={camUrls[i]} muted autoPlay loop playsInline className="w-full h-full object-cover" />
            ) : (
              <div key={i} className="bg-slate-900 flex items-center justify-center text-[10px] text-slate-500 font-mono">
                CAM {i + 1}
              </div>
            )
          )}
        </div>
      ) : (
        <>
          {urlA ? (
            <video src={urlA} muted autoPlay loop playsInline className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">No Video Assigned</div>
          )}
          {layout === "host-pip" && urlB && (
            <div className="absolute right-3 bottom-14 w-[30%] aspect-video rounded border-2 border-cyan-400 overflow-hidden bg-black shadow-lg">
              <video src={urlB} muted autoPlay loop playsInline className="w-full h-full object-cover" />
            </div>
          )}
          {layout === "over-shoulder-box" && urlB && (
            <div className="absolute right-3 top-4 w-[33%] aspect-video rounded border-2 border-amber-400 overflow-hidden bg-black shadow-lg">
              <video src={urlB} muted autoPlay loop playsInline className="w-full h-full object-cover" />
            </div>
          )}
        </>
      )}

      {/* Broadcast Graphics Overlay on PGM */}
      {isProgram && (
        <>
          <div className="absolute top-2 left-2 flex items-center gap-1.5 text-[10px] font-bold">
            <span className="rounded bg-rose-600/95 px-2 py-0.5 text-white tracking-wider">{graphics.live_badge}</span>
            <span className="rounded bg-slate-950/85 px-2 py-0.5 text-sky-300 font-mono">{graphics.network_bug}</span>
          </div>

          {graphics.show_chyron && (
            <div className="absolute left-2.5 bottom-8 max-w-[78%] rounded bg-slate-950/85 border-l-4 border-emerald-400 px-2.5 py-1.5 backdrop-blur-xs">
              <div className="text-[11px] font-bold text-white leading-tight truncate">{graphics.chyron_headline}</div>
              {graphics.chyron_subline && (
                <div className="text-[9px] text-slate-300 leading-tight truncate">{graphics.chyron_subline}</div>
              )}
            </div>
          )}

          {graphics.show_ticker && graphics.ticker_text && (
            <div className="absolute inset-x-0 bottom-0 bg-slate-950/92 border-t border-amber-400/90 px-2 py-1 text-[9px] font-semibold text-amber-200 truncate">
              {graphics.ticker_text}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function VirtualSwitcherPanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("FRAYMUS Sovereign Live Studio Broadcast");
  const [camUrls, setCamUrls] = useState(["", "", "", ""]);
  const [pvwCam, setPvwCam] = useState(2);
  const [pvwLayout, setPvwLayout] = useState("host-pip");
  const [pgmCam, setPgmCam] = useState(1);
  const [pgmCamB, setPgmCamB] = useState(2);
  const [pgmLayout, setPgmLayout] = useState("host-pip");

  const [liveBadge, setLiveBadge] = useState("LIVE STUDIO");
  const [networkBug, setNetworkBug] = useState("FRAYMUS TV · v4.3");
  const [chyronHeadline, setChyronHeadline] = useState("VAUGHN SCOTT · EXECUTIVE DIRECTOR");
  const [chyronSubline, setChyronSubline] = useState("Live 137-Part Blender 5.3 Turbofan Launch & Multi-Cam Control Room");
  const [tickerText, setTickerText] = useState(
    "BREAKING: FRAYMUS v4.3 OBS-FREE MULTI-CAM VIRTUAL SET BROADCAST  •  100% LOCAL BLENDER 5.3 + RTX + EBU R128  •  ED25519 VERIFIED PROVENANCE"
  );
  const [showChyron, setShowChyron] = useState(true);
  const [showTicker, setShowTicker] = useState(true);
  const [audioSourceUrl, setAudioSourceUrl] = useState("");
  const [cues, setCues] = useState([]);

  const [recording, setRecording] = useState(false);
  const [activeRec, setActiveRec] = useState(null);

  async function loadContext() {
    try {
      const data = await api.getVirtualSwitcherContext();
      setCtx(data);
      const vids = data.available_videos || [];
      if (vids.length > 0) {
        // Auto-route cached RTX Wan 2.2 Neural Moving Digital Twin straight to CAM 2 (Host PiP Camera!)
        const cam1 = vids.find((v) => !v.filename.startsWith("twin_neural_"))?.url || vids[0]?.url || "";
        const cam2 = data.neural_twin_loop_url || vids[1 % vids.length]?.url || cam1;
        const rest = vids.filter((v) => v.url !== cam1 && v.url !== cam2);
        const cam3 = rest[0]?.url || vids[2 % vids.length]?.url || cam1;
        const cam4 = rest[1]?.url || vids[3 % vids.length]?.url || cam2;
        setCamUrls([cam1, cam2, cam3, cam4]);
      }
      const bestAudio =
        (data.available_audio || []).find((a) => a.filename.includes("_master_stereo")) ||
        (data.available_audio || [])[0];
      if (bestAudio) setAudioSourceUrl(bestAudio.url);
      setCues(data.default_cues || []);
      if (!activeRec && data.recordings?.[0]) setActiveRec(data.recordings[0]);
    } catch (err) {
      toast.error(err?.message || "Failed to load Virtual Broadcast Switcher");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadContext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleCutToProgram() {
    setPgmCam(pvwCam);
    setPgmCamB(pvwCam === 1 ? 2 : 1);
    setPgmLayout(pvwLayout);
    toast.success(`CUT TO PGM: CAM ${pvwCam} (${pvwLayout})`);
  }

  function handleAppendCurrentCue() {
    const nextIdx = cues.length + 1;
    setCues((prev) => [
      ...prev,
      {
        id: `cue_${Date.now()}`,
        layout: pgmLayout,
        cam_a: pgmCam,
        cam_b: pgmCamB,
        duration_sec: 3,
        label: `Live Take #${nextIdx} (${pgmLayout})`,
      },
    ]);
    toast.success(`Logged PGM Take #${nextIdx} into Broadcast Rundown`);
  }

  function handleRemoveCue(idx) {
    setCues((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleRecordBroadcast() {
    setRecording(true);
    try {
      const res = await api.recordVirtualBroadcast({
        title: title.trim() || "FRAYMUS Sovereign Live Studio Broadcast",
        cameras: camUrls,
        cues,
        live_badge: liveBadge.trim(),
        network_bug: networkBug.trim(),
        chyron_headline: chyronHeadline.trim(),
        chyron_subline: chyronSubline.trim(),
        ticker_text: tickerText.trim(),
        show_chyron: showChyron,
        show_ticker: showTicker,
        audio_source_url: audioSourceUrl,
      });
      setActiveRec(res.recording);
      setCtx((prev) =>
        prev
          ? {
              ...prev,
              recordings: [res.recording, ...(prev.recordings || []).filter((r) => r.id !== res.recording.id)],
            }
          : prev
      );
      toast.success(
        `Recorded ${res.recording.cue_count}-cue Broadcast Program MP4 (${res.recording.duration_sec}s · ${res.recording.measured_lufs} LUFS)!`
      );
    } catch (err) {
      toast.error(err?.message || "Broadcast recording failed");
    } finally {
      setRecording(false);
    }
  }

  async function handleDeleteRecording(id) {
    try {
      await api.deleteBroadcastRecording(id);
      const rem = (ctx?.recordings || []).filter((r) => r.id !== id);
      setCtx((prev) => (prev ? { ...prev, recordings: rem } : prev));
      if (activeRec?.id === id) setActiveRec(rem[0] || null);
      toast.success("Deleted broadcast recording");
    } catch (err) {
      toast.error(err?.message || "Delete failed");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-muted-foreground gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading FRAYMUS v4.3 Live Virtual Broadcast Switcher...
      </div>
    );
  }

  const graphics = {
    live_badge: liveBadge,
    network_bug: networkBug,
    chyron_headline: chyronHeadline,
    chyron_subline: chyronSubline,
    ticker_text: tickerText,
    show_chyron: showChyron,
    show_ticker: showTicker,
  };

  return (
    <div className="space-y-5">
      {/* ================================================= LIVE TELEVISION CONTROL ROOM (PVW / PGM) */}
      <Card className="border-rose-500/40 bg-slate-950/95 text-slate-100">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2 text-rose-300">
                <Radio className="w-4 h-4" />
                FRAYMUS v4.3 · Multi-Camera Virtual Set Broadcast Switcher &amp; Live Chyron Studio
              </CardTitle>
              <CardDescription className="text-xs text-slate-400 mt-0.5">
                OBS-free local vision mixer (`$0.00`): route 4 camera feeds into Dual PVW/PGM monitors, switch across Full / Host PiP / 50-50 Split / 2×2 Quad / OTS layouts, burn broadcast lower-third chyrons + scrolling ticker, and record `-14 LUFS` Program MP4 + Switching EDL.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge className="bg-rose-500 text-white font-bold text-[10px]">v4.3 VISION MIXER</Badge>
              <Badge variant="outline" className="border-emerald-400/40 text-emerald-300 text-[10px]">
                4-CAM TALLY
              </Badge>
              <Badge variant="outline" className="border-amber-400/40 text-amber-300 text-[10px]">
                CHYRONS + TICKER
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Dual Monitor Bank: PVW (Green) & PGM (Red ON AIR) */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-emerald-400 font-mono">● PVW · PREVIEW BUS (NEXT)</span>
                <span className="text-[11px] text-slate-400 font-mono">
                  CAM {pvwCam} · {pvwLayout}
                </span>
              </div>
              <StagePreview
                layout={pvwLayout}
                camUrls={camUrls}
                camA={pvwCam}
                camB={pvwCam === 1 ? 2 : 1}
                graphics={graphics}
                isProgram={false}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-rose-400 font-mono">● PGM · PROGRAM OUTPUT (ON AIR)</span>
                <span className="text-[11px] text-slate-400 font-mono">
                  CAM {pgmCam} · {pgmLayout}
                </span>
              </div>
              <StagePreview
                layout={pgmLayout}
                camUrls={camUrls}
                camA={pgmCam}
                camB={pgmCamB}
                graphics={graphics}
                isProgram={true}
              />
            </div>
          </div>

          {/* Switching Bus Bar */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(ctx?.layouts || []).map((l) => (
                <Button
                  key={l.id}
                  type="button"
                  size="sm"
                  variant={pvwLayout === l.id ? "default" : "outline"}
                  onClick={() => {
                    setPvwLayout(l.id);
                    setPgmLayout(l.id);
                  }}
                  className={`h-7 text-[11px] ${
                    pvwLayout === l.id
                      ? "bg-amber-400 text-slate-950 hover:bg-amber-300 font-bold"
                      : "border-slate-700 text-slate-300"
                  }`}
                >
                  {l.badge}
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={handleCutToProgram}
                className="h-8 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs gap-1.5"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" /> CUT PVW → PGM
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleAppendCurrentCue}
                className="h-8 border-emerald-500/50 text-emerald-300 text-xs gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Log Cut to Rundown
              </Button>
            </div>
          </div>

          {/* 4-Camera Multiview Tally Strip */}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => {
              const camNum = i + 1;
              const isOnAir = pgmCam === camNum;
              const isNext = pvwCam === camNum;
              return (
                <div
                  key={camNum}
                  onClick={() => setPvwCam(camNum)}
                  className={`cursor-pointer rounded-xl border p-2 space-y-1.5 transition-colors ${
                    isOnAir
                      ? "border-rose-500 bg-rose-950/20"
                      : isNext
                        ? "border-emerald-400 bg-emerald-950/20"
                        : "border-slate-800 bg-slate-900/70 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold font-mono text-slate-100">CAM {camNum}</span>
                    {isOnAir ? (
                      <Badge className="bg-rose-600 text-white text-[9px] px-1.5 py-0">ON AIR</Badge>
                    ) : isNext ? (
                      <Badge className="bg-emerald-500 text-slate-950 text-[9px] px-1.5 py-0">NEXT</Badge>
                    ) : (
                      <span className="text-[10px] text-slate-500">STANDBY</span>
                    )}
                  </div>
                  <div className="aspect-video rounded bg-black overflow-hidden">
                    {camUrls[i] ? (
                      <video src={camUrls[i]} muted playsInline preload="metadata" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-500">
                        Slate Bars
                      </div>
                    )}
                  </div>
                  <select
                    value={camUrls[i]}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCamUrls((prev) => prev.map((u, idx) => (idx === i ? val : u)));
                    }}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-200"
                  >
                    <option value="">Built-In Broadcast Slate</option>
                    {(ctx?.available_videos || []).map((v) => (
                      <option key={v.url} value={v.url}>
                        {v.filename}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>

          {/* Chyron Graphics + Audio Bus + Cue Rundown */}
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-2.5">
              <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <Tv className="w-3.5 h-3.5" /> Broadcast Chyrons, LIVE Bug &amp; Ticker Crawl
              </div>
              <div className="grid gap-2 grid-cols-2">
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Broadcast Title"
                  className="h-8 bg-slate-950 border-slate-700 text-xs text-slate-100"
                />
                <Input
                  value={networkBug}
                  onChange={(e) => setNetworkBug(e.target.value)}
                  placeholder="Network Bug"
                  className="h-8 bg-slate-950 border-slate-700 text-xs text-slate-100"
                />
                <Input
                  value={liveBadge}
                  onChange={(e) => setLiveBadge(e.target.value)}
                  placeholder="LIVE Badge"
                  className="h-8 bg-slate-950 border-slate-700 text-xs text-slate-100"
                />
                <select
                  value={audioSourceUrl}
                  onChange={(e) => setAudioSourceUrl(e.target.value)}
                  className="h-8 rounded-md border border-slate-700 bg-slate-950 px-2 text-xs text-slate-100"
                >
                  <option value="">Auto Audio (CAM 1 / Fraymus-Band)</option>
                  {(ctx?.available_audio || []).map((a) => (
                    <option key={a.url} value={a.url}>
                      {a.filename} ({a.size_kb} KB)
                    </option>
                  ))}
                </select>
              </div>
              <Input
                value={chyronHeadline}
                onChange={(e) => setChyronHeadline(e.target.value)}
                placeholder="Lower-Third Headline"
                className="h-8 bg-slate-950 border-slate-700 text-xs text-slate-100"
              />
              <Input
                value={chyronSubline}
                onChange={(e) => setChyronSubline(e.target.value)}
                placeholder="Lower-Third Subtitle"
                className="h-8 bg-slate-950 border-slate-700 text-xs text-slate-100"
              />
              <Input
                value={tickerText}
                onChange={(e) => setTickerText(e.target.value)}
                placeholder="Scrolling Bottom Ticker"
                className="h-8 bg-slate-950 border-slate-700 text-xs text-slate-100"
              />
              <div className="flex items-center gap-4 text-xs text-slate-300 pt-0.5">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={showChyron} onChange={(e) => setShowChyron(e.target.checked)} />
                  Burn Lower-Third Chyron
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={showTicker} onChange={(e) => setShowTicker(e.target.checked)} />
                  Burn Scrolling Ticker Crawl
                </label>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5" /> Multi-Cue Switching Rundown ({cues.length} cues)
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    Total {cues.reduce((a, c) => a + Number(c.duration_sec || 3), 0)}s
                  </span>
                </div>
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {cues.map((cue, idx) => (
                    <div
                      key={cue.id || idx}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/90 px-2.5 py-1.5 text-[11px]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Badge variant="outline" className="text-[9px] font-mono border-cyan-500/40 text-cyan-300">
                          #{idx + 1}
                        </Badge>
                        <span className="font-semibold text-slate-100 truncate">{cue.label}</span>
                        <span className="font-mono text-[10px] text-slate-400 shrink-0">
                          {cue.layout} · CAM {cue.cam_a}
                          {cue.layout !== "program-full" ? `+${cue.cam_b}` : ""} · {cue.duration_sec}s
                        </span>
                      </div>
                      {cues.length > 1 && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-5 w-5 text-slate-500 hover:text-rose-400"
                          onClick={() => handleRemoveCue(idx)}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <Button
                onClick={handleRecordBroadcast}
                disabled={recording}
                className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs gap-2"
              >
                {recording ? <Loader2 className="w-4 h-4 animate-spin" /> : <Radio className="w-4 h-4" />}
                {recording
                  ? "Recording Multi-Cam Broadcast Master MP4..."
                  : "Record Broadcast Program Master MP4 (v4.3)"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ================================================= RECORDED BROADCAST PROGRAM THEATER */}
      {activeRec && (
        <Card className="border-emerald-500/40 bg-slate-950/95 text-slate-100">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2 text-emerald-300">
                  <Film className="w-4 h-4" />
                  Broadcast Program Recorded: {activeRec.title}
                </CardTitle>
                <CardDescription className="text-xs text-slate-400 flex flex-wrap items-center gap-2 mt-1">
                  <Badge className="bg-emerald-500 text-slate-950 font-bold text-[10px]">
                    1280×720 · 30FPS · {activeRec.duration_sec}s · {activeRec.measured_lufs} LUFS
                  </Badge>
                  <Badge variant="outline" className="border-rose-400/50 text-rose-200 text-[10px]">
                    {activeRec.cue_count} LIVE CUES SWITCHED
                  </Badge>
                  <Badge variant="outline" className="border-indigo-400/40 text-indigo-200 font-mono text-[10px]">
                    <ShieldCheck className="w-3 h-3 mr-1" /> GlyphSmith {activeRec.fx_id}
                  </Badge>
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <a
                  href={activeRec.edl_url}
                  download
                  className="inline-flex items-center gap-1 text-amber-300 hover:underline"
                >
                  <FileJson className="w-3.5 h-3.5" /> Switching EDL JSON
                </a>
                <a
                  href={activeRec.video_url}
                  download
                  className="inline-flex items-center gap-1 rounded-md bg-emerald-500 px-3 py-1 text-slate-950 hover:bg-emerald-400 font-bold"
                >
                  <Download className="w-3.5 h-3.5" /> Download Program MP4
                </a>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr] items-start">
              <video
                src={activeRec.video_url}
                poster={activeRec.thumbnail_url}
                controls
                playsInline
                className="w-full aspect-video rounded-xl bg-black border border-slate-800"
              />
              <div className="space-y-3">
                <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2.5 space-y-1.5">
                  <div className="text-[11px] font-semibold text-amber-300">Captured Broadcast Frame (Chyron + PiP)</div>
                  <img
                    src={activeRec.thumbnail_url}
                    alt="Broadcast Thumbnail"
                    className="w-full aspect-video object-cover rounded-lg border border-slate-800"
                  />
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2.5 space-y-1.5">
                  <div className="text-[11px] font-semibold text-cyan-300">Switching EDL Timeline</div>
                  <div className="space-y-1">
                    {(activeRec.edl || []).map((e) => (
                      <div key={e.cue_index} className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                        <span>
                          CUE {e.cue_index} · {e.layout} (CAM {e.cam_a}
                          {e.layout !== "program-full" ? `+${e.cam_b}` : ""})
                        </span>
                        <span className="text-emerald-300">
                          {e.start_sec.toFixed(1)}s → {e.end_sec.toFixed(1)}s
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ================================================= SAVED BROADCAST ARCHIVE */}
      {(ctx?.recordings || []).length > 0 && (
        <Card className="border-slate-800 bg-slate-950/90 text-slate-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-slate-200">
              <Sparkles className="w-4 h-4 text-rose-400" />
              Recorded Broadcast Archive ({ctx.recordings.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2.5 md:grid-cols-3">
              {ctx.recordings.map((r) => (
                <div
                  key={r.id}
                  onClick={() => setActiveRec(r)}
                  className={`cursor-pointer rounded-lg border p-2.5 transition-colors ${
                    activeRec?.id === r.id
                      ? "border-rose-400 bg-rose-500/10"
                      : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100 truncate">{r.title}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {r.cue_count} cues · {r.duration_sec}s · {r.measured_lufs} LUFS
                      </div>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6 text-slate-400 hover:text-rose-400"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteRecording(r.id);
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
