import { useEffect, useState } from "react";
import { Bot, Cpu, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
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

const ROLES = ["All", "Architect", "Algorithm", "Critic", "Integrator", "Reviewer", "Specialist"];

export default function FleetPage() {
  const [agents, setAgents] = useState([]);
  const [ollamaInfo, setOllamaInfo] = useState(null);
  const [wiringOllama, setWiringOllama] = useState(false);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState("All");
  const [openCreate, setOpenCreate] = useState(false);
  const [form, setForm] = useState({
    name: "",
    role: "Specialist",
    domain: "software",
    model_hint: "FRAYMUS-Custom",
    jev_weight: 1.0,
    system_prompt: "",
  });

  async function loadAgents() {
    setLoading(true);
    try {
      const res = await api.listFleet({ role: roleFilter !== "All" ? roleFilter : undefined });
      setAgents(res.items || []);
    } catch (err) {
      toast.error(err?.message || "Could not load agent fleet");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAgents();
  }, [roleFilter]);

  useEffect(() => {
    api
      .getOllamaModels()
      .then((res) => setOllamaInfo(res))
      .catch(() => {});
  }, []);

  async function handleWireOllama() {
    setWiringOllama(true);
    try {
      const res = await api.wireOllamaFleet({ set_global_provider: false });
      toast.success(
        `Wired ${res.slots_updated} slots across ${res.models_discovered} local Ollama models (${res.assignments.byRole.Architect} / ${res.assignments.byRole.Critic})`
      );
      await loadAgents();
    } catch (err) {
      toast.error(err?.message || "Could not auto-wire local Ollama fleet");
    } finally {
      setWiringOllama(false);
    }
  }

  async function toggleActive(agent) {
    const updated = await api.updateAgent(agent.id, { is_active: !agent.is_active });
    setAgents((prev) => prev.map((a) => (a.id === agent.id ? updated : a)));
    toast.success(`${agent.name} ${updated.is_active ? "activated" : "paused"}`);
  }

  async function handleDelete(agent) {
    await api.deleteAgent(agent.id);
    setAgents((prev) => prev.filter((a) => a.id !== agent.id));
    toast.success(`Removed ${agent.name} (${agent.slot_code})`);
  }

  async function handleCreateAgent(e) {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      const created = await api.createAgent({
        ...form,
        name: form.name.trim(),
        jev_weight: Number(form.jev_weight) || 1.0,
      });
      toast.success(`Added ${created.name} (${created.slot_code}) to Chandra Fleet`);
      setForm({
        name: "",
        role: "Specialist",
        domain: "software",
        model_hint: "FRAYMUS-Custom",
        jev_weight: 1.0,
        system_prompt: "",
      });
      setOpenCreate(false);
      await loadAgents();
    } catch (err) {
      toast.error(err?.message || "Could not create agent slot");
    }
  }

  const activeCount = agents.filter((a) => a.is_active).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Bot className="w-6 h-6 text-system-border" />
            Chandra Agent Fleet
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {agents.length} registered agent slots ({activeCount} active) — system prompts &amp; JEV weights are actively wired into pipeline stages and review voting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ollamaInfo?.online && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleWireOllama}
              disabled={wiringOllama}
              className="gap-1.5 border-stage-border/40 bg-stage-bg/60 text-stage-fg"
            >
              {wiringOllama ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Cpu className="w-3.5 h-3.5" />}
              Auto-Wire {ollamaInfo.models?.length || 0} Local Ollama Models
            </Button>
          )}
          <Dialog open={openCreate} onOpenChange={setOpenCreate}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1.5">
              <Plus className="w-4 h-4" />
              Register Agent Slot
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Register New Fleet Slot</DialogTitle>
              <DialogDescription>
                Add a specialized agent to Chandra&apos;s fleet. Slot codes are auto-assigned uniquely in SQLite.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateAgent} className="space-y-3 pt-2">
              <Input
                placeholder="Agent name (e.g. Chandra-Shader-Arch)"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  {ROLES.filter((r) => r !== "All").map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <select
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                  value={form.domain}
                  onChange={(e) => setForm({ ...form, domain: e.target.value })}
                >
                  <option value="software">Software</option>
                  <option value="media">Media</option>
                  <option value="research">Research</option>
                  <option value="core">Core</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  placeholder="provider:model (e.g. openai:gpt-4o-mini)"
                  value={form.model_hint}
                  onChange={(e) => setForm({ ...form, model_hint: e.target.value })}
                />
                <Input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="3.0"
                  placeholder="JEV weight (e.g. 1.2)"
                  value={form.jev_weight}
                  onChange={(e) => setForm({ ...form, jev_weight: e.target.value })}
                />
              </div>
              <Textarea
                placeholder="System instructions for this agent slot..."
                value={form.system_prompt}
                onChange={(e) => setForm({ ...form, system_prompt: e.target.value })}
                rows={3}
              />
              <Button type="submit" className="w-full">Save Agent Slot</Button>
            </form>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      {ollamaInfo?.online && ollamaInfo.models?.length > 0 && (
        <Card className="border-stage-border/35 bg-stage-bg/25">
          <CardContent className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="space-y-1">
              <div className="font-semibold text-foreground flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-primary" />
                Local Ollama Live ({ollamaInfo.models.length} open-weights models on {ollamaInfo.baseUrl})
              </div>
              <div className="flex flex-wrap gap-1">
                {ollamaInfo.models.slice(0, 8).map((m) => (
                  <Badge key={m.name} variant="outline" className="font-mono text-[10px] bg-card">
                    {m.name}
                  </Badge>
                ))}
              </div>
            </div>
            <span className="text-[11px] text-muted-foreground">
              Click <strong>Auto-Wire</strong> to route Architect, Critic, Integrator &amp; MD-01..05 across distinct local weights at $0 cost.
            </span>
          </CardContent>
        </Card>
      )}

      {/* Role Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        {ROLES.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRoleFilter(r)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors",
              roleFilter === r
                ? "bg-system-bg text-system-fg border-system-border/40"
                : "bg-card text-muted-foreground border-border hover:text-foreground"
            )}
          >
            {r}
          </button>
        ))}
      </div>

      {/* Fleet Grid */}
      {loading ? (
        <div className="text-sm text-muted-foreground py-12 text-center">Loading Chandra Agent Fleet...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {agents.map((agent) => (
            <Card key={agent.id} className={cn("border", !agent.is_active && "opacity-65")}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-mono text-system-fg bg-system-bg px-1.5 py-0.5 rounded">
                        {agent.slot_code}
                      </span>
                      {agent.is_forged && (
                        <Badge variant="outline" className="text-[10px] bg-stack-bg text-stack-fg border-stack-border/30 gap-0.5">
                          <Sparkles className="w-2.5 h-2.5" />
                          Forged
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="text-sm mt-1.5 truncate">{agent.name}</CardTitle>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Switch
                      checked={Boolean(agent.is_active)}
                      onCheckedChange={() => toggleActive(agent)}
                      aria-label={`Toggle ${agent.name}`}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      aria-label={`Delete ${agent.name}`}
                      onClick={() => handleDelete(agent)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 pt-1">
                  <Badge variant="secondary" className="text-[10px] font-mono">{agent.role}</Badge>
                  <Badge variant="outline" className="text-[10px] capitalize">{agent.domain}</Badge>
                  <span className="text-[10px] font-mono text-muted-foreground ml-auto">
                    JEV {agent.jev_weight ?? 1.0}x
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <CardDescription className="text-xs line-clamp-2 leading-relaxed">
                  {agent.system_prompt}
                </CardDescription>
                <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground pt-2 border-t border-border/60">
                  <span>{agent.model_hint}</span>
                  <span>{agent.runs_completed || 0} runs</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
