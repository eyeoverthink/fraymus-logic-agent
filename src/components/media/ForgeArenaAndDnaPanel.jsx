import { useEffect, useState } from "react";
import { ArrowRight, Dna, Flame, Loader2, Save, Sparkles, Trophy } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export default function ForgeArenaAndDnaPanel({ onDirectPitch }) {
  const [dna, setDna] = useState(null);
  const [savingDna, setSavingDna] = useState(false);
  const [showDna, setShowDna] = useState(true);

  const [topic, setTopic] = useState("Sovereign Local AI Video Studio");
  const [goal, setGoal] = useState("Turn one verified idea into a broadcast-grade short with zero cloud rent");
  const [pitching, setPitching] = useState(false);
  const [arenaResult, setArenaResult] = useState(null);

  useEffect(() => {
    api
      .getCreatorDna()
      .then((res) => setDna(res.dna))
      .catch(() => {});
  }, []);

  async function handleSaveDna() {
    if (!dna) return;
    setSavingDna(true);
    try {
      const res = await api.saveCreatorDna(dna);
      setDna(res.dna);
      toast.success("Creator DNA saved to local SQLite — injected into all future scripts & pitches");
    } catch (err) {
      toast.error(err?.message || "Could not save Creator DNA");
    } finally {
      setSavingDna(false);
    }
  }

  async function handleRunArena() {
    setPitching(true);
    try {
      const res = await api.runForgeArena({ topic: topic.trim(), goal: goal.trim() });
      setArenaResult(res);
      toast.success(`FORGE Arena complete — winner: "${res.winner?.title}" (${Math.round((res.winner?.jev_score || 0.9) * 100)}% JEV)`);
    } catch (err) {
      toast.error(err?.message || "FORGE Pitch Arena failed");
    } finally {
      setPitching(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* CREATOR DNA PROFILE */}
      <Card className="border-engine-border/35">
        <CardHeader className="pb-2 flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Dna className="w-4 h-4 text-primary" />
              Creator DNA Profile (Local SQLite)
            </CardTitle>
            <CardDescription className="text-xs">
              Abstracted from <strong>creator-nexus</strong>: your voice, audience, skills, and non-negotiable red lines—automatically injected into FORGE Arena pitches, Hypit remixes, and Director scripts.
            </CardDescription>
          </div>
          <Button type="button" size="sm" variant="ghost" onClick={() => setShowDna((v) => !v)} className="text-xs">
            {showDna ? "Collapse" : "Edit DNA"}
          </Button>
        </CardHeader>
        {showDna && dna && (
          <CardContent className="space-y-3 pt-2">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1">
                <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Voice &amp; Tone</label>
                <Input
                  value={dna.voice || ""}
                  onChange={(e) => setDna({ ...dna, voice: e.target.value })}
                  className="text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Target Audience</label>
                <Input
                  value={dna.audience || ""}
                  onChange={(e) => setDna({ ...dna, audience: e.target.value })}
                  className="text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Interests &amp; Pillars</label>
                <Input
                  value={dna.interests || ""}
                  onChange={(e) => setDna({ ...dna, interests: e.target.value })}
                  className="text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Strict Red Lines (Never Violate)</label>
                <Input
                  value={dna.red_lines || ""}
                  onChange={(e) => setDna({ ...dna, red_lines: e.target.value })}
                  className="text-xs"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">On Camera</label>
                <select
                  value={dna.on_camera || "voice_only"}
                  onChange={(e) => setDna({ ...dna, on_camera: e.target.value })}
                  className="w-full h-9 rounded-md border border-input bg-card px-2.5 text-xs"
                >
                  <option value="voice_only">Voice Only (Faceless Cinema)</option>
                  <option value="yes">On Camera</option>
                  <option value="no">Text / Motion Graphics Only</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Monthly Cloud Budget ($)</label>
                <Input
                  type="number"
                  min={0}
                  value={dna.monthly_budget ?? 0}
                  onChange={(e) => setDna({ ...dna, monthly_budget: Number(e.target.value) || 0 })}
                  className="text-xs font-mono"
                />
              </div>
              <div className="flex items-end">
                <Button type="button" size="sm" onClick={handleSaveDna} disabled={savingDna} className="w-full gap-1.5">
                  {savingDna ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  Save Creator DNA
                </Button>
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {/* FORGE PITCH ARENA */}
      <Card className="border-stack-border/40">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-500" />
            FORGE Pitch Arena — &ldquo;You Don&apos;t Create. You Direct.&rdquo;
          </CardTitle>
          <CardDescription className="text-xs">
            Eliminate the blank page: <strong>MD-01 Director</strong>, <strong>MD-03 Video-Director</strong>, and{" "}
            <strong>MD-05 REA</strong> compete to pitch 3 distinct video concepts aligned to your Creator DNA, scored by JEV. Pick a winner to launch straight into Pro Video Studio.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Spark topic (or leave blank to draw from Creator DNA)"
              className="text-sm"
            />
            <Input
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="Desired outcome / CTA goal"
              className="text-sm"
            />
          </div>
          <Button onClick={handleRunArena} disabled={pitching} className="w-full gap-1.5">
            {pitching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Pit 3 Competing Studio Agents (SPARK → PITCH ARENA)
          </Button>

          {arenaResult?.pitches && (
            <div className="grid gap-3 lg:grid-cols-3 pt-2">
              {arenaResult.pitches.map((pitch, idx) => {
                const isWinner = idx === 0;
                return (
                  <Card
                    key={`${pitch.agent}-${idx}`}
                    className={cn(
                      "flex flex-col justify-between border",
                      isWinner ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border bg-card"
                    )}
                  >
                    <CardContent className="p-3.5 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {pitch.agent}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={cn(
                            "font-mono text-[10px] gap-1",
                            isWinner ? "bg-stack-bg text-stack-fg" : ""
                          )}
                        >
                          {isWinner && <Trophy className="w-3 h-3" />}
                          {Math.round((pitch.jev_score || 0.9) * 100)}% JEV
                        </Badge>
                      </div>
                      <div>
                        <h3 className="font-semibold text-sm text-foreground">{pitch.title}</h3>
                        <p className="text-[11px] text-muted-foreground">{pitch.angle}</p>
                      </div>
                      <div className="rounded-md bg-secondary/60 p-2 text-[11px]">
                        <span className="font-semibold text-foreground">0-3s Hook:</span> &ldquo;{pitch.hook}&rdquo;
                      </div>
                      <Textarea readOnly value={pitch.narration_script} className="min-h-[86px] text-[11px] bg-card" />
                      <div className="flex flex-wrap gap-1">
                        <Badge variant="secondary" className="text-[10px] font-mono">{pitch.look_id}</Badge>
                        <Badge variant="outline" className="text-[10px] font-mono">{pitch.aspect}</Badge>
                        <Badge variant="outline" className="text-[10px] font-mono">{pitch.caption_style}</Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground">{pitch.why_it_hits}</p>
                      <Button
                        type="button"
                        size="sm"
                        variant={isWinner ? "default" : "outline"}
                        className="w-full gap-1.5 text-xs"
                        onClick={() => onDirectPitch?.(pitch)}
                      >
                        Direct in Pro Video Studio <ArrowRight className="w-3.5 h-3.5" />
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
