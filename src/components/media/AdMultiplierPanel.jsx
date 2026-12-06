import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  Layers,
  Loader2,
  Package,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function AdMultiplierPanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  const [productName, setProductName] = useState("ZESTA");
  const [lookbookId, setLookbookId] = useState("fincher-teal-practical");
  const [platformModeId, setPlatformModeId] = useState("scroll-stopper-9x16");
  const [shotScale, setShotScale] = useState("medium-close");
  const [selectedLevers, setSelectedLevers] = useState(["overhead-top"]);
  const [customStyleBlock, setCustomStyleBlock] = useState("");
  const [concept, setConcept] = useState(
    "Continuous 8-second shot: calm everyday moment enjoying ZESTA crisps until a sudden comedic pattern interrupt smashes into frame at 3.2s to steal the pack."
  );
  const [blueprint, setBlueprint] = useState(null);
  const [producing, setProducing] = useState(false);
  const [activePack, setActivePack] = useState(null);
  const [activeSkuIdx, setActiveSkuIdx] = useState(0);

  async function refresh() {
    try {
      const data = await api.getAdMultiplierContext();
      setCtx(data);
      if (data.packs?.length && !activePack) {
        setActivePack(data.packs[0]);
      }
    } catch (err) {
      toast.error(err?.message || "Failed to load Ad Multiplier Studio");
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
        const res = await api.compileAdBlueprint({
          product_name: productName,
          lookbook_id: lookbookId,
          platform_mode_id: platformModeId,
          shot_scale: shotScale,
          lever_ids: selectedLevers,
          custom_style_block: customStyleBlock || undefined,
          concept,
        });
        if (alive && res?.blueprint) setBlueprint(res.blueprint);
      } catch {
        // ignore transient compile error
      }
    }, 180);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [productName, lookbookId, platformModeId, shotScale, selectedLevers, customStyleBlock, concept]);

  function toggleLever(id) {
    setSelectedLevers((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleProduce() {
    setProducing(true);
    try {
      const res = await api.produceAdMultiplierPack({
        product_name: productName,
        lookbook_id: lookbookId,
        platform_mode_id: platformModeId,
        shot_scale: shotScale,
        lever_ids: selectedLevers,
        custom_style_block: customStyleBlock || undefined,
        concept,
      });
      setActivePack(res.pack);
      setActiveSkuIdx(0);
      await refresh();
      toast.success(
        `Produced ${res.pack.sku_variants.length} SKU variants locked to ${res.pack.exact_duration_ms}ms (${res.pack.measured_lufs} LUFS)!`
      );
    } catch (err) {
      toast.error(err?.message || "Ad Multiplier generation failed");
    } finally {
      setProducing(false);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteAdMultiplierPack(id);
      if (activePack?.id === id) setActivePack(null);
      await refresh();
      toast.success("Deleted Ad Multiplier pack");
    } catch (err) {
      toast.error(err?.message || "Delete failed");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Cinematic Ad Studio &amp; Ad Multiplier (v5.8)...
      </div>
    );
  }

  const lookbooks = ctx?.lookbooks || [];
  const modes = ctx?.platform_modes || [];
  const currentLookbook = lookbooks.find((l) => l.id === lookbookId) || lookbooks[0];
  const packs = ctx?.packs || [];
  const activeSku = activePack?.sku_variants?.[activeSkuIdx] || activePack?.sku_variants?.[0] || null;

  return (
    <div className="space-y-5">
      <Card className="border-emerald-500/30 bg-gradient-to-br from-card via-card to-emerald-500/5">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base">
                <Package className="w-4 h-4 text-emerald-500" />
                Sovereign Cinematic Ad Studio, Label Authority &amp; Ad Multiplier (v5.8.0)
              </CardTitle>
              <CardDescription className="text-xs">
                Lookbook Zero-Subject Style Block + Swappable Levers · 4:5 Product Sheet (@Image1) + Front Label Authority (@Image2) · Shot-Scale Typography Guardrail · Exact-ms SKU Multiplier
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline" className="text-[10px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
                Zero-Subject Style Block
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30">
                @Image2 Label Authority
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30">
                0ms Drift SKU Multiplier
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Hero Brand / Product</label>
              <Input value={productName} onChange={(e) => setProductName(e.target.value)} className="h-8 text-xs" />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Lookbook Style Preset</label>
              <select
                value={lookbookId}
                onChange={(e) => {
                  const next = lookbooks.find((l) => l.id === e.target.value);
                  setLookbookId(e.target.value);
                  setCustomStyleBlock("");
                  if (next?.levers?.[0]) setSelectedLevers([next.levers[0].id]);
                }}
                className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                {lookbooks.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Platform Ad Format</label>
              <select
                value={platformModeId}
                onChange={(e) => {
                  setPlatformModeId(e.target.value);
                  const m = modes.find((x) => x.id === e.target.value);
                  if (m) setConcept(m.default_concept);
                }}
                className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                {modes.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Shot Scale (Typography Guard)</label>
              <select
                value={shotScale}
                onChange={(e) => setShotScale(e.target.value)}
                className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="close-up">Close-Up (Crisp Label ✓)</option>
                <option value="medium-close">Medium-Close (Optimal ✓)</option>
                <option value="wide">Wide Shot (Triggers Typography Warning)</option>
              </select>
            </div>
          </div>

          {/* Swappable Style Levers */}
          {currentLookbook && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium text-muted-foreground">Swappable Mood Levers:</span>
              {currentLookbook.levers.map((lv) => {
                const on = selectedLevers.includes(lv.id);
                return (
                  <button
                    key={lv.id}
                    type="button"
                    onClick={() => toggleLever(lv.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] border transition-colors ${
                      on
                        ? "bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-medium"
                        : "bg-muted/40 border-border text-muted-foreground hover:border-emerald-500/40"
                    }`}
                  >
                    {on ? "✓ " : "+ "}{lv.label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">
                Ad Concept &amp; Pattern Interrupt (&le;5s for Social Feeds)
              </label>
              <Textarea rows={3} value={concept} onChange={(e) => setConcept(e.target.value)} className="text-xs" />
            </div>
            <div className="space-y-2">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Optional Custom Lookbook Block (Auto-Strips Leaked Subject/Camera Terms)
                </label>
                <Input
                  placeholder="Leave blank to use locked Lookbook preset..."
                  value={customStyleBlock}
                  onChange={(e) => setCustomStyleBlock(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
              <Button
                onClick={handleProduce}
                disabled={producing}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
              >
                {producing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Rendering 4:5 Sheet, @Image2 Labels &amp; 3 SKU Variants...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Produce 4:5 Sheet, @Image2 Label Authority &amp; 3-SKU Multiplier Pack (v5.8)
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Side-by-side: Left = Style Block & Label Authority Prompt | Right = Ad Multiplier SKU Theater */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Wand2 className="w-4 h-4 text-emerald-500" />
                Zero-Subject Style Block &amp; Label Authority Spec
              </CardTitle>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1"
                onClick={() => {
                  navigator.clipboard?.writeText(blueprint?.prompts?.hero_ad_master || "");
                  toast.success("Copied Hero Ad + Label Authority Prompt");
                }}
              >
                <Copy className="w-3 h-3" /> Copy Prompt
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {blueprint && (
              <>
                <div className="flex flex-wrap gap-1.5">
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-mono ${
                      blueprint.style_audit.clean
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/40"
                        : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/40"
                    }`}
                  >
                    {blueprint.style_audit.clean
                      ? "Zero-Subject Audit: CLEAN ✓"
                      : `Auto-Stripped Leaked Terms: ${blueprint.style_audit.leaked_terms.join(", ")}`}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-mono ${
                      blueprint.typography_guardrail.status === "optimal"
                        ? "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/40"
                        : "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/40"
                    }`}
                  >
                    {blueprint.typography_guardrail.status === "warning" && (
                      <AlertTriangle className="w-3 h-3 mr-1" />
                    )}
                    Typography Guard: {blueprint.typography_guardrail.status.toUpperCase()}
                  </Badge>
                </div>

                <div className="space-y-2 font-mono text-[11px] bg-muted/40 p-2.5 rounded-md border max-h-[340px] overflow-y-auto whitespace-pre-wrap">
                  <div>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">COMPILED STYLE BLOCK: </span>
                    {blueprint.compiled_style_block}
                  </div>
                  <div className="pt-1 border-t">
                    <span className="font-bold text-amber-600 dark:text-amber-400">HERO AD + @Image2 LABEL AUTHORITY: </span>
                    {"\n"}{blueprint.prompts.hero_ad_master}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Right: Ad Multiplier SKU Theater */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-emerald-500" />
                {activePack ? `${activePack.product_name} · Ad Multiplier SKU Theater` : "Ad Multiplier SKU Theater"}
              </CardTitle>
              {activePack && (
                <a
                  href={activePack.zip_url}
                  download
                  className="inline-flex items-center gap-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 text-xs font-medium"
                >
                  <Download className="w-3.5 h-3.5" /> Pack .zip ({activePack.zip_size_mb} MB)
                </a>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {!activePack ? (
              <div className="p-8 text-center text-xs text-muted-foreground border border-dashed rounded-lg">
                Click <strong>Produce 4:5 Sheet, @Image2 Label Authority &amp; 3-SKU Multiplier Pack</strong> to generate deduplicated SKU variants trimmed to exact millisecond duration with 0ms audio drift.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="outline" className="text-[10px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
                    <CheckCircle2 className="w-3 h-3 mr-1" /> {activePack.sku_variants.length} SKUs · {activePack.exact_duration_ms}ms Locked
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {activePack.measured_lufs} LUFS
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono text-amber-700 dark:text-amber-300 border-amber-500/40">
                    <ShieldCheck className="w-3 h-3 mr-1" /> {activePack.glyph_fx_id}
                  </Badge>
                </div>

                {/* SKU Switcher Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {activePack.sku_variants.map((sku, idx) => (
                    <button
                      key={sku.id}
                      type="button"
                      onClick={() => setActiveSkuIdx(idx)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors flex items-center gap-1 ${
                        idx === activeSkuIdx
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-muted/40 border-border hover:border-emerald-500/50"
                      }`}
                    >
                      <Tag className="w-3 h-3" /> SKU #{idx + 1}: {sku.variant_name}
                    </button>
                  ))}
                </div>

                {activeSku && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-start">
                    <div className="space-y-1">
                      <div className="text-[10px] font-mono text-muted-foreground">
                        {activeSku.variant_name} · {activeSku.duration_ms}ms · SHA-256: {activeSku.asset_sha256}
                      </div>
                      <video
                        key={activeSku.video_url}
                        src={activeSku.video_url}
                        controls
                        className="w-full max-h-[260px] rounded-lg bg-black border"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <div className="text-[10px] font-mono text-muted-foreground">@Image1 4:5 Sheet</div>
                        <img
                          src={activePack.product_sheet_url}
                          alt="4:5 Product Reference Sheet"
                          className="w-full rounded border"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="text-[10px] font-mono text-muted-foreground">@Image2 Label Lock</div>
                        <img
                          src={activeSku.label_authority_url}
                          alt="Front Label Close-Up Authority"
                          className="w-full rounded border"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {packs.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Saved Ad Multiplier Packs ({packs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {packs.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 p-2 rounded border bg-muted/20 text-xs"
              >
                <button type="button" onClick={() => { setActivePack(p); setActiveSkuIdx(0); }} className="text-left font-medium hover:underline">
                  {p.product_name} · {p.sku_variants?.length || 0} SKUs · {p.exact_duration_ms}ms · {p.measured_lufs} LUFS
                </button>
                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleDelete(p.id)}>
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
