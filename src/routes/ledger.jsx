import { useEffect, useState } from "react";
import { AlertTriangle, BookMarked, CheckCircle2, Search, ShieldAlert, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const TYPES = ["all", "warning", "claim", "algorithm", "artifact", "evidence"];

export default function LedgerPage() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("all");
  const [warningsOnly, setWarningsOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [promotingId, setPromotingId] = useState(null);

  async function loadEntries() {
    setLoading(true);
    try {
      const res = await api.listLedger({
        entry_type: typeFilter !== "all" ? typeFilter : undefined,
        never_drop: warningsOnly ? "true" : undefined,
        limit: 80,
      });
      setEntries(res.items || []);
    } catch (err) {
      toast.error(err?.message || "Could not load ledger");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEntries();
  }, [typeFilter, warningsOnly]);

  async function handlePromote(id) {
    setPromotingId(id);
    try {
      await api.promoteLedger(id);
      toast.success("Promoted entry to Chandra Memory Bridge");
      await loadEntries();
    } catch (err) {
      toast.error(err?.message || "Promotion failed");
    } finally {
      setPromotingId(null);
    }
  }

  const visible = query.trim()
    ? entries.filter(
        (e) =>
          e.content?.toLowerCase().includes(query.toLowerCase()) ||
          e.dedup_key?.toLowerCase().includes(query.toLowerCase()) ||
          e.chain_title?.toLowerCase().includes(query.toLowerCase())
      )
    : entries;

  const warningCount = entries.filter((e) => e.never_drop).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <BookMarked className="w-6 h-6 text-ledger-border" />
            Accumulated Ledger
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            SQLite-indexed evidence store with deterministic deduplication and never-drop Critic warnings.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="bg-review-bg text-review-fg border-review-border/35 font-mono">
            <ShieldAlert className="w-3.5 h-3.5 mr-1" />
            {warningCount} Never-Drop Locked
          </Badge>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ledger claims, dedup keys, or runs..."
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-medium capitalize border transition-colors",
                  typeFilter === t
                    ? "bg-ledger-bg text-ledger-fg border-ledger-border/40"
                    : "bg-card text-muted-foreground border-border hover:text-foreground"
                )}
              >
                {t}
              </button>
            ))}
          </div>
          <Button
            size="sm"
            variant={warningsOnly ? "destructive" : "outline"}
            onClick={() => setWarningsOnly((v) => !v)}
            className="gap-1.5"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Never-Drop Only
          </Button>
        </CardContent>
      </Card>

      {/* Ledger List */}
      {loading ? (
        <div className="text-sm text-muted-foreground py-12 text-center">Loading accumulated ledger...</div>
      ) : visible.length === 0 ? (
        <Card>
          <CardHeader className="text-center py-10">
            <CardTitle className="text-base">No ledger entries match this filter</CardTitle>
            <CardDescription>Execute a Logic Chain run to record provenance-tracked claims and warnings.</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="space-y-3">
          {visible.map((entry) => (
            <Card
              key={entry.id}
              className={cn(
                "border transition-colors",
                entry.never_drop ? "border-review-border/40 bg-review-bg/25" : "border-border"
              )}
            >
              <CardContent className="p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {entry.never_drop ? (
                      <Badge variant="destructive" className="font-mono text-[10px]">
                        NEVER-DROP WARNING
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="capitalize font-mono text-[10px]">
                        {entry.entry_type}
                      </Badge>
                    )}
                    <Badge variant="outline" className="bg-stage-bg text-stage-fg border-stage-border/30 font-mono text-[10px]">
                      {entry.source_stage} · Pass {entry.pass_number || 2}
                    </Badge>
                    <span className="text-xs font-mono text-muted-foreground">
                      dedup:{entry.dedup_key}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {entry.status === "promoted" ? (
                      <Badge variant="outline" className="bg-stack-bg text-stack-fg border-stack-border/30 gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Promoted to Memory
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs gap-1"
                        disabled={promotingId === entry.id}
                        onClick={() => handlePromote(entry.id)}
                      >
                        <Sparkles className="w-3 h-3" />
                        {promotingId === entry.id ? "Promoting..." : "Promote to Memory"}
                      </Button>
                    )}
                  </div>
                </div>

                <p className="text-sm text-foreground leading-relaxed">{entry.content}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground pt-1 border-t border-border/60">
                  <span className="font-mono">{entry.provenance}</span>
                  <span>Run: {entry.chain_title || entry.chain_run_id}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
