import { useEffect, useState } from "react";
import { CheckCircle2, Layers, Loader2, Play, ShieldAlert, Sparkles, Zap } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { SKILLS, SKILL_DOMAINS } from "@/lib/skills";
import SkillCard from "@/components/skills/SkillCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export default function SkillsPage() {
  const [domain, setDomain] = useState("media");
  const [crystallized, setCrystallized] = useState([]);
  const [loadingCsk, setLoadingCsk] = useState(true);
  const [testPrompts, setTestPrompts] = useState({});
  const [routeResults, setRouteResults] = useState({});
  const [routingId, setRoutingId] = useState(null);

  const activeDomain = SKILL_DOMAINS.find((d) => d.id === domain);
  const skills = SKILLS.filter((skill) => skill.domain === domain);

  useEffect(() => {
    api
      .listCrystallizedSkills()
      .then((res) => {
        const items = res.items || [];
        setCrystallized(items);
        const defaults = {};
        for (const item of items) {
          defaults[item.id] = "A $150 coat is 10% off and then 20% off again. What is the final price?";
        }
        setTestPrompts(defaults);
      })
      .catch(() => {})
      .finally(() => setLoadingCsk(false));
  }, []);

  async function handleTestRoute(skill) {
    const task = (testPrompts[skill.id] || "").trim();
    if (task.length < 3) return;
    setRoutingId(skill.id);
    try {
      const res = await api.routeCrystallizedSkill(skill.id, task);
      setRouteResults((prev) => ({ ...prev, [skill.id]: res }));
      if (res.skill) {
        setCrystallized((prev) => prev.map((s) => (s.id === skill.id ? res.skill : s)));
      }
      if (res.matched) {
        toast.success(`Routed in ${res.latency_ms}ms at 0 LLM calls`);
      } else {
        toast.info("Safely refused / escalated by wording gate (0 LLM calls)");
      }
    } catch (err) {
      toast.error(err?.message || "Routing test failed");
    } finally {
      setRoutingId(null);
    }
  }

  return (
    <div className="space-y-6 pb-10">
      <header className="space-y-1.5">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-primary" />
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            Capability Skills &amp; Zero-LLM Crystallizer
          </h1>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">
          Method packs injected into the chain engine and forges, paired with deterministic{" "}
          <code className="font-mono text-xs">@eyeoverthink/sva-gate/skill</code> zero-LLM routing.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {SKILL_DOMAINS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setDomain(item.id)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              domain === item.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            {item.label}
            <span className="ml-1.5 font-mono text-[10px] opacity-70">
              {SKILLS.filter((s) => s.domain === item.id).length}
            </span>
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-engine-border/30 bg-engine-bg/40 p-3.5 space-y-1">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-[10px] font-mono bg-card">
            {activeDomain.short} methods
          </Badge>
        </div>
        <p className="text-xs text-engine-fg leading-relaxed">{activeDomain.description}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {skills.map((skill) => (
          <SkillCard key={skill.id} skill={skill} />
        ))}
      </div>

      {/* Zero-LLM Skill Crystallizer Workbench */}
      <section className="space-y-3 pt-4 border-t border-border">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-stage-border" />
            <h2 className="text-base font-semibold text-foreground">
              Crystallized Zero-LLM Skill Binders
            </h2>
          </div>
          <Badge variant="outline" className="font-mono text-[10px] bg-stage-bg text-stage-fg border-stage-border/30">
            @eyeoverthink/sva-gate/skill · &lt;1ms · 0 LLM calls
          </Badge>
        </div>

        {loadingCsk ? (
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
          </div>
        ) : (
          <div className="grid gap-3">
            {crystallized.map((csk) => {
              const res = routeResults[csk.id];
              return (
                <Card key={csk.id} className="border-stage-border/30">
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="text-sm font-mono flex items-center gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-stage-border" />
                        {csk.name}
                      </CardTitle>
                      <div className="flex items-center gap-1.5 font-mono text-[10px]">
                        <Badge variant="outline" className="bg-stack-bg text-stack-fg border-stack-border/30">
                          LOO {csk.loo_passed}/{csk.loo_total}
                        </Badge>
                        <Badge variant="outline">
                          {csk.hits} hits · {csk.refusals} refused
                        </Badge>
                      </div>
                    </div>
                    <CardDescription className="text-xs">{csk.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    <div className="flex flex-wrap gap-2">
                      <Input
                        value={testPrompts[csk.id] || ""}
                        onChange={(e) =>
                          setTestPrompts((prev) => ({ ...prev, [csk.id]: e.target.value }))
                        }
                        placeholder="Test a fresh prompt (or try a sales tax / tip trap)..."
                        className="flex-1 min-w-[240px] text-xs h-8"
                      />
                      <Button
                        type="button"
                        size="sm"
                        className="h-8 gap-1 text-xs"
                        disabled={routingId === csk.id}
                        onClick={() => handleTestRoute(csk)}
                      >
                        {routingId === csk.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Play className="w-3 h-3" />
                        )}
                        Route (0 LLM)
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[10px]">
                      <button
                        type="button"
                        className="underline text-muted-foreground hover:text-foreground"
                        onClick={() =>
                          setTestPrompts((prev) => ({
                            ...prev,
                            [csk.id]: "A $150 coat is 10% off and then 20% off again. What is the final price?",
                          }))
                        }
                      >
                        Try valid prompt
                      </button>
                      <span className="text-muted-foreground">·</span>
                      <button
                        type="button"
                        className="underline text-muted-foreground hover:text-foreground"
                        onClick={() =>
                          setTestPrompts((prev) => ({
                            ...prev,
                            [csk.id]: "A $150 coat is 10% off and then 8% sales tax is added. What is the total?",
                          }))
                        }
                      >
                        Try near-miss tax trap
                      </button>
                    </div>
                    {res && (
                      <div
                        className={cn(
                          "rounded-lg border p-2.5 text-xs space-y-1 font-mono",
                          res.matched
                            ? "bg-stack-bg/40 border-stack-border/35 text-stack-fg"
                            : "bg-review-bg/40 border-review-border/35 text-review-fg"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 font-semibold">
                            {res.matched ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <ShieldAlert className="w-3.5 h-3.5" />
                            )}
                            {res.matched ? "ROUTED (0 LLM CALLS)" : "REFUSED / ESCALATED"}
                          </span>
                          <span>{res.latency_ms}ms</span>
                        </div>
                        {res.matched ? (
                          <pre className="text-[11px] whitespace-pre-wrap">{JSON.stringify(res.input, null, 2)}</pre>
                        ) : (
                          <p className="text-[11px]">{res.reason}</p>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
