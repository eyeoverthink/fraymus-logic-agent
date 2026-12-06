import { useEffect, useState } from "react";
import {
  Box,
  Download,
  FileText,
  Gamepad2,
  Image as ImageIcon,
  Loader2,
  Palette,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function CreativeForgeExpansionPanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");

  // 1. Pro Layer Thumbnail Forge state
  const [thumbTemplate, setThumbTemplate] = useState("proof-stat-phones");
  const [line1, setLine1] = useState("NEW LOCAL");
  const [line2, setLine2] = useState("AI STUDIO");
  const [pill, setPill] = useState("FULL TUTORIAL");
  const [statLabel, setStatLabel] = useState("LOCAL RENDER");
  const [statValue, setStatValue] = useState("$0.00 / SEC");
  const [thumbAspect, setThumbAspect] = useState("16:9");
  const [thumbVideoUrl, setThumbVideoUrl] = useState("");
  const [activeThumb, setActiveThumb] = useState(null);

  // 2. Physical Merch & Stencil Studio state
  const [merchTitle, setMerchTitle] = useState("EyeOverThink Streetwear Drop");
  const [merchImgUrl, setMerchImgUrl] = useState("");
  const [merchTones, setMerchTones] = useState(3);
  const [merchBedMm, setMerchBedMm] = useState(180);
  const [activeMerch, setActiveMerch] = useState(null);

  // 3. 2-Bit Game Boy / Motion Comic Recipe state
  const [recipeId, setRecipeId] = useState("2bit-gameboy");
  const [recipeTitle, setRecipeTitle] = useState("FRAYMUS 2-BIT POCKET");
  const [recipeLine, setRecipeLine] = useState("100% LOCAL GPU STUDIO — ZERO CLOUD SUBSCRIPTIONS!");
  const [activeRecipe, setActiveRecipe] = useState(null);

  async function refresh() {
    try {
      const data = await api.getCreativeForgeContext();
      setCtx(data);
      if (!thumbVideoUrl && data.available_videos?.length) setThumbVideoUrl(data.available_videos[0].url);
      if (!merchImgUrl && data.digital_twins?.[0]?.image_url) setMerchImgUrl(data.digital_twins[0].image_url);
      if (data.thumbnails?.length) setActiveThumb((p) => p || data.thumbnails[0]);
      if (data.merch_packs?.length) setActiveMerch((p) => p || data.merch_packs[0]);
      if (data.recipe_renders?.length) setActiveRecipe((p) => p || data.recipe_renders[0]);
    } catch (err) {
      toast.error(err.message || "Failed to load Creative Forge Expansion");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleRenderThumb() {
    setBusy("thumb");
    try {
      const { thumbnail } = await api.renderProThumbnailForge({
        template_id: thumbTemplate,
        headline_line1: line1,
        headline_line2: line2,
        pill_label: pill,
        stat_label: statLabel,
        stat_value: statValue,
        aspect: thumbAspect,
        source_video_url: thumbVideoUrl,
        face_punch: true,
      });
      setActiveThumb(thumbnail);
      toast.success(`Rendered ${thumbnail.resolution} Pro Thumbnail (${thumbnail.layers_count} layers)`);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Thumbnail render failed");
    } finally {
      setBusy("");
    }
  }

  async function handleGenerateMerch() {
    setBusy("merch");
    try {
      const { merch } = await api.generateStencilMerchPack({
        title: merchTitle,
        source_image_url: merchImgUrl,
        tones: Number(merchTones),
        bed_mm: Number(merchBedMm),
      });
      setActiveMerch(merch);
      toast.success(`Generated Vinyl SVG + Mirrored HTV + Warhol 4-Panel + ${merch.stl_kb} KB 3D STL!`);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Merch stencil generation failed");
    } finally {
      setBusy("");
    }
  }

  async function handleRenderRecipe() {
    setBusy("recipe");
    try {
      const { render } = await api.renderRetroRecipeVideo({
        recipe_id: recipeId,
        title: recipeTitle,
        dialog_line: recipeLine,
        duration_sec: 5,
        source_video_url: thumbVideoUrl,
      });
      setActiveRecipe(render);
      toast.success(`Rendered ${render.recipe_id} (${render.measured_lufs} LUFS) + ai_tools_log.txt`);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Recipe render failed");
    } finally {
      setBusy("");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground p-6">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Pro Thumbnail Forge, Merch Stencil &amp; 2-Bit Recipes...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="border-pink-500/30">
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                <Palette className="w-5 h-5 text-pink-500" />
                Pro Layer Thumbnail Forge, Stencil Merch Factory &amp; 2-Bit/Comic Recipes (v6.8.0)
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Layer-JSON Proof Thumbnails (Honest-Numbers Guardrail + Sticker Cutouts) · Physical Merch Stencils (Vinyl SVG, Mirrored HTV Shirt, Warhol 4-Panel &amp; 3D Relief .stl) · 2-Bit Game Boy / Motion Comic Video + ai_tools_log.txt.
              </CardDescription>
            </div>
            <Badge variant="outline" className="text-[10px] font-mono bg-pink-500/10 text-pink-600 dark:text-pink-300 border-pink-500/35">
              PNG · SVG · STL · MP4 · $0 Local
            </Badge>
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Column 1: Pro Layer Thumbnail Forge */}
        <Card className="border-emerald-500/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-emerald-500" /> Pro Layer Thumbnail Forge
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              <select value={thumbTemplate} onChange={(e) => setThumbTemplate(e.target.value)} className="w-full h-8 rounded border bg-background px-1.5 text-[11px] truncate">
                {(ctx?.thumb_templates || []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <select value={thumbAspect} onChange={(e) => setThumbAspect(e.target.value)} className="w-full h-8 rounded border bg-background px-1.5 text-[11px]">
                <option value="16:9">16:9 (1280x720)</option>
                <option value="9:16">9:16 (1080x1920)</option>
                <option value="1:1">1:1 (1080x1080)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <Input value={line1} onChange={(e) => setLine1(e.target.value)} placeholder="Line 1" className="h-7 text-xs" />
              <Input value={line2} onChange={(e) => setLine2(e.target.value)} placeholder="Line 2" className="h-7 text-xs" />
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <Input value={pill} onChange={(e) => setPill(e.target.value)} placeholder="Pill" className="h-7 text-xs" />
              <Input value={statLabel} onChange={(e) => setStatLabel(e.target.value)} placeholder="Stat Label" className="h-7 text-xs" />
              <Input value={statValue} onChange={(e) => setStatValue(e.target.value)} placeholder="Value" className="h-7 text-xs" />
            </div>
            <Button onClick={handleRenderThumb} disabled={busy === "thumb"} size="sm" className="w-full h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white">
              {busy === "thumb" ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 mr-1" />}
              Render Proof Thumbnail + JSON
            </Button>
            {activeThumb && (
              <div className="space-y-1.5 pt-1">
                <img src={activeThumb.image_url} alt={activeThumb.headline} className="w-full rounded border aspect-video object-cover bg-black" />
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span>{activeThumb.resolution} · {activeThumb.layers_count} layers</span>
                  <a href={activeThumb.zip_url} download className="inline-flex items-center gap-1 text-emerald-600 font-semibold hover:underline">
                    <Download className="w-3 h-3" /> .zip ({activeThumb.zip_kb} KB)
                  </a>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Column 2: Physical Merch & Stencil Studio */}
        <Card className="border-pink-500/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <Box className="w-4 h-4 text-pink-500" /> Stencil Merch &amp; 3D Relief (.stl)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Input value={merchTitle} onChange={(e) => setMerchTitle(e.target.value)} className="h-7 text-xs" />
            <div className="grid grid-cols-2 gap-1.5">
              <select value={merchTones} onChange={(e) => setMerchTones(Number(e.target.value))} className="h-7 rounded border bg-background px-1.5 text-[11px]">
                <option value={1}>1-Tone Vinyl Cut</option>
                <option value={2}>2-Tone Layered</option>
                <option value={3}>3-Tone Studio</option>
              </select>
              <Input type="number" value={merchBedMm} onChange={(e) => setMerchBedMm(Number(e.target.value))} className="h-7 text-xs" placeholder="Bed mm" />
            </div>
            <Button onClick={handleGenerateMerch} disabled={busy === "merch"} size="sm" className="w-full h-7 text-xs bg-pink-600 hover:bg-pink-700 text-white">
              {busy === "merch" ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Box className="w-3.5 h-3.5 mr-1" />}
              Build Vinyl SVG + HTV + Warhol + 3D STL
            </Button>
            {activeMerch && (
              <div className="space-y-1.5 pt-1">
                <div className="grid grid-cols-2 gap-1.5">
                  <img src={activeMerch.warhol_url} alt="Warhol 4-Panel" className="w-full rounded border aspect-square object-cover" />
                  <img src={activeMerch.htv_png_url} alt="Mirrored HTV Shirt" className="w-full rounded border aspect-square object-cover bg-white" />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono">
                  <a href={activeMerch.vinyl_svg_url} target="_blank" rel="noreferrer" className="underline">Vinyl .svg</a>
                  <a href={activeMerch.stl_url} download className="underline">3D Relief .stl ({activeMerch.stl_kb} KB)</a>
                  <a href={activeMerch.zip_url} download className="inline-flex items-center gap-1 text-pink-600 font-semibold hover:underline">
                    <Download className="w-3 h-3" /> Merch .zip
                  </a>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Column 3: 2-Bit Game Boy / Motion Comic Video Recipes */}
        <Card className="border-lime-500/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <Gamepad2 className="w-4 h-4 text-lime-500" /> 2-Bit Game Boy &amp; Comic Recipes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <select value={recipeId} onChange={(e) => setRecipeId(e.target.value)} className="w-full h-7 rounded border bg-background px-1.5 text-[11px]">
              {(ctx?.video_recipes || []).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            <Input value={recipeTitle} onChange={(e) => setRecipeTitle(e.target.value)} className="h-7 text-xs" placeholder="Title" />
            <Input value={recipeLine} onChange={(e) => setRecipeLine(e.target.value)} className="h-7 text-xs" placeholder="Dialog Box Line" />
            <Button onClick={handleRenderRecipe} disabled={busy === "recipe"} size="sm" className="w-full h-7 text-xs bg-lime-600 hover:bg-lime-700 text-white">
              {busy === "recipe" ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Gamepad2 className="w-3.5 h-3.5 mr-1" />}
              Render Recipe MP4 + ai_tools_log.txt
            </Button>
            {activeRecipe && (
              <div className="space-y-1.5 pt-1">
                <video
                  key={activeRecipe.video_url}
                  src={activeRecipe.video_url}
                  controls
                  preload="metadata"
                  className="w-full rounded border bg-black aspect-video"
                />
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span>{activeRecipe.recipe_id} · {activeRecipe.measured_lufs} LUFS</span>
                  <div className="flex gap-2">
                    <a href={activeRecipe.ai_tools_log_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 underline">
                      <FileText className="w-3 h-3" /> ai_tools_log.txt
                    </a>
                    <a href={activeRecipe.zip_url} download className="text-lime-600 font-semibold hover:underline">.zip</a>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
