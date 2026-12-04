import { useEffect, useState } from "react";
import { Briefcase, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { RULES } from "@/lib/engagement-template";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import EngagementForm from "@/components/engagements/EngagementForm";
import EngagementCard from "@/components/engagements/EngagementCard";

export default function EngagementsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .listEngagements()
      .then((res) => {
        if (active) setItems(res.items || []);
      })
      .catch((err) => toast.error(err?.message || "Could not load engagements"))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreate(data) {
    const created = await api.createEngagement(data);
    setItems((prev) => [created, ...prev]);
    toast.success("Engagement started");
  }

  async function handleDelete(item) {
    await api.deleteEngagement(item.id);
    setItems((prev) => prev.filter((x) => x.id !== item.id));
    toast.success("Engagement deleted");
  }

  const replace = (next) => setItems((prev) => prev.map((x) => (x.id === next.id ? next : x)));

  return (
    <div className="space-y-5 pb-10">
      <header className="space-y-1.5">
        <div className="flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-primary" />
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">Engagements</h1>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">
          Intake → Home → Live link → Delivery → Care. Pick a path (Ready-Made, Built For You, Learn to
          Build), a type (content, media, app, agent) and work the runbook per customer.
        </p>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {RULES.map((r) => (
            <Badge key={r} variant="outline" className="gap-1 text-[10px] font-normal">
              <ShieldCheck className="w-3 h-3" /> {r}
            </Badge>
          ))}
        </div>
      </header>

      <Card className="border-engine-border/30">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">New engagement</CardTitle>
          <CardDescription className="text-xs">The slug becomes the live link: slug.yourdomain.</CardDescription>
        </CardHeader>
        <CardContent>
          <EngagementForm onCreate={handleCreate} />
        </CardContent>
      </Card>

      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">Pipeline</h2>
          <Badge variant="outline" className="text-[10px] font-mono">{items.length} clients</Badge>
        </div>
        {loading ? (
          <div className="flex justify-center py-12 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-6 text-center text-xs text-muted-foreground">
              No engagements yet. Start one above to get its runbook.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <EngagementCard key={item.id} engagement={item} onChange={replace} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
