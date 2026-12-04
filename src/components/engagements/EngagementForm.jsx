import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DEVICES, PATHS, TYPES, slugify } from "@/lib/engagement-template";
import { cn } from "@/lib/utils";

function Choice({ label, options, value, onChange }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{label}</label>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(o.id)}
            className={cn(
              "rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors",
              value === o.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function EngagementForm({ onCreate }) {
  const [form, setForm] = useState({
    customer_name: "",
    contact: "",
    website_url: "",
    notes: "",
    path: "built_for_you",
    deliverable_type: "app",
    device: "phone",
  });
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    if (!form.customer_name.trim()) return;
    setSaving(true);
    try {
      await onCreate({ ...form, customer_name: form.customer_name.trim(), slug: slugify(form.customer_name) });
      setForm((f) => ({ ...f, customer_name: "", contact: "", website_url: "", notes: "" }));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <Input placeholder="Customer name" value={form.customer_name} onChange={(e) => set("customer_name")(e.target.value)} />
        <Input placeholder="Phone or email" value={form.contact} onChange={(e) => set("contact")(e.target.value)} />
        <Input placeholder="Website or social URL" value={form.website_url} onChange={(e) => set("website_url")(e.target.value)} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Choice label="Path" options={PATHS} value={form.path} onChange={set("path")} />
        <Choice label="Type" options={TYPES} value={form.deliverable_type} onChange={set("deliverable_type")} />
        <Choice label="Device" options={DEVICES} value={form.device} onChange={set("device")} />
      </div>
      <Textarea placeholder="Intake notes, blockers, decisions needed" value={form.notes} onChange={(e) => set("notes")(e.target.value)} className="min-h-[70px] text-sm" />
      <Button type="submit" disabled={saving || !form.customer_name.trim()} className="gap-1.5">
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
        Start engagement
      </Button>
    </form>
  );
}