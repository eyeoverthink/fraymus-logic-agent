import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const DOMAIN_LINK = {
  media: { to: "/media", label: "Open Media Forge" },
  code: { to: "/code", label: "Open Code Forge" },
  agentic: { to: "/", label: "Open Logic Chain" },
};

export default function SkillCard({ skill }) {
  const link = DOMAIN_LINK[skill.domain];

  return (
    <Card className="h-full border-border bg-card">
      <CardContent className="p-4 space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground leading-snug">{skill.name}</h3>
            <Badge variant="outline" className="text-[10px] font-mono shrink-0">
              {skill.domain}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">{skill.summary}</p>
        </div>

        <div className="rounded-md border border-border bg-muted/40 px-2.5 py-1.5">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
            Output
          </div>
          <div className="text-[11px] text-foreground leading-snug">{skill.output}</div>
        </div>

        <ul className="space-y-1.5">
          {skill.methods.map((method) => (
            <li key={method.name} className="flex gap-1.5 text-[11px] leading-relaxed">
              <Check className="w-3 h-3 mt-0.5 shrink-0 text-stage-border" />
              <span className="text-muted-foreground">
                <span className="font-medium text-foreground">{method.name}:</span> {method.detail}
              </span>
            </li>
          ))}
        </ul>

        <Link
          to={link.to}
          className="inline-flex items-center gap-0.5 text-[11px] font-medium text-primary hover:underline"
        >
          {link.label}
          <ArrowUpRight className="w-3 h-3" />
        </Link>
      </CardContent>
    </Card>
  );
}