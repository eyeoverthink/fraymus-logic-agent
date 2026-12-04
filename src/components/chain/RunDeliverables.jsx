import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Bot, Code2, Film, ShieldAlert, Sparkles, Volume2, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function parse(value) {
  if (!value) return null;
  if (typeof value === "object") return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function Section({ title, icon: Icon, children, tone = "border-border" }) {
  return (
    <details className={`rounded-lg border ${tone} bg-card/70 p-2.5`}>
      <summary className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        <Icon className="w-3.5 h-3.5" />
        {title}
      </summary>
      <div className="mt-2 space-y-1.5">{children}</div>
    </details>
  );
}

export default function RunDeliverables({ run }) {
  const skills = parse(run?.skills_json) || run?.skills || [];
  const mediaKit = parse(run?.media_kit_json) || run?.media_kit || null;
  const codePack = parse(run?.code_pack_json) || run?.code_pack || null;
  const protocol = parse(run?.protocol_json) || run?.protocol || null;

  const hasAny =
    (Array.isArray(skills) && skills.length > 0) || mediaKit || codePack || protocol;
  if (!hasAny) return null;

  return (
    <Card className="border-engine-border/30">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-engine-border" />
          Capability Deliverables
        </CardTitle>
        <CardDescription className="text-xs">
          Skills applied, agent protocol and the mode-specific production kit.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-xs">
        {Array.isArray(skills) && skills.length > 0 && (
          <Section title={`Skills applied (${skills.length})`} icon={Sparkles} tone="border-engine-border/30">
            {skills.map((item, i) => (
              <div key={i} className="rounded-md border border-border bg-card p-2 space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-foreground">{item.skill}</span>
                  <Badge variant="outline" className="text-[9px] font-mono shrink-0">
                    {item.method}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground leading-snug">{item.evidence}</p>
              </div>
            ))}
          </Section>
        )}

        {protocol && (
          <Section title="Agent protocol" icon={Bot} tone="border-system-border/30">
            {protocol.objective && (
              <p className="text-[11px] text-foreground leading-snug">{protocol.objective}</p>
            )}
            {(protocol.subgoals || []).length > 0 && (
              <div className="space-y-1">
                {protocol.subgoals.map((step, i) => (
                  <div key={i} className="rounded border border-border bg-card px-2 py-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-foreground">{step.step}</span>
                      <span className="font-mono text-[9px] text-muted-foreground shrink-0">
                        {step.owner_slot}
                      </span>
                    </div>
                    <p className="text-[10px] text-muted-foreground leading-snug">
                      {step.tool} · done when {step.done_when}
                    </p>
                  </div>
                ))}
              </div>
            )}
            {(protocol.tool_calls || []).length > 0 && (
              <div className="space-y-1 pt-1">
                <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                  <Wrench className="w-3 h-3" /> Tool routing
                </div>
                {protocol.tool_calls.map((call, i) => (
                  <p key={i} className="text-[11px] text-muted-foreground leading-snug">
                    <span className="font-medium text-foreground">{call.tool}</span> — {call.purpose}
                    {call.fallback ? ` · fallback: ${call.fallback}` : ""}
                  </p>
                ))}
              </div>
            )}
            {(protocol.critique || []).length > 0 && (
              <div className="space-y-1 pt-1">
                {protocol.critique.map((pair, i) => (
                  <p key={i} className="text-[11px] leading-snug text-muted-foreground">
                    <span className="text-review-fg font-medium">Issue:</span> {pair.issue}{" "}
                    <span className="text-stage-fg font-medium">Fix:</span> {pair.fix}
                  </p>
                ))}
              </div>
            )}
            {(protocol.stop_conditions || []).length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {protocol.stop_conditions.map((condition, i) => (
                  <Badge key={i} variant="outline" className="text-[9px] font-normal">
                    stop: {condition}
                  </Badge>
                ))}
              </div>
            )}
          </Section>
        )}

        {mediaKit && (
          <Section title="Media kit" icon={Film} tone="border-stage-border/30">
            {mediaKit.logline && (
              <p className="text-[11px] text-foreground leading-snug">{mediaKit.logline}</p>
            )}
            {(mediaKit.style_bible?.palette || []).length > 0 && (
              <div className="flex items-center gap-1.5">
                {mediaKit.style_bible.palette.slice(0, 6).map((hex, i) => (
                  <span
                    key={`${hex}-${i}`}
                    className="w-4 h-4 rounded-full border border-border"
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
                {mediaKit.style_bible.typography && (
                  <span className="text-[10px] text-muted-foreground">
                    {mediaKit.style_bible.typography}
                  </span>
                )}
              </div>
            )}
            {(mediaKit.shots || []).slice(0, 4).map((shot) => (
              <div key={shot.index} className="rounded border border-border bg-card px-2 py-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[9px] text-muted-foreground">
                    SHOT {String(shot.index).padStart(2, "0")} · {shot.duration_s}s
                  </span>
                  <span className="text-[9px] text-muted-foreground truncate max-w-[55%]">
                    {shot.camera}
                  </span>
                </div>
                <p className="text-[11px] text-foreground leading-snug">{shot.description}</p>
              </div>
            ))}
            {(mediaKit.shots || []).length > 4 && (
              <p className="text-[10px] text-muted-foreground">
                +{mediaKit.shots.length - 4} more shots in the ledger artifact
              </p>
            )}
            {(mediaKit.sound_cues || []).length > 0 && (
              <div className="space-y-0.5">
                <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                  <Volume2 className="w-3 h-3" /> Sound
                </div>
                {mediaKit.sound_cues.slice(0, 3).map((cue, i) => (
                  <p key={i} className="text-[10px] text-muted-foreground leading-snug">
                    · {cue}
                  </p>
                ))}
              </div>
            )}
            {(mediaKit.continuity_warnings || []).length > 0 && (
              <div className="rounded border border-review-border/35 bg-review-bg/50 p-2 space-y-0.5">
                <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-review-fg font-semibold">
                  <ShieldAlert className="w-3 h-3" /> Continuity
                </div>
                {mediaKit.continuity_warnings.map((warning, i) => (
                  <p key={i} className="text-[10px] text-review-fg leading-snug">
                    {warning}
                  </p>
                ))}
              </div>
            )}
            <Link to="/media" className="inline-flex items-center gap-0.5 text-[10px] font-medium text-primary hover:underline">
              Render frames in Media Forge <ArrowUpRight className="w-3 h-3" />
            </Link>
          </Section>
        )}

        {codePack && (
          <Section title="Code pack" icon={Code2} tone="border-system-border/30">
            {codePack.architecture && (
              <p className="text-[11px] text-foreground leading-snug">{codePack.architecture}</p>
            )}
            <div className="flex flex-wrap gap-1">
              {(codePack.files || []).map((file) => (
                <span
                  key={file.path}
                  className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground"
                  title={file.purpose}
                >
                  {file.path}
                </span>
              ))}
            </div>
            {codePack.entry_file && (codePack.files || []).length > 0 && (
              <pre className="max-h-40 overflow-auto rounded border border-border bg-secondary/70 p-2 text-[9.5px] font-mono leading-relaxed whitespace-pre">
                {(codePack.files.find((f) => f.path === codePack.entry_file) || codePack.files[0]).code}
              </pre>
            )}
            {(codePack.risks || []).length > 0 && (
              <div className="rounded border border-review-border/35 bg-review-bg/50 p-2 space-y-0.5">
                <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-review-fg font-semibold">
                  <ShieldAlert className="w-3 h-3" /> Risks
                </div>
                {codePack.risks.map((risk, i) => (
                  <p key={i} className="text-[10px] text-review-fg leading-snug">
                    {risk}
                  </p>
                ))}
              </div>
            )}
            <Link to="/code" className="inline-flex items-center gap-0.5 text-[10px] font-medium text-primary hover:underline">
              Open full packs in Code Forge <ArrowUpRight className="w-3 h-3" />
            </Link>
          </Section>
        )}
      </CardContent>
    </Card>
  );
}