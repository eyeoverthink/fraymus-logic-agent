import { useEffect, useState } from "react";
import {
  BookOpen,
  Copy,
  Download,
  Loader2,
  MapPin,
  Sparkles,
  Trash2,
  UserSquare2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const DEFAULT_CHAR_DESC =
  "charismatic Black man in his 40s with salt-and-pepper goatee and mustache, wearing an olive-grey felt fedora hat, classic dark-rimmed eyeglasses, tailored navy blazer over a subtle plaid collared shirt, dark trousers, and clean dress boots";

export default function WorldBiblePanel({ capabilities }) {
  const styles = capabilities?.sheet_styles || [
    { id: "photoreal-50mm", name: "Photoreal 50mm Live-Action" },
    { id: "editorial-anime", name: "Editorial Anime (Animagine XL 4.0)" },
    { id: "stylized-3d", name: "Stylized 3D Film Character" },
  ];
  const locPresets = capabilities?.location_presets || [
    { id: "tungsten-broadcast-studio", name: "Warm Tungsten Broadcast Studio", description: "" },
    { id: "neon-tokyo-alley", name: "Rain-Slicked Neon Tokyo Alley", description: "" },
    { id: "brutalist-golden-loft", name: "Golden-Hour Brutalist Loft", description: "" },
    { id: "sovereign-command-deck", name: "Sovereign Sci-Fi Command Deck", description: "" },
  ];
  const comfyOnline = Boolean(capabilities?.comfy_gpu?.online);

  const [sheets, setSheets] = useState([]);
  const [twins, setTwins] = useState([]);

  // Character Sheet Form
  const [charName, setCharName] = useState("Vaughn Scott");
  const [charDesc, setCharDesc] = useState(DEFAULT_CHAR_DESC);
  const [charStyle, setCharStyle] = useState("photoreal-50mm");
  const [charTwinId, setCharTwinId] = useState("");
  const [generatingChar, setGeneratingChar] = useState(false);

  // Location Sheet Form
  const [locPresetId, setLocPresetId] = useState("tungsten-broadcast-studio");
  const [locName, setLocName] = useState("Warm Tungsten Broadcast Studio");
  const [locDesc, setLocDesc] = useState("");
  const [locStyle, setLocStyle] = useState("photoreal-50mm");
  const [generatingLoc, setGeneratingLoc] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([api.listWorldSheets(), api.listDigitalTwins().catch(() => ({ items: [] }))])
      .then(([sRes, tRes]) => {
        if (!alive) return;
        setSheets(sRes.items || []);
        const tItems = tRes.items || [];
        setTwins(tItems);
        const studioTwin = tItems.find((t) => t.id === "twin_vaughn_studio") || tItems[0];
        if (studioTwin) setCharTwinId(studioTwin.id);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  async function handleGenerateCharacterSheet() {
    setGeneratingChar(true);
    try {
      const res = await api.generateCharacterSheet({
        name: charName.trim() || "Character",
        description: charDesc.trim() || DEFAULT_CHAR_DESC,
        style_id: charStyle,
        twin_id: charTwinId,
      });
      setSheets(res.items || []);
      toast.success(`Generated 3-Panel 18% Gray Character Sheet "${res.sheet.name}"!`);
    } catch (err) {
      toast.error(err?.message || "Character sheet generation failed");
    } finally {
      setGeneratingChar(false);
    }
  }

  async function handleGenerateLocationSheet() {
    setGeneratingLoc(true);
    try {
      const res = await api.generateLocationSheet({
        name: locName.trim() || "Location Sheet",
        preset_id: locPresetId,
        description: locDesc.trim(),
        style_id: locStyle,
      });
      setSheets(res.items || []);
      toast.success(`Generated 4-Panel 16:9 Location Sheet "${res.sheet.name}"!`);
    } catch (err) {
      toast.error(err?.message || "Location sheet generation failed");
    } finally {
      setGeneratingLoc(false);
    }
  }

  async function handleDeleteSheet(id) {
    try {
      const res = await api.deleteWorldSheet(id);
      setSheets(res.items || []);
      toast.success("Removed sheet from World Bible");
    } catch (err) {
      toast.error(err?.message || "Delete failed");
    }
  }

  const busy = generatingChar || generatingLoc;

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        {/* 1. 3-PANEL 18% NEUTRAL GRAY CHARACTER SHEET */}
        <Card className="border-cyan-500/35 bg-[#080c14] text-slate-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2 text-cyan-300">
              <UserSquare2 className="w-4 h-4 text-cyan-400" />
              3-Panel `18% Neutral Gray` Character Sheet
              <Badge variant="outline" className="text-[10px] font-mono border-cyan-500/40 text-cyan-200">
                Front · Back · 50mm Close-Up
              </Badge>
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Dan Kieft&apos;s identity-lock template on flat <code>#808080</code> neutral gray with zero text/shadows. Seed from your Real-Face Digital Twin to lock Panel 3 (50mm close-up) to <strong>100% of your actual face</strong>!
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase text-slate-400">Character Name</label>
                <Input
                  value={charName}
                  onChange={(e) => setCharName(e.target.value)}
                  className="h-9 bg-slate-950 border-slate-700 text-xs text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase text-slate-400">Visual Style</label>
                <select
                  value={charStyle}
                  onChange={(e) => setCharStyle(e.target.value)}
                  className="w-full h-9 rounded-md border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-100"
                >
                  {styles.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase text-slate-400">
                Lock Panel 3 (50mm Close-Up) to Real-Face Digital Twin
              </label>
              <select
                value={charTwinId}
                onChange={(e) => setCharTwinId(e.target.value)}
                className="w-full h-9 rounded-md border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-100"
              >
                <option value="">Generate Panel 3 from text prompt only</option>
                {twins.map((tw) => (
                  <option key={tw.id} value={tw.id}>
                    Face-Lock Real Photo: {tw.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase text-slate-400">Wardrobe, Hat, Eyewear &amp; Build</label>
              <Textarea
                value={charDesc}
                onChange={(e) => setCharDesc(e.target.value)}
                className="min-h-[76px] bg-slate-950 border-slate-700 text-xs text-slate-100"
              />
            </div>

            <Button
              type="button"
              disabled={busy}
              onClick={handleGenerateCharacterSheet}
              className="w-full gap-1.5 bg-cyan-500 text-slate-950 hover:bg-cyan-400 font-semibold"
            >
              {generatingChar ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate 3-Panel 18% Gray Character Sheet {comfyOnline ? "(RTX GPU)" : "(Offline)"}
            </Button>
          </CardContent>
        </Card>

        {/* 2. 4-PANEL 16:9 LOCATION REFERENCE SHEET */}
        <Card className="border-amber-500/35 bg-[#090c14] text-slate-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2 text-amber-300">
              <MapPin className="w-4 h-4 text-amber-400" />
              4-Panel `16:9` Location Reference Sheet
              <Badge variant="outline" className="text-[10px] font-mono border-amber-500/40 text-amber-200">
                1 Wide Top · 3 Material Close-Ups
              </Badge>
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Locks room architecture, lighting temperature, and surface materials across every shot — zero people, dark-gray gutters, 1536×864 master board.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="grid gap-1.5 sm:grid-cols-2">
              {locPresets.map((lp) => (
                <button
                  key={lp.id}
                  type="button"
                  onClick={() => {
                    setLocPresetId(lp.id);
                    setLocName(lp.name);
                  }}
                  className={cn(
                    "rounded-md border px-2.5 py-2 text-left text-[11px] font-medium transition-all",
                    locPresetId === lp.id
                      ? "border-amber-400 bg-amber-950/40 text-amber-100"
                      : "border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600"
                  )}
                >
                  {lp.name}
                </button>
              ))}
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase text-slate-400">Location Title</label>
                <Input
                  value={locName}
                  onChange={(e) => setLocName(e.target.value)}
                  className="h-9 bg-slate-950 border-slate-700 text-xs text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase text-slate-400">Visual Style</label>
                <select
                  value={locStyle}
                  onChange={(e) => setLocStyle(e.target.value)}
                  className="w-full h-9 rounded-md border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-100"
                >
                  {styles.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase text-slate-400">Custom Location Override (Optional)</label>
              <Textarea
                value={locDesc}
                onChange={(e) => setLocDesc(e.target.value)}
                placeholder="Leave blank to use preset architectural details, or describe your custom world..."
                className="min-h-[60px] bg-slate-950 border-slate-700 text-xs text-slate-100"
              />
            </div>

            <Button
              type="button"
              disabled={busy}
              onClick={handleGenerateLocationSheet}
              className="w-full gap-1.5 bg-amber-500 text-slate-950 hover:bg-amber-400 font-semibold"
            >
              {generatingLoc ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
              Generate 4-Panel 16:9 Location Sheet {comfyOnline ? "(RTX GPU)" : "(Offline)"}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* 3. PERSISTENT CAST & WORLD REFERENCE BIBLE GALLERY */}
      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" />
            Saved Cast &amp; World Reference Bible ({sheets.length} sheets)
          </CardTitle>
          <CardDescription className="text-xs">
            Drop these reference sheets into local RTX img2img, Wan 2.2, Claude + Blender MCP, or Gemini Veo to lock character identity and location lighting across every scene.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {sheets.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
              Generate your first 3-Panel 18% Gray Character Sheet or 4-Panel 16:9 Location Sheet above to populate your World Bible.
            </div>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {sheets.map((sh) => (
                <div key={sh.id} className="rounded-xl border border-border bg-secondary/25 p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5 font-semibold">
                      <Badge variant="outline" className="font-mono text-[10px] uppercase">
                        {sh.kind === "character" ? "3-Panel Char" : "4-Panel Loc"}
                      </Badge>
                      <span>{sh.name}</span>
                      {sh.face_locked_twin && (
                        <Badge variant="outline" className="font-mono text-[9px] bg-stack-bg text-stack-fg">
                          Face-Locked: {sh.face_locked_twin}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-[11px] gap-1"
                        onClick={() => {
                          navigator.clipboard?.writeText(sh.universal_prompt || sh.description || "");
                          toast.success("Copied Universal Sheet Prompt!");
                        }}
                      >
                        <Copy className="w-3 h-3" /> Prompt
                      </Button>
                      <a
                        href={sh.sheet_url}
                        download
                        className="inline-flex items-center gap-1 h-7 rounded-md bg-primary px-2 text-[11px] font-medium text-primary-foreground"
                      >
                        <Download className="w-3 h-3" /> PNG
                      </a>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => handleDeleteSheet(sh.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                  <img
                    src={sh.sheet_url}
                    alt={sh.name}
                    className="w-full rounded-lg border border-border bg-[#1a1d24]"
                  />
                  <div className="text-[10px] font-mono text-muted-foreground flex justify-between">
                    <span>{sh.provider}</span>
                    <span>
                      {sh.dimensions?.width}×{sh.dimensions?.height}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
