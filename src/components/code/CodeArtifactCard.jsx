import { useState } from "react";
import { Check, Copy, FileCode2, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

function parseList(value) {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function CodeArtifactCard({ artifact }) {
  const files = parseList(artifact.files_json);
  const tests = parseList(artifact.tests_json);
  const risks = parseList(artifact.risks_json);
  const allFiles = [...files, ...tests];
  const [activePath, setActivePath] = useState(artifact.entry_file || files[0]?.path || "");
  const [copied, setCopied] = useState(false);

  const active = allFiles.find((f) => f.path === activePath) || allFiles[0];

  async function handleCopy() {
    if (!active?.code) return;
    await navigator.clipboard.writeText(active.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <Card className="border-border">
      <CardContent className="p-4 space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground leading-snug">{artifact.title}</h3>
            <Badge variant="outline" className="text-[10px] font-mono shrink-0">
              {artifact.language}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className="text-[10px] bg-system-bg text-system-fg border-system-border/30">
              {artifact.skill_name || "Code"}
            </Badge>
            <Badge variant="outline" className="text-[10px] font-mono">
              {files.length} files · {tests.length} tests
            </Badge>
          </div>
          {artifact.architecture && (
            <p className="text-xs text-muted-foreground leading-relaxed">{artifact.architecture}</p>
          )}
        </div>

        {allFiles.length > 0 && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1">
              {allFiles.map((file) => (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setActivePath(file.path)}
                  className={cn(
                    "rounded border px-2 py-1 font-mono text-[10px] transition-colors",
                    active?.path === file.path
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  )}
                >
                  {file.path.split("/").pop()}
                </button>
              ))}
            </div>

            {active && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-muted-foreground truncate">
                    {active.path}
                  </span>
                  <Button variant="ghost" size="sm" className="h-6 px-2 text-[10px] gap-1" onClick={handleCopy}>
                    {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copied ? "Copied" : "Copy"}
                  </Button>
                </div>
                <pre className="max-h-64 overflow-auto rounded-lg border border-border bg-secondary/70 p-3 text-[10.5px] font-mono leading-relaxed text-foreground whitespace-pre">
                  {active.code}
                </pre>
              </div>
            )}
          </div>
        )}

        {artifact.integration_notes && (
          <div className="rounded-md border border-border bg-muted/40 p-2.5 space-y-1">
            <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
              <FileCode2 className="w-3 h-3" /> Integration
            </div>
            <p className="text-[11px] text-foreground leading-snug">{artifact.integration_notes}</p>
          </div>
        )}

        {risks.length > 0 && (
          <div className="rounded-md border border-review-border/35 bg-review-bg/50 p-2.5 space-y-1">
            <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-review-fg font-semibold">
              <ShieldAlert className="w-3 h-3" /> Risks
            </div>
            {risks.map((risk, i) => (
              <p key={i} className="text-[11px] text-review-fg leading-snug">
                {risk}
              </p>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}