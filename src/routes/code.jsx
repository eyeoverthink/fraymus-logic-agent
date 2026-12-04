import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Code2, Layers, Loader2, Sparkles, Terminal } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { skillsForDomain } from "@/lib/skills";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import CodeArtifactCard from "@/components/code/CodeArtifactCard";
import { cn } from "@/lib/utils";

const LANGUAGES = ["typescript", "javascript", "python", "sql", "go"];
const CODE_SKILLS = skillsForDomain("code");

export default function CodeForgePage() {
  const [artifacts, setArtifacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [brief, setBrief] = useState("");
  const [skillId, setSkillId] = useState("code-production");
  const [language, setLanguage] = useState("typescript");
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .listCode()
      .then((res) => {
        if (active) setArtifacts(res.items || []);
      })
      .catch((err) => toast.error(err?.message || "Could not load code packs"))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedSkill = CODE_SKILLS.find((s) => s.id === skillId) || CODE_SKILLS[0];

  async function handleGenerate() {
    if (brief.trim().length < 8) {
      toast.error("Describe what the code should do first (at least 8 characters)");
      return;
    }
    setGenerating(true);
    try {
      const res = await api.generateCode({
        brief: brief.trim(),
        skill_id: skillId,
        language,
      });
      setArtifacts((prev) => [res.artifact, ...prev]);
      setBrief("");
      toast.success("Code pack generated");
    } catch (err) {
      toast.error(err?.message || "Code generation failed");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-5 pb-10">
      <header className="space-y-1.5">
        <div className="flex items-center gap-2">
          <Code2 className="w-5 h-5 text-primary" />
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            Code Forge
          </h1>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">
          Turn a spec into complete, runnable files with a test harness, integration contract and
          the operational risks that must never be dropped.
        </p>
        <Link to="/skills" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
          <Layers className="w-3.5 h-3.5" /> Browse code skills &amp; methods
        </Link>
      </header>

      <Card className="border-engine-border/30">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Terminal className="w-4 h-4 text-engine-border" />
            Compose a code pack
          </CardTitle>
          <CardDescription className="text-xs">{selectedSkill.summary}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            placeholder="A token-bucket rate limiter with SQLite fallback, idempotent decrement and a sliding audit log..."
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
              {CODE_SKILLS.map((skill) => (
                <option key={skill.id} value={skill.id}>
                  {skill.name} — {skill.output}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Language
            </label>
            <div className="flex flex-wrap gap-1.5">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  disabled={generating}
                  className={cn(
                    "rounded-md border px-2.5 py-1.5 text-[11px] font-medium font-mono transition-colors",
                    language === lang
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  )}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <Button onClick={handleGenerate} disabled={generating} className="w-full gap-1.5">
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Synthesizing files &amp; tests...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate code pack
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">Generated packs</h2>
          <Badge variant="outline" className="text-[10px] font-mono">
            {artifacts.length} packs
          </Badge>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : artifacts.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-6 text-center space-y-1">
              <Code2 className="w-6 h-6 mx-auto text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">No code packs yet</p>
              <p className="text-xs text-muted-foreground">
                Describe a component above and the forge emits files, tests and risks.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 xl:grid-cols-2">
            {artifacts.map((artifact) => (
              <CodeArtifactCard key={artifact.id} artifact={artifact} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
