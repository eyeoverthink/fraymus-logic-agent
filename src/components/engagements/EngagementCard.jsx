import { useState } from "react";
import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import ChecklistPanel from "@/components/engagements/ChecklistPanel";
import EngagementDocs from "@/components/engagements/EngagementDocs";
import LiveLinkQR from "@/components/engagements/LiveLinkQR";
import { OWNERSHIP, PATHS, STAGES, TYPES, labelOf, parseChecklist, progressOf } from "@/lib/engagement-template";

const SELECT_CLASS =
  "w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

export default function EngagementCard({ engagement, onChange, onDelete }) {
  const [open, setOpen] = useState(false);
  const { done, total } = progressOf(engagement);
  const pct = total ? Math.round((done / total) * 100) : 0;

  async function patch(fields) {
    onChange({ ...engagement, ...fields });
    await api.updateEngagement(engagement.id, fields);
  }

  function toggle(id, value) {
    const next = { ...parseChecklist(engagement), [id]: value };
    return patch({ checklist_json: JSON.stringify(next) });
  }

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-semibold text-foreground truncate">{engagement.customer_name}</h3>
            <Badge variant="outline" className="text-[10px] font-mono">{engagement.slug}</Badge>
            <Badge variant="secondary" className="text-[10px]">{labelOf(PATHS, engagement.path)}</Badge>
            <Badge variant="secondary" className="text-[10px]">{labelOf(TYPES, engagement.deliverable_type)}</Badge>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-40 rounded-full bg-muted overflow-hidden">
              <div className="h-full bg-stage-border" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-[11px] font-mono text-muted-foreground">{done}/{total}</span>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <select
            aria-label="Pipeline stage"
            value={engagement.stage || "intake"}
            onChange={(e) => patch({ stage: e.target.value })}
            className={SELECT_CLASS}
          >
            {STAGES.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
          <Button variant="ghost" size="icon" aria-label={open ? "Collapse" : "Expand"} onClick={() => setOpen(!open)}>
            {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      {open && (
        <div className="space-y-3 pt-1">
          <div className="grid gap-2 sm:grid-cols-3">
            <Input
              placeholder="Live URL (https://slug.domain)"
              defaultValue={engagement.live_url || ""}
              onBlur={(e) => e.target.value !== (engagement.live_url || "") && patch({ live_url: e.target.value })}
            />
            <select
              aria-label="Ownership option"
              value={engagement.ownership || "undecided"}
              onChange={(e) => patch({ ownership: e.target.value })}
              className={SELECT_CLASS}
            >
              {OWNERSHIP.map((o) => (
                <option key={o.id} value={o.id}>Ownership: {o.label}</option>
              ))}
            </select>
            <div className="text-[11px] text-muted-foreground self-center">
              {engagement.contact || "No contact saved"}
            </div>
          </div>
          <LiveLinkQR engagement={engagement} />
          <Textarea
            placeholder="Notes · blockers · decisions needed"
            defaultValue={engagement.notes || ""}
            onBlur={(e) => e.target.value !== (engagement.notes || "") && patch({ notes: e.target.value })}
            className="min-h-[64px] text-sm"
          />
          <ChecklistPanel engagement={engagement} onToggle={toggle} />
          <EngagementDocs engagement={engagement} onChange={(fields) => onChange({ ...engagement, ...fields })} />
          <div className="flex justify-end">
            <Button variant="ghost" size="sm" className="text-destructive gap-1.5" onClick={() => onDelete(engagement)}>
              <Trash2 className="w-3.5 h-3.5" /> Delete engagement
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
