import { Checkbox } from "@/components/ui/checkbox";
import { RUNBOOK, parseChecklist, visibleItems } from "@/lib/engagement-template";

export default function ChecklistPanel({ engagement, onToggle }) {
  const checked = parseChecklist(engagement);

  return (
    <div className="grid gap-3 md:grid-cols-2">
      {RUNBOOK.map((stage) => {
        const items = visibleItems(stage, engagement);
        const done = items.filter((i) => checked[i.id]).length;
        return (
          <div key={stage.id} className="rounded-lg border border-border bg-card p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-foreground">{stage.title}</h4>
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                {stage.tool} · {done}/{items.length}
              </span>
            </div>
            <ul className="space-y-1.5">
              {items.map((item) => (
                <li key={item.id} className="flex items-start gap-2">
                  <Checkbox
                    id={`${engagement.id}-${item.id}`}
                    checked={Boolean(checked[item.id])}
                    onCheckedChange={(v) => onToggle(item.id, Boolean(v))}
                    className="mt-0.5"
                  />
                  <label
                    htmlFor={`${engagement.id}-${item.id}`}
                    className="text-xs leading-snug text-foreground cursor-pointer"
                  >
                    {item.text}
                  </label>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}