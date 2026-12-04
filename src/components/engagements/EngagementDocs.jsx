import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const DOCS = [
  { key: "brief_md", label: "Prep brief" },
  { key: "proposal_md", label: "Proposal / SOW" },
  { key: "handoff_md", label: "Handoff sheet" },
];

export default function EngagementDocs({ engagement, onChange }) {
  const [busy, setBusy] = useState(false);
  const hasDocs = DOCS.some((d) => engagement[d.key]);

  async function handleDraft() {
    setBusy(true);
    try {
      const fields = await api.draftEngagementDocs(engagement.id);
      onChange(fields);
      toast.success("Documents drafted");
    } catch (err) {
      toast.error(err?.message || "Drafting failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-lg border border-border bg-card p-3 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h4 className="text-sm font-semibold text-foreground">Documents</h4>
        <Button size="sm" onClick={handleDraft} disabled={busy} className="gap-1.5">
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          {hasDocs ? "Redraft" : "Draft brief, proposal & handoff"}
        </Button>
      </div>
      {hasDocs ? (
        <Tabs defaultValue="brief_md">
          <TabsList>
            {DOCS.map((d) => (
              <TabsTrigger key={d.key} value={d.key} className="text-xs">
                {d.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {DOCS.map((d) => (
            <TabsContent key={d.key} value={d.key}>
              <div className="prose prose-sm max-w-none text-sm text-foreground [&_h1]:text-base [&_h2]:text-sm [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 space-y-2">
                <ReactMarkdown>{engagement[d.key] || "_Not drafted yet._"}</ReactMarkdown>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      ) : (
        <p className="text-xs text-muted-foreground">
          Uses the path, type, device and notes above. No prices are written into proposals.
        </p>
      )}
    </div>
  );
}
