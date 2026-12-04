import { useState } from "react";
import { ChevronDown, Film, Palette, ShieldAlert, Trash2, Volume2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

function parseBlueprint(asset) {
  if (!asset?.blueprint_json) return null;
  try {
    return JSON.parse(asset.blueprint_json);
  } catch {
    return null;
  }
}

const RATIO_CLASS = {
  "16:9": "aspect-video",
  "9:16": "aspect-[9/16]",
  "1:1": "aspect-square",
};

export default function MediaAssetCard({ asset, onDelete }) {
  const [open, setOpen] = useState(false);
  const blueprint = parseBlueprint(asset);
  const shots = blueprint?.shots || [];
  const palette = blueprint?.style_bible?.palette || [];
  const warnings = blueprint?.continuity_warnings || [];
  const sound = blueprint?.sound_cues || [];

  return (
    <Card className="overflow-hidden border-border">
      <div className={cn("relative w-full bg-muted", RATIO_CLASS[asset.aspect_ratio] || "aspect-video")}>
        {asset.image_url ? (
          <img
            src={asset.image_url}
            alt={asset.title}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-secondary text-muted-foreground">
            <Film className="w-6 h-6" />
            <span className="text-[11px]">Blueprint only</span>
          </div>
        )}
        <Badge
          variant="outline"
          className="absolute top-2 left-2 text-[10px] font-mono bg-card/90 backdrop-blur"
        >
          {asset.aspect_ratio}
        </Badge>
        {onDelete && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Delete media asset"
            onClick={() => onDelete(asset)}
            className="absolute top-2 right-2 h-7 w-7 bg-card/85 hover:bg-destructive hover:text-destructive-foreground"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>

      <CardContent className="p-3.5 space-y-2.5">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-foreground leading-snug">{asset.title}</h3>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className="text-[10px] bg-stage-bg text-stage-fg border-stage-border/30">
              {asset.skill_name || "Media"}
            </Badge>
            <Badge variant="outline" className="text-[10px] font-mono">
              {shots.length} shots
            </Badge>
            {blueprint?.render_meta?.provider && (
              <Badge variant="outline" className="text-[10px] font-mono bg-stack-bg text-stack-fg border-stack-border/30">
                {blueprint.render_meta.provider}
              </Badge>
            )}
          </div>
        </div>

        {blueprint?.logline && (
          <p className="text-xs text-muted-foreground leading-relaxed">{blueprint.logline}</p>
        )}

        {palette.length > 0 && (
          <div className="flex items-center gap-1.5">
            <Palette className="w-3 h-3 text-muted-foreground" />
            {palette.slice(0, 6).map((hex, i) => (
              <span
                key={`${hex}-${i}`}
                className="w-4 h-4 rounded-full border border-border"
                style={{ backgroundColor: hex }}
                title={hex}
              />
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="w-full flex items-center justify-between rounded-md border border-border bg-muted/40 px-2.5 py-1.5 text-[11px] font-medium text-foreground"
        >
          Production blueprint
          <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", open && "rotate-180")} />
        </button>

        {open && (
          <div className="space-y-2.5">
            {shots.length > 0 && (
              <div className="space-y-1.5">
                {shots.map((shot) => (
                  <div key={shot.index} className="rounded-md border border-border bg-card p-2 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-muted-foreground">
                        SHOT {String(shot.index).padStart(2, "0")} · {shot.duration_s}s
                      </span>
                      <span className="text-[10px] text-muted-foreground truncate max-w-[55%]">
                        {shot.camera}
                      </span>
                    </div>
                    <p className="text-[11px] text-foreground leading-snug">{shot.description}</p>
                    <p className="text-[10px] text-muted-foreground leading-snug">
                      <span className="font-medium text-foreground">Prompt:</span> {shot.prompt}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {sound.length > 0 && (
              <div className="space-y-1">
                <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                  <Volume2 className="w-3 h-3" /> Sound cues
                </div>
                {sound.map((cue, i) => (
                  <p key={i} className="text-[11px] text-muted-foreground leading-snug">
                    · {cue}
                  </p>
                ))}
              </div>
            )}

            {warnings.length > 0 && (
              <div className="rounded-md border border-review-border/35 bg-review-bg/50 p-2 space-y-1">
                <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-review-fg font-semibold">
                  <ShieldAlert className="w-3 h-3" /> Continuity
                </div>
                {warnings.map((warning, i) => (
                  <p key={i} className="text-[11px] text-review-fg leading-snug">
                    {warning}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
