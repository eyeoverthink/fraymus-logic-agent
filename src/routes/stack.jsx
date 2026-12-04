import { useEffect, useState } from "react";
import { Bot, Brain, CheckCircle2, Code2, Layers, Loader2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "memory", label: "Memory Bridge", subtitle: "Ledger → memories", icon: Brain },
  { id: "fossil", label: "Verifier Loop", subtitle: "Proven code fossils", icon: Code2 },
  { id: "forged_tool", label: "Forge / Synthesize", subtitle: "New agents + workflows", icon: Wand2 },
];

export default function IntelligenceStackPage() {
  const [activeTab, setActiveTab] = useState("memory");
  const [artifacts, setArtifacts] = useState([]);
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [forgingKey, setForgingKey] = useState(null);

  async function loadStack() {
    setLoading(true);
    try {
      const [artRes, runRes] = await Promise.all([
        api.listStack({ limit: 80 }),
        api.listRuns({ status: "verified", limit: 12 }),
      ]);
      setArtifacts(artRes.items || []);
      setRuns(runRes.items || []);
    } catch (err) {
      toast.error(err?.message || "Could not load intelligence stack");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStack();
  }, []);

  async function handleForge(runId, target) {
    const key = `${runId}-${target}`;
    setForgingKey(key);
    try {
      const res = await api.forgeFromRun(runId, target);
      toast.success(`Synthesized ${target}: ${res.created.name}`);
      setActiveTab("forged_tool");
      await loadStack();
    } catch (err) {
      toast.error(err?.message || "Forge failed");
    } finally {
      setForgingKey(null);
    }
  }

  const filtered = artifacts.filter((a) => a.stack_type === activeTab);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Layers className="w-6 h-6 text-stack-border" />
          Chandra Intelligence Stack
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Verified ledger entries feed back into agent memories, proven code/media fossils, and newly forged agents &amp; workflows.
        </p>
      </div>

      {/* 3-Pillar Tabs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const count = artifacts.filter((a) => a.stack_type === tab.id).length;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "text-left rounded-xl p-4 border transition-all flex items-center justify-between gap-3",
                active
                  ? "bg-stack-bg border-stack-border text-stack-fg shadow-xs"
                  : "bg-card border-border text-foreground hover:bg-muted/50"
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon className="w-5 h-5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{tab.label}</div>
                  <div className="text-xs opacity-75 truncate">{tab.subtitle}</div>
                </div>
              </div>
              <span className="text-lg font-bold font-mono">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Forge Quick Launcher when on Forge tab */}
      {activeTab === "forged_tool" && runs.length > 0 && (
        <Card className="border-stack-border/35 bg-stack-bg/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Synthesize from Verified Chain Runs</CardTitle>
            <CardDescription className="text-xs">
              Turn any JEV-verified Logic Chain into a reusable Chandra Agent Slot or chain_run Workflow.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {runs.slice(0, 4).map((run) => (
              <div
                key={run.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-card border border-border p-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-foreground truncate">{run.title}</div>
                  <div className="text-[11px] font-mono text-muted-foreground">
                    {run.task_mode} · JEV {Math.round((run.jev_score || 0) * 100)}%
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs gap-1"
                    disabled={Boolean(forgingKey)}
                    onClick={() => handleForge(run.id, "agent")}
                  >
                    {forgingKey === `${run.id}-agent` ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Bot className="w-3 h-3" />
                    )}
                    Forge Agent
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs gap-1"
                    disabled={Boolean(forgingKey)}
                    onClick={() => handleForge(run.id, "workflow")}
                  >
                    {forgingKey === `${run.id}-workflow` ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Wand2 className="w-3 h-3" />
                    )}
                    Forge Workflow
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Artifacts Grid */}
      {loading ? (
        <div className="text-sm text-muted-foreground py-12 text-center">Loading intelligence stack...</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardHeader className="text-center py-10">
            <CardTitle className="text-base">No entries in this stack layer yet</CardTitle>
            <CardDescription>
              Run a Logic Chain, promote a ledger claim, or forge a new agent to populate this layer.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <Card key={item.id} className="border-border">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-sm font-semibold">{item.title}</CardTitle>
                  <Badge variant="outline" className="bg-stack-bg text-stack-fg border-stack-border/30 gap-1 font-mono text-[10px]">
                    <CheckCircle2 className="w-3 h-3" />
                    {item.jev_score ? `${Math.round(item.jev_score * 100)}%` : "Verified"}
                  </Badge>
                </div>
                <CardDescription className="text-xs">{item.summary}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <pre className="rounded-lg bg-muted/50 border border-border p-3 text-xs font-mono whitespace-pre-wrap overflow-x-auto text-foreground">
                  {item.content}
                </pre>
                <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground">
                  <span>{item.provenance}</span>
                  <span className="capitalize">{item.domain}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
