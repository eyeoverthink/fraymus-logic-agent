import { useEffect, useState } from "react";
import { Check, Download, Loader2, RotateCcw, Sliders, X } from "lucide-react";
import { toast } from "sonner";
import { PHOTO_BASE, PHOTO_PRESETS, renderPhotoCraftToDataUrl } from "@/lib/photoOps";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function PhotoCraftModal({ src, title = "PhotoCraft Editor", onApply, onClose }) {
  const [settings, setSettings] = useState({ ...PHOTO_BASE });
  const [previewUrl, setPreviewUrl] = useState(src || "");
  const [dims, setDims] = useState({ width: 0, height: 0 });
  const [rendering, setRendering] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!src) return;
    let active = true;
    setRendering(true);
    const timer = setTimeout(() => {
      renderPhotoCraftToDataUrl(src, settings)
        .then((out) => {
          if (!active) return;
          setPreviewUrl(out.dataUrl);
          setDims({ width: out.width, height: out.height });
        })
        .catch(() => {})
        .finally(() => {
          if (active) setRendering(false);
        });
    }, 90);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [src, settings]);

  async function handleSave() {
    if (!previewUrl || !onApply) return;
    setSaving(true);
    try {
      await onApply(previewUrl);
      toast.success("PhotoCraft grade applied cleanly");
      onClose?.();
    } catch (err) {
      toast.error(err?.message || "Could not apply PhotoCraft edit");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <Card className="w-full max-w-4xl max-h-[92vh] overflow-y-auto border-engine-border/40 bg-card shadow-2xl">
        <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Sliders className="w-4 h-4 text-primary" />
              PhotoCraft · {title}
            </CardTitle>
            <CardDescription className="text-xs">
              100% in-browser Canvas pixel grading, unsharp mask &amp; crop — zero API cost ({dims.width}×{dims.height})
            </CardDescription>
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-5">
          <div className="md:col-span-3 space-y-2">
            <div className="relative rounded-lg border border-border bg-slate-950 overflow-hidden flex items-center justify-center min-h-[280px]">
              {previewUrl && (
                <img src={previewUrl} alt="PhotoCraft preview" className="max-h-[420px] w-auto object-contain" />
              )}
              {rendering && (
                <span className="absolute top-2 right-2 rounded bg-black/75 px-2 py-1 text-[10px] font-mono text-white flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" /> grading
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PHOTO_PRESETS.map((p) => (
                <Button
                  key={p.id}
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-[11px]"
                  onClick={() => setSettings({ ...PHOTO_BASE, ...p.settings })}
                >
                  {p.label}
                </Button>
              ))}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 text-[11px] gap-1"
                onClick={() => setSettings({ ...PHOTO_BASE })}
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </Button>
            </div>
          </div>

          <div className="md:col-span-2 space-y-3 text-xs">
            {[
              { key: "brightness", label: "Brightness", min: -50, max: 50 },
              { key: "contrast", label: "Contrast", min: -50, max: 60 },
              { key: "saturation", label: "Saturation", min: -60, max: 60 },
              { key: "warmth", label: "Warmth (Tungsten)", min: -30, max: 40 },
              { key: "vignette", label: "Cinema Vignette", min: 0, max: 70 },
            ].map((ctl) => (
              <label key={ctl.key} className="block space-y-1">
                <div className="flex justify-between font-mono text-[11px]">
                  <span>{ctl.label}</span>
                  <span>{settings[ctl.key]}</span>
                </div>
                <input
                  type="range"
                  min={ctl.min}
                  max={ctl.max}
                  value={settings[ctl.key]}
                  onChange={(e) => setSettings((prev) => ({ ...prev, [ctl.key]: Number(e.target.value) }))}
                  className="w-full"
                />
              </label>
            ))}

            <label className="flex items-center gap-2 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.unsharp}
                onChange={(e) => setSettings((prev) => ({ ...prev, unsharp: e.target.checked }))}
              />
              <span>2-Pass Unsharp Mask ({settings.unsharpAmount}%)</span>
            </label>

            <div className="flex flex-wrap gap-2 pt-3 border-t border-border">
              {onApply && (
                <Button type="button" size="sm" onClick={handleSave} disabled={saving || rendering} className="flex-1 gap-1.5">
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  Apply to Shot
                </Button>
              )}
              <a
                href={previewUrl}
                download={`photocraft.${settings.format || "png"}`}
                className="inline-flex items-center justify-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
              >
                <Download className="w-3.5 h-3.5" /> Save
              </a>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
