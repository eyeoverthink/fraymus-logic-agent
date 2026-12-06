import { useEffect, useState } from "react";
import {
  Briefcase,
  CheckCircle2,
  Download,
  ExternalLink,
  FolderGit2,
  Loader2,
  Package,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function AgencyFactoryHubPanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");

  // 1. Discovery Copilot form
  const [clientName, setClientName] = useState("Northwind Oakland Coffee");
  const [sourceCode, setSourceCode] = useState("biz-f");
  const [notes, setNotes] = useState(
    "We waste 6 hours every week manually editing social video promos and answering repeat customer emails. We want to learn agentic tools and build an automated intake portal we actually own."
  );

  // 2. Standalone Agent Workspace Factory form
  const [bizName, setBizName] = useState("Northwind Goods");
  const [bizModel, setBizModel] = useState("Local specialty retail & creator media");
  const [agentNames, setAgentNames] = useState("Harbor, Beacon, Keystone");
  const [selectedComps, setSelectedComps] = useState(["server", "sqlite", "auth", "mcp", "snapshots"]);

  async function refresh() {
    try {
      const data = await api.getAgencyFactoryContext();
      setCtx(data);
    } catch (err) {
      toast.error(err.message || "Failed to load Agency Factory Hub");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleDiscoveryBrief() {
    setBusy("lead");
    try {
      const { lead } = await api.createDiscoveryBrief({
        client_name: clientName,
        source_code: sourceCode,
        notes,
      });
      toast.success(`Discovery Brief created: Class ${lead.categories.map((c) => c.code).join("+")}`);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Discovery brief failed");
    } finally {
      setBusy("");
    }
  }

  async function handlePromoteLead(id) {
    setBusy(id);
    try {
      await api.promoteDiscoveryLead(id);
      toast.success("Lead promoted to /engagements!");
      await refresh();
    } catch (err) {
      toast.error(err.message || "Promote failed");
    } finally {
      setBusy("");
    }
  }

  async function handleGenerateWorkspace() {
    setBusy("wksp");
    try {
      const { workspace } = await api.generateAgentWorkspace({
        business_name: bizName,
        business_model: bizModel,
        agent_names: agentNames.split(",").map((s) => s.trim()).filter(Boolean),
        components: selectedComps,
      });
      toast.success(`Generated Owned Agent Workspace (${workspace.agents.length} agents · ${workspace.zip_kb} KB .zip)`);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Workspace export failed");
    } finally {
      setBusy("");
    }
  }

  function toggleComp(id) {
    setSelectedComps((prev) => (prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id]));
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground p-6">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Discovery Copilot, Agent Factory &amp; ECS Mission Hub...
      </div>
    );
  }

  const ecsSum = ctx?.ecs_summary || { total: 0, green: 0, yellow: 0, red: 0 };

  return (
    <div className="space-y-4">
      <Card className="border-sky-500/35">
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-sky-500" />
                Client Discovery Copilot, Owned Agent Factory &amp; ECS Mission Hub (v6.9.0)
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Public No-Login Lead Funnel (/intake) with ?src= Attribution &amp; A/B/C Opportunity Classifier · Standalone Least-Privilege Agent Workspace .zip Generator · Data-Driven ECS Module Audit Board.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline" className="text-[10px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/35">
                ECS Modules: {ecsSum.green}/{ecsSum.total} GREEN
              </Badge>
              <a
                href={ctx?.public_intake_url || "/intake?src=biz-f"}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded bg-sky-600 hover:bg-sky-700 text-white px-2.5 py-1 text-xs font-semibold"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Open Public /intake Page
              </a>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Client Discovery Copilot */}
        <Card className="lg:col-span-5 border-sky-500/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-sky-500" /> Client Discovery &amp; A/B/C Classifier
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="text-[10px] font-medium text-muted-foreground">Client / Lead Name</label>
                <Input value={clientName} onChange={(e) => setClientName(e.target.value)} className="h-7 text-xs mt-0.5" />
              </div>
              <div>
                <label className="text-[10px] font-medium text-muted-foreground">?src= Code</label>
                <Input value={sourceCode} onChange={(e) => setSourceCode(e.target.value)} className="h-7 text-xs mt-0.5 font-mono" />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-medium text-muted-foreground">Client Notes / Call Transcript</label>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="text-xs mt-0.5" />
            </div>
            <Button onClick={handleDiscoveryBrief} disabled={busy === "lead"} size="sm" className="w-full h-8 text-xs bg-sky-600 hover:bg-sky-700 text-white">
              {busy === "lead" ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 mr-1" />}
              Classify A/B/C Opportunity &amp; Extract Verbatim Quotes
            </Button>

            <div className="space-y-2 pt-1 max-h-56 overflow-y-auto">
              {(ctx?.leads || []).slice(0, 4).map((l) => (
                <div key={l.id} className="rounded border p-2 bg-muted/20 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-semibold truncate">{l.client_name}</span>
                    <div className="flex items-center gap-1">
                      {(l.categories || []).map((c) => (
                        <Badge key={c.code} variant="outline" className="text-[9px] font-mono px-1 py-0 bg-sky-500/10 text-sky-600 border-sky-500/30">
                          {c.code}
                        </Badge>
                      ))}
                      {l.stage !== "promoted" ? (
                        <Button size="sm" variant="outline" className="h-5 text-[10px] px-1.5" onClick={() => handlePromoteLead(l.id)} disabled={busy === l.id}>
                          Promote
                        </Button>
                      ) : (
                        <Badge variant="outline" className="text-[9px] font-mono bg-emerald-500/10 text-emerald-600">Promoted ✓</Badge>
                      )}
                    </div>
                  </div>
                  {l.verbatim_pain_quotes?.[0] && (
                    <p className="text-[10px] italic text-muted-foreground line-clamp-2">&ldquo;{l.verbatim_pain_quotes[0]}&rdquo;</p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Middle: Standalone Owned Agent Workspace Factory */}
        <Card className="lg:col-span-4 border-violet-500/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <Package className="w-4 h-4 text-violet-500" /> Owned Agent Workspace Factory
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <div>
              <label className="text-[10px] font-medium text-muted-foreground">Business / Workspace Name</label>
              <Input value={bizName} onChange={(e) => setBizName(e.target.value)} className="h-7 text-xs mt-0.5" />
            </div>
            <div>
              <label className="text-[10px] font-medium text-muted-foreground">Business Model</label>
              <Input value={bizModel} onChange={(e) => setBizModel(e.target.value)} className="h-7 text-xs mt-0.5" />
            </div>
            <div>
              <label className="text-[10px] font-medium text-muted-foreground">Agent Roster (comma-separated, 1–5)</label>
              <Input value={agentNames} onChange={(e) => setAgentNames(e.target.value)} className="h-7 text-xs mt-0.5 font-mono" />
            </div>
            <div className="flex flex-wrap gap-1">
              {(ctx?.ecs_components || []).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleComp(c.id)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                    selectedComps.includes(c.id)
                      ? "bg-violet-600 text-white border-violet-600"
                      : "bg-muted/40 text-muted-foreground border-border"
                  }`}
                >
                  {c.id}
                </button>
              ))}
            </div>
            <Button onClick={handleGenerateWorkspace} disabled={busy === "wksp"} size="sm" className="w-full h-8 text-xs bg-violet-600 hover:bg-violet-700 text-white">
              {busy === "wksp" ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Download className="w-3.5 h-3.5 mr-1" />}
              Export Owned Node.js Workspace .zip
            </Button>

            <div className="space-y-1.5 pt-1 max-h-48 overflow-y-auto">
              {(ctx?.workspaces || []).slice(0, 4).map((w) => (
                <div key={w.id} className="rounded border p-2 bg-muted/20 text-xs flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{w.business_name}</div>
                    <div className="text-[10px] font-mono text-muted-foreground">
                      {w.agents?.length} agents · {w.license_id} · {w.zip_kb} KB
                    </div>
                  </div>
                  <a href={w.zip_url} download className="inline-flex items-center gap-1 rounded bg-violet-600 text-white px-2 py-0.5 text-[10px] font-semibold shrink-0">
                    <Download className="w-3 h-3" /> .zip
                  </a>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Right: Data-Driven ECS Mission & Module Health Board */}
        <Card className="lg:col-span-3 border-emerald-500/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <FolderGit2 className="w-4 h-4 text-emerald-500" /> ECS Mission Board
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 max-h-[380px] overflow-y-auto">
            {(ctx?.ecs_modules || []).map((m) => (
              <div key={m.id} className="rounded border p-2 text-xs bg-background space-y-0.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-semibold text-[11px] truncate">{m.name}</span>
                  <Badge
                    variant="outline"
                    className={`text-[9px] font-mono px-1 py-0 shrink-0 ${
                      m.status === "GREEN"
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35"
                        : m.status === "YELLOW"
                        ? "bg-amber-500/15 text-amber-700 border-amber-500/35"
                        : "bg-destructive/15 text-destructive border-destructive/35"
                    }`}
                  >
                    <CheckCircle2 className="w-2.5 h-2.5 mr-0.5 inline" /> {m.status}
                  </Badge>
                </div>
                <div className="text-[10px] font-mono text-muted-foreground">
                  {m.wave} · {m.checks}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
