import { useEffect, useState } from "react";
import { Activity, Loader2, Play, Plus, RefreshCw, Trash2, Workflow } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const SEVERITY_STYLES = {
  info: "bg-system-bg text-system-fg border-system-border/30",
  warning: "bg-review-bg text-review-fg border-review-border/35",
  success: "bg-stack-bg text-stack-fg border-stack-border/30",
  error: "bg-destructive/15 text-destructive border-destructive/30",
};

export default function BusAndWorkflowsPage() {
  const [events, setEvents] = useState([]);
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [runningWfId, setRunningWfId] = useState(null);
  const [openCreate, setOpenCreate] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    trigger_type: "manual",
    trigger_event: "chain.manual.trigger",
    task_mode: "software",
    prompt_template: "",
    auto_promote_memory: true,
    auto_verify_fossil: true,
    jev_threshold: 0.85,
  });

  async function loadData() {
    setLoading(true);
    try {
      const [evRes, wfRes] = await Promise.all([
        api.listBusEvents({ limit: 50 }),
        api.listWorkflows(),
      ]);
      setEvents(evRes.items || []);
      setWorkflows(wfRes.items || []);
    } catch (err) {
      toast.error(err?.message || "Could not load bus data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleRunWorkflow(wf) {
    setRunningWfId(wf.id);
    try {
      const res = await api.runWorkflow(wf.id);
      toast.success(`Workflow "${wf.name}" completed (${Math.round((res.run.jev_score || 0) * 100)}% JEV)`);
      await loadData();
    } catch (err) {
      toast.error(err?.message || "Workflow execution failed");
    } finally {
      setRunningWfId(null);
    }
  }

  async function toggleStatus(wf) {
    const nextStatus = wf.status === "active" ? "paused" : "active";
    const updated = await api.updateWorkflow(wf.id, { status: nextStatus });
    setWorkflows((prev) => prev.map((item) => (item.id === wf.id ? updated : item)));
    toast.success(`Workflow "${wf.name}" ${nextStatus}`);
  }

  async function handleDeleteWorkflow(wf) {
    await api.deleteWorkflow(wf.id);
    setWorkflows((prev) => prev.filter((item) => item.id !== wf.id));
    toast.success(`Deleted workflow "${wf.name}"`);
  }

  async function handleCreateWorkflow(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.prompt_template.trim()) return;
    try {
      await api.createWorkflow({
        ...form,
        jev_threshold: Number(form.jev_threshold) || 0.85,
      });
      toast.success(`Created chain_run workflow "${form.name}"`);
      setForm({
        name: "",
        description: "",
        trigger_type: "manual",
        trigger_event: "chain.manual.trigger",
        task_mode: "software",
        prompt_template: "",
        auto_promote_memory: true,
        auto_verify_fossil: true,
        jev_threshold: 0.85,
      });
      setOpenCreate(false);
      await loadData();
    } catch (err) {
      toast.error(err?.message || "Could not create workflow");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Activity className="w-6 h-6 text-system-border" />
            Live Bus &amp; Workflow Engine
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Chandra <code className="font-mono text-xs">chain.*</code> telemetry stream paired with reactive <code className="font-mono text-xs">chain_run</code> workflow nodes.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadData} className="gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </Button>
          <Dialog open={openCreate} onOpenChange={setOpenCreate}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1.5">
                <Plus className="w-4 h-4" />
                New chain_run Node
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create chain_run Workflow</DialogTitle>
                <DialogDescription>
                  Define a reusable FRAYMUS Logic Chain node. Active <code className="font-mono">chain_event</code> nodes react automatically to matching bus events.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateWorkflow} className="space-y-3 pt-2">
                <Input
                  placeholder="Workflow name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
                <Input
                  placeholder="Short description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                    value={form.trigger_type}
                    onChange={(e) => setForm({ ...form, trigger_type: e.target.value })}
                  >
                    <option value="manual">Manual trigger</option>
                    <option value="chain_event">Reactive chain_event</option>
                    <option value="schedule">Scheduled</option>
                  </select>
                  <select
                    className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                    value={form.task_mode}
                    onChange={(e) => setForm({ ...form, task_mode: e.target.value })}
                  >
                    <option value="software">Software &amp; Code</option>
                    <option value="media">Media Creation</option>
                    <option value="research">Research &amp; Agentic</option>
                  </select>
                </div>
                <Input
                  placeholder="Trigger event (e.g. chain.fossil.verified)"
                  value={form.trigger_event}
                  onChange={(e) => setForm({ ...form, trigger_event: e.target.value })}
                />
                <Textarea
                  placeholder="Prompt template executed by the 4-stage Logic Chain..."
                  value={form.prompt_template}
                  onChange={(e) => setForm({ ...form, prompt_template: e.target.value })}
                  rows={3}
                  required
                />
                <Button type="submit" className="w-full">Save Workflow Node</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Workflow Engine */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Workflow className="w-4 h-4 text-system-border" />
              Workflow Engine (chain_run nodes)
            </CardTitle>
            <CardDescription className="text-xs">
              Active <code className="font-mono">chain_event</code> nodes auto-trigger when their event fires on the Live Bus.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <div className="text-xs text-muted-foreground py-8 text-center">Loading workflows...</div>
            ) : workflows.length === 0 ? (
              <div className="text-xs text-muted-foreground py-8 text-center">No workflow nodes yet.</div>
            ) : (
              workflows.map((wf) => (
                <div
                  key={wf.id}
                  className={cn("rounded-xl border border-border p-3.5 space-y-2.5 bg-card", wf.status === "paused" && "opacity-65")}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-foreground">{wf.name}</div>
                      <p className="text-xs text-muted-foreground mt-0.5">{wf.description}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Switch
                        checked={wf.status === "active"}
                        onCheckedChange={() => toggleStatus(wf)}
                        aria-label={`Toggle ${wf.name}`}
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1"
                        disabled={runningWfId === wf.id}
                        onClick={() => handleRunWorkflow(wf)}
                      >
                        {runningWfId === wf.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                        Run
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        aria-label={`Delete ${wf.name}`}
                        onClick={() => handleDeleteWorkflow(wf)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                    <Badge variant="outline" className="bg-system-bg text-system-fg border-system-border/30">
                      {wf.trigger_type}: {wf.trigger_event || "manual"}
                    </Badge>
                    <Badge variant="secondary" className="capitalize">{wf.task_mode}</Badge>
                    <span className="text-muted-foreground ml-auto">
                      JEV ≥ {Math.round((wf.jev_threshold || 0.85) * 100)}% · {wf.run_count || 0} runs
                    </span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Agent Live Bus */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="w-4 h-4 text-system-border" />
              Agent Live Bus (chain.* events)
            </CardTitle>
            <CardDescription className="text-xs">
              Chronological event stream across Chain Engine, Ledger, JEV Review, and Chandra Stack.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[540px] overflow-y-auto">
            {loading ? (
              <div className="text-xs text-muted-foreground py-8 text-center">Loading bus stream...</div>
            ) : events.length === 0 ? (
              <div className="text-xs text-muted-foreground py-8 text-center">No bus events recorded yet.</div>
            ) : (
              events.map((ev) => (
                <div key={ev.id} className="rounded-lg border border-border p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-foreground">{ev.event_type}</span>
                    <Badge
                      variant="outline"
                      className={cn("text-[10px] font-mono", SEVERITY_STYLES[ev.severity] || SEVERITY_STYLES.info)}
                    >
                      {ev.source_system}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground leading-relaxed">{ev.payload_summary}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
