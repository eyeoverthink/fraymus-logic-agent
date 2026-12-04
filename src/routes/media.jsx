import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Film, Layers, Loader2, Sparkles, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { skillsForDomain } from "@/lib/skills";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import MediaAssetCard from "@/components/media/MediaAssetCard";
import { cn } from "@/lib/utils";

const ASPECTS = [
  { id: "16:9", label: "16:9 Film" },
  { id: "9:16", label: "9:16 Vertical" },
  { id: "1:1", label: "1:1 Square" },
];

const MEDIA_SKILLS = skillsForDomain("media");

export default function MediaForgePage() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [brief, setBrief] = useState("");
  const [skillId, setSkillId] = useState(MEDIA_SKILLS[0].id);
  const [aspect, setAspect] = useState("16:9");
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .listMedia()
      .then((res) => {
        if (active) setAssets(res.items || []);
      })
      .catch((err) => toast.error(err?.message || "Could not load media kits"))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedSkill = MEDIA_SKILLS.find((s) => s.id === skillId) || MEDIA_SKILLS[0];

  async function handleGenerate() {
    if (brief.trim().length < 8) {
      toast.error("Describe the media piece first (at least 8 characters)");
      return;
    }
    setGenerating(true);
    try {
      const res = await api.generateMedia({
        brief: brief.trim(),
        skill_id: skillId,
        aspect_ratio: aspect,
      });
      setAssets((prev) => [res.asset, ...prev]);
      setBrief("");
      toast.success("Hero frame rendered and blueprint locked locally");
    } catch (err) {
      toast.error(err?.message || "Media generation failed");
    } finally {
      setGenerating(false);
    }
  }

  async function handleDelete(asset) {
    await api.deleteMedia(asset.id);
    setAssets((prev) => prev.filter((a) => a.id !== asset.id));
    toast.success("Deleted media asset");
  }

  return (
    <div className="space-y-5 pb-10">
      <header className="space-y-1.5">
        <div className="flex items-center gap-2">
          <Film className="w-5 h-5 text-primary" />
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            Media Forge
          </h1>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">
          A brief becomes a locally stored hero frame plus the methods behind it: shot list, style bible,
          sound cues and continuity warnings.
        </p>
        <Link to="/skills" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
          <Layers className="w-3.5 h-3.5" /> Browse media skills &amp; methods
        </Link>
      </header>

      <Card className="border-engine-border/30">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-engine-border" />
            Compose a media kit
          </CardTitle>
          <CardDescription className="text-xs">{selectedSkill.summary}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            placeholder="A 30-second launch film for a matte-black espresso machine: cold open on steam, macro on the crema, close on the brand mark..."
            className="min-h-[92px] text-sm"
            disabled={generating}
          />

          <div className="space-y-1.5">
            <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Skill method pack
            </label>
            <select
              value={skillId}
              onChange={(e) => setSkillId(e.target.value)}
              disabled={generating}
              className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              {MEDIA_SKILLS.map((skill) => (
                <option key={skill.id} value={skill.id}>
                  {skill.name} — {skill.output}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Frame
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {ASPECTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAspect(item.id)}
                  disabled={generating}
                  className={cn(
                    "rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors",
                    aspect === item.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <Button onClick={handleGenerate} disabled={generating} className="w-full gap-1.5">
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Rendering frame &amp; blueprint...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate media kit
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">Rendered kits</h2>
          <Badge variant="outline" className="text-[10px] font-mono">
            {assets.length} assets
          </Badge>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : assets.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-6 text-center space-y-1">
              <Film className="w-6 h-6 mx-auto text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">No media kits yet</p>
              <p className="text-xs text-muted-foreground">
                Describe a piece above and the forge renders the frame plus its blueprint.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {assets.map((asset) => (
              <MediaAssetCard key={asset.id} asset={asset} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
