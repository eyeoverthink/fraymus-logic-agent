import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  FilePlus,
  FolderOpen,
  KeyRound,
  Lock,
  Play,
  Plus,
  RotateCcw,
  Save,
  Send,
  ShieldAlert,
  ShieldCheck,
  Square,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

const TIMEZONES = [
  "America/Los_Angeles",
  "America/Denver",
  "America/Chicago",
  "America/New_York",
  "UTC",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Tokyo",
  "Asia/Singapore",
];

function resolveWorkspaceLink(rawText, files) {
  const cleaned = String(rawText || "").trim();
  if (!cleaned || cleaned.includes("\n") || cleaned.endsWith("/")) return null;
  const rel = cleaned.startsWith("/workspace/")
    ? cleaned.replace(/^\/workspace\/+/, "")
    : cleaned.replace(/^\/+/, "");
  const found = files.find((f) => f.path === rel);
  return found ? found.path : null;
}

export default function TeamOsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [settings, setSettings] = useState({
    userName: "Operator",
    timeZone: "America/Los_Angeles",
    autoReviewEnabled: true,
  });
  const [agents, setAgents] = useState([]);
  const [routines, setRoutines] = useState([]);
  const [rules, setRules] = useState([]);
  const [vaultSecrets, setVaultSecrets] = useState([]);
  const [workspaceFiles, setWorkspaceFiles] = useState([]);

  const [activeAgentId, setActiveAgentId] = useState("");
  const [agentFilter, setAgentFilter] = useState("");
  const [messagesByAgent, setMessagesByAgent] = useState({});
  const [draftsByAgent, setDraftsByAgent] = useState({});
  const [stepsByAgent, setStepsByAgent] = useState({});
  const [expandedSteps, setExpandedSteps] = useState({});
  const [composerText, setComposerText] = useState("");
  const [sending, setSending] = useState(false);

  // Inspector drawer state
  const [inspectorTab, setInspectorTab] = useState("workspace");
  const [memoryScope, setMemoryScope] = useState("agent");
  const [agentMemory, setAgentMemory] = useState("");
  const [userMemory, setUserMemory] = useState("");
  const [selectedFilePath, setSelectedFilePath] = useState(null);
  const [fileContent, setFileContent] = useState("");
  const [newFilePath, setNewFilePath] = useState("");
  const [creatingFile, setCreatingFile] = useState(false);

  // Routine form
  const [routineName, setRoutineName] = useState("");
  const [routineCron, setRoutineCron] = useState("0 9 * * 1-5");
  const [routineInstruction, setRoutineInstruction] = useState("");

  // Rule & Vault forms
  const [ruleKind, setRuleKind] = useState("ask_first");
  const [ruleText, setRuleText] = useState("");
  const [vaultLabel, setVaultLabel] = useState("");
  const [vaultKey, setVaultKey] = useState("");
  const [vaultVal, setVaultVal] = useState("");
  const [banner, setBanner] = useState("");

  const activeIdRef = useRef(activeAgentId);
  useEffect(() => {
    activeIdRef.current = activeAgentId;
  }, [activeAgentId]);

  const chatEndRef = useRef(null);

  const loadBootstrap = useCallback(async () => {
    try {
      setError("");
      const data = await api.getTeamState();
      setSettings(data.settings || { userName: "Operator", timeZone: "UTC", autoReviewEnabled: true });
      setAgents(data.agents || []);
      setRoutines(data.routines || []);
      setRules(data.reviewRules || []);
      setVaultSecrets(data.vaultSecrets || []);
      setWorkspaceFiles(data.workspaceFiles || []);
      setActiveAgentId((prev) => {
        if (prev && (data.agents || []).some((a) => a.id === prev)) return prev;
        const primary = (data.agents || []).find((a) => a.primary) || (data.agents || [])[0];
        return primary?.id || "";
      });
    } catch (err) {
      setError(err?.message || "Failed to load Team OS state");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    if (!activeAgentId) return;
    let cancelled = false;
    api.getTeamMessages(activeAgentId).then((res) => {
      if (!cancelled) {
        setMessagesByAgent((prev) => ({ ...prev, [activeAgentId]: res.items || [] }));
        void api.markTeamAgentRead(activeAgentId).catch(() => {});
      }
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeAgentId]);

  useEffect(() => {
    if (!activeAgentId) return;
    api.getTeamAgentMemory(activeAgentId).then((r) => setAgentMemory(r.content || "")).catch(() => {});
    api.getTeamUserMemory().then((r) => setUserMemory(r.content || "")).catch(() => {});
  }, [activeAgentId]);

  useEffect(() => {
    if (!selectedFilePath) return;
    api.getTeamWorkspaceFile(selectedFilePath)
      .then((r) => setFileContent(r.content || ""))
      .catch(() => {});
  }, [selectedFilePath]);

  // Unified real-time EventSource SSE subscription using ephemeral single-use ticket (never exposes master key in URL)
  // On error/disconnect, closes the dead EventSource and fetches a fresh single-use ticket with capped exponential backoff.
  useEffect(() => {
    let es = null;
    let reconnectTimer = null;
    let retryDelayMs = 1000;
    let disposed = false;
    let connectedBefore = false;

    const scheduleReconnect = () => {
      if (disposed || reconnectTimer) return;
      const delay = retryDelayMs;
      retryDelayMs = Math.min(15_000, retryDelayMs * 2);
      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        if (!disposed) void connect();
      }, delay);
    };

    const connect = async () => {
      if (disposed) return;
      if (es) {
        try {
          es.close();
        } catch {
          // ignore
        }
        es = null;
      }
      let url = "/api/team/events";
      try {
        const res = await api.createTeamSseTicket();
        if (disposed) return;
        if (res?.ticket) {
          url = `/api/team/events?ticket=${encodeURIComponent(res.ticket)}`;
        }
      } catch {
        if (disposed) return;
        scheduleReconnect();
        return;
      }
      es = new EventSource(url);
      es.onerror = () => {
        if (es) {
          try {
            es.close();
          } catch {
            // ignore
          }
          es = null;
        }
        scheduleReconnect();
      };
      es.onmessage = (ev) => {
      let data;
      try {
        data = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (data.type === "connected") {
        retryDelayMs = 1000;
        if (connectedBefore) {
          void loadBootstrap();
          const cur = activeIdRef.current;
          if (cur) {
            api.getTeamMessages(cur).then((r) => {
              setMessagesByAgent((prev) => ({ ...prev, [cur]: r.items || [] }));
            }).catch(() => {});
          }
        }
        connectedBefore = true;
        return;
      }
      switch (data.type) {
        case "agent": {
          if (!data.agent) break;
          setAgents((prev) => {
            const exists = prev.some((a) => a.id === data.agent.id);
            if (!exists) return [...prev, data.agent];
            return prev.map((a) => (a.id === data.agent.id ? data.agent : a));
          });
          break;
        }
        case "message": {
          const msg = data.message;
          if (!msg) break;
          if (data.agent) {
            setAgents((prev) => prev.map((a) => (a.id === data.agent.id ? data.agent : a)));
          }
          setMessagesByAgent((prev) => {
            const list = prev[msg.agent_id] || [];
            if (list.some((x) => x.id === msg.id)) {
              return { ...prev, [msg.agent_id]: list.map((x) => (x.id === msg.id ? msg : x)) };
            }
            return { ...prev, [msg.agent_id]: [...list, msg] };
          });
          if (msg.role === "agent") {
            setDraftsByAgent((prev) => ({ ...prev, [msg.agent_id]: "" }));
            setStepsByAgent((prev) => ({ ...prev, [msg.agent_id]: [] }));
          }
          break;
        }
        case "messageUpdated":
        case "approvalUpdated": {
          const msg = data.message;
          if (!msg) break;
          setMessagesByAgent((prev) => ({
            ...prev,
            [msg.agent_id]: (prev[msg.agent_id] || []).map((x) => (x.id === msg.id ? msg : x)),
          }));
          break;
        }
        case "draft": {
          setDraftsByAgent((prev) => ({ ...prev, [data.agentId]: data.text || "" }));
          if (data.toolSteps) {
            setStepsByAgent((prev) => ({ ...prev, [data.agentId]: data.toolSteps }));
          }
          break;
        }
        case "status": {
          setAgents((prev) =>
            prev.map((a) =>
              a.id === data.agentId ? { ...a, working: Boolean(data.working), status: data.status || "" } : a
            )
          );
          if (!data.working) {
            setDraftsByAgent((prev) => ({ ...prev, [data.agentId]: "" }));
            setStepsByAgent((prev) => ({ ...prev, [data.agentId]: [] }));
          }
          break;
        }
        case "routinesChanged":
          setRoutines(data.routines || []);
          break;
        case "rulesChanged":
          setRules(data.reviewRules || []);
          if (data.settings) setSettings(data.settings);
          break;
        case "vaultChanged":
          setVaultSecrets(data.vaultSecrets || []);
          break;
        case "workspaceChanged":
          setWorkspaceFiles(data.workspaceFiles || []);
          break;
        case "memoryChanged": {
          const cur = activeIdRef.current;
          if (cur) {
            api.getTeamAgentMemory(cur).then((r) => setAgentMemory(r.content || "")).catch(() => {});
          }
          api.getTeamUserMemory().then((r) => setUserMemory(r.content || "")).catch(() => {});
          break;
        }
        default:
          break;
      }
    };
    };

    void connect();

    return () => {
      disposed = true;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (es) es.close();
    };
  }, [loadBootstrap]);

  const activeAgent = agents.find((a) => a.id === activeAgentId) || agents[0];
  const activeMessages = activeAgent ? messagesByAgent[activeAgent.id] || [] : [];
  const liveDraft = activeAgent ? draftsByAgent[activeAgent.id] || "" : "";
  const liveSteps = activeAgent ? stepsByAgent[activeAgent.id] || [] : [];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages.length, liveDraft, liveSteps.length]);

  const flashBanner = (msg) => {
    setBanner(msg);
    setTimeout(() => setBanner(""), 2500);
  };

  const handleSend = async (textOverride = null, answer = null) => {
    const text = (textOverride ?? composerText).trim();
    if (!text || !activeAgent || sending) return;
    setSending(true);
    try {
      await api.sendTeamMessage(activeAgent.id, text, answer);
      if (!textOverride) setComposerText("");
    } catch (err) {
      setError(err?.message || "Failed to dispatch message");
    } finally {
      setSending(false);
    }
  };

  const handleDecideApproval = async (approvalId, decision) => {
    try {
      await api.decideTeamApproval(approvalId, decision);
    } catch (err) {
      setError(err?.message || "Approval decision failed");
    }
  };

  const filteredAgents = agents.filter((a) => {
    const q = agentFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      a.name.toLowerCase().includes(q) ||
      String(a.slot_code || "").toLowerCase().includes(q) ||
      String(a.role || "").toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-xs font-mono text-muted-foreground">
        Initializing Sovereign Team OS...
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-5.5rem)] min-h-[580px] gap-3 overflow-hidden">
      {/* Left: Teammate Roster */}
      <aside className="flex w-64 shrink-0 flex-col rounded-xl border border-border bg-card">
        <div className="border-b border-border p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Team Roster ({agents.length})
            </span>
            <Badge variant="outline" className="text-[10px]">
              P2P Ready
            </Badge>
          </div>
          <input
            type="text"
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            placeholder="Filter teammates..."
            className="mt-2 w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        <div className="flex-1 space-y-1 overflow-y-auto p-2">
          {filteredAgents.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setActiveAgentId(a.id)}
              className={cn(
                "w-full rounded-lg border px-2.5 py-2 text-left transition-colors",
                a.id === activeAgent?.id
                  ? "border-primary/50 bg-primary/10 text-foreground"
                  : "border-transparent hover:bg-muted/60"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <Bot className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="truncate text-xs font-semibold">{a.name}</span>
                </div>
                <div className="flex items-center gap-1">
                  {a.working && (
                    <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" title={a.status} />
                  )}
                  {a.unread && <span className="h-2 w-2 rounded-full bg-blue-500" title="Unread" />}
                </div>
              </div>
              <div className="mt-0.5 flex items-center justify-between text-[10px] text-muted-foreground">
                <span className="truncate">{a.slot_code}</span>
                {a.primary && <Badge variant="secondary" className="px-1 py-0 text-[9px]">Lead</Badge>}
              </div>
              {a.preview && (
                <p className="mt-1 truncate text-[10px] text-muted-foreground">{a.preview}</p>
              )}
            </button>
          ))}
        </div>
      </aside>

      {/* Center: Streaming Chat, Inline Approvals & Choice Cards */}
      <section className="flex min-w-0 flex-1 flex-col rounded-xl border border-border bg-card">
        <header className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-semibold">{activeAgent?.name || "Team Lead"}</h1>
              <Badge variant="outline" className="font-mono text-[10px]">
                {activeAgent?.slot_code}
              </Badge>
              {activeAgent?.working && (
                <Badge className="bg-amber-500/15 text-amber-400 text-[10px]">
                  {activeAgent.status || "Working"}
                </Badge>
              )}
            </div>
            <p className="truncate text-[11px] text-muted-foreground">
              Tip: prefix with <code className="font-mono">@Teammate task</code> for P2P delegation, or{" "}
              <code className="font-mono">delete path</code> to test Auto-Review.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {activeAgent?.working && (
              <Button
                size="sm"
                variant="destructive"
                onClick={() => api.stopTeamAgent(activeAgent.id)}
              >
                <Square className="mr-1 h-3 w-3" /> Stop
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => activeAgent && api.clearTeamMessages(activeAgent.id)}
              title="Clear chat (preserves MEMORY.md)"
            >
              <RotateCcw className="mr-1 h-3.5 w-3.5" /> Reset Chat
            </Button>
          </div>
        </header>

        {error && (
          <div className="border-b border-destructive/40 bg-destructive/10 px-4 py-1.5 text-xs text-destructive">
            {error}
          </div>
        )}

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {activeMessages.length === 0 && !liveDraft && (
            <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
              Start conversing with <strong>{activeAgent?.name}</strong>. Memory (<code>MEMORY.md</code> &{" "}
              <code>USER.md</code>), shared <code>/workspace</code> artifacts, cron routines, and Ed25519
              Auto-Review cards sync live.
            </div>
          )}

          {activeMessages.map((msg) => {
            const isUser = msg.role === "user";
            const steps = msg.tool_steps || [];
            const isStepsOpen = expandedSteps[msg.id];
            return (
              <div
                key={msg.id}
                className={cn("flex flex-col gap-1.5", isUser ? "items-end" : "items-start")}
              >
                <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                  <span className="uppercase tracking-wider">{msg.role}</span>
                  <span>{new Date(msg.created_at).toLocaleTimeString()}</span>
                </div>

                {steps.length > 0 && (
                  <div className="w-full max-w-2xl rounded-lg border border-border bg-muted/40 p-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setExpandedSteps((p) => ({ ...p, [msg.id]: !p[msg.id] }))}
                      className="flex w-full items-center justify-between text-[11px] font-medium text-muted-foreground"
                    >
                      <span>Tool Execution Trace ({steps.length})</span>
                      {isStepsOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                    </button>
                    {isStepsOpen && (
                      <div className="mt-2 space-y-1.5">
                        {steps.map((s) => (
                          <div key={s.id} className="rounded border border-border/70 bg-background/80 p-1.5 font-mono text-[10px]">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold">{s.label}</span>
                              <Badge variant="outline" className="text-[9px]">{s.status}</Badge>
                            </div>
                            {s.output_preview && (
                              <div className="mt-1 truncate text-muted-foreground">{s.output_preview}</div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {msg.text && (
                  <div
                    className={cn(
                      "max-w-2xl rounded-xl px-3.5 py-2.5 text-xs leading-relaxed",
                      isUser
                        ? "bg-primary text-primary-foreground"
                        : msg.error
                          ? "border border-destructive/40 bg-destructive/10 text-destructive"
                          : "border border-border bg-background text-foreground"
                    )}
                  >
                    <ReactMarkdown
                      components={{
                        code({ children, className }) {
                          const txt = String(children || "").replace(/\n$/, "");
                          const matched = !isUser ? resolveWorkspaceLink(txt, workspaceFiles) : null;
                          if (matched) {
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  setInspectorTab("workspace");
                                  setSelectedFilePath(matched);
                                }}
                                className="inline-flex items-center gap-1 rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[11px] text-primary hover:underline"
                              >
                                <FolderOpen className="h-3 w-3" /> {txt}
                              </button>
                            );
                          }
                          return <code className={cn("font-mono", className)}>{children}</code>;
                        },
                      }}
                    >
                      {msg.text}
                    </ReactMarkdown>
                  </div>
                )}

                {msg.question && (
                  <div className="w-full max-w-xl rounded-xl border border-border bg-muted/30 p-3">
                    <div className="text-xs font-semibold">{msg.question.title}</div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {msg.question.options.map((opt, idx) => {
                        const picked = msg.question.picked === idx;
                        return (
                          <Button
                            key={opt}
                            size="sm"
                            variant={picked ? "default" : "outline"}
                            className="h-auto py-1 text-[11px]"
                            onClick={() => void handleSend(opt, { messageId: msg.id, option: idx })}
                          >
                            {picked && <Check className="mr-1 h-3 w-3" />}
                            {opt}
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {msg.approval && (
                  <div className="w-full max-w-xl rounded-xl border border-amber-500/40 bg-amber-500/5 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400">
                        <ShieldAlert className="h-4 w-4" />
                        <span>Auto-Review Gate: {msg.approval.action_summary}</span>
                      </div>
                      <Badge variant="outline" className="text-[10px]">
                        {msg.approval.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">{msg.approval.risk_note}</p>
                    {msg.approval.matched_rule && (
                      <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                        Rule: {msg.approval.matched_rule}
                      </p>
                    )}
                    {msg.approval.receipt && (
                      <p className="mt-1 font-mono text-[10px] text-emerald-400">
                        Signed Ed25519 {msg.approval.receipt.protocol} · {msg.approval.receipt.fx_id}
                      </p>
                    )}
                    {msg.approval.status === "pending" && (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          onClick={() => void handleDecideApproval(msg.approval.id, "allow_once")}
                        >
                          Allow once
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void handleDecideApproval(msg.approval.id, "always_allow")}
                        >
                          Always allow
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => void handleDecideApproval(msg.approval.id, "deny")}
                        >
                          Deny
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {(liveDraft || liveSteps.length > 0) && (
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 text-xs">
              <div className="font-mono text-[10px] uppercase text-primary">Streaming Live Turn</div>
              {liveSteps.length > 0 && (
                <div className="mt-1 space-y-1">
                  {liveSteps.map((s) => (
                    <div key={s.id} className="font-mono text-[10px] text-muted-foreground">
                      [{s.status}] {s.label}
                    </div>
                  ))}
                </div>
              )}
              {liveDraft && <div className="mt-2 whitespace-pre-wrap">{liveDraft}</div>}
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <footer className="border-t border-border p-3">
          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              value={composerText}
              onChange={(e) => setComposerText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder={`Message ${activeAgent?.name || "agent"}... (@Name to delegate, "write path: body", "delete path")`}
              className="flex-1 resize-none rounded-lg border border-border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <Button onClick={() => void handleSend()} disabled={sending || !composerText.trim()}>
              <Send className="mr-1.5 h-3.5 w-3.5" /> Send
            </Button>
          </div>
        </footer>
      </section>

      {/* Right: Docked 4-Tab Inspector Drawer */}
      <aside className="flex w-88 shrink-0 flex-col rounded-xl border border-border bg-card">
        <div className="grid grid-cols-4 border-b border-border text-[11px] font-medium">
          {[
            { id: "workspace", label: "Files" },
            { id: "memory", label: "Memory" },
            { id: "routines", label: "Cron" },
            { id: "policy", label: "Policy" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setInspectorTab(t.id)}
              className={cn(
                "border-b-2 py-2.5 text-center transition-colors",
                inspectorTab === t.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {banner && (
          <div className="border-b border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[11px] text-emerald-400">
            {banner}
          </div>
        )}

        <div className="flex-1 space-y-3 overflow-y-auto p-3 text-xs">
          {inspectorTab === "workspace" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Shared /workspace</span>
                <Button size="sm" variant="outline" onClick={() => setCreatingFile((v) => !v)}>
                  <FilePlus className="mr-1 h-3.5 w-3.5" /> New
                </Button>
              </div>
              {creatingFile && (
                <div className="flex gap-1.5">
                  <input
                    value={newFilePath}
                    onChange={(e) => setNewFilePath(e.target.value)}
                    placeholder="research/note.md"
                    className="flex-1 rounded border border-border bg-background px-2 py-1 font-mono text-[11px]"
                  />
                  <Button
                    size="sm"
                    onClick={async () => {
                      if (!newFilePath.trim()) return;
                      await api.saveTeamWorkspaceFile(newFilePath.trim(), `# ${newFilePath.trim()}\n`);
                      setSelectedFilePath(newFilePath.trim());
                      setNewFilePath("");
                      setCreatingFile(false);
                      flashBanner("Created file");
                    }}
                  >
                    Create
                  </Button>
                </div>
              )}
              <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-border p-1.5">
                {workspaceFiles.map((f) => (
                  <button
                    key={f.path}
                    type="button"
                    onClick={() => setSelectedFilePath(f.path)}
                    className={cn(
                      "flex w-full items-center justify-between rounded px-2 py-1 text-left font-mono text-[11px]",
                      selectedFilePath === f.path ? "bg-primary/15 text-primary" : "hover:bg-muted"
                    )}
                  >
                    <span className="truncate">{f.path}</span>
                    <span className="text-[10px] text-muted-foreground">{f.size}B</span>
                  </button>
                ))}
              </div>
              {selectedFilePath && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="truncate font-mono text-[11px] font-semibold">{selectedFilePath}</span>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        onClick={async () => {
                          await api.saveTeamWorkspaceFile(selectedFilePath, fileContent);
                          flashBanner("Saved workspace file");
                        }}
                      >
                        <Save className="mr-1 h-3 w-3" /> Save
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={async () => {
                          await api.deleteTeamWorkspaceFile(selectedFilePath);
                          setSelectedFilePath(null);
                          setFileContent("");
                          flashBanner("Deleted workspace file");
                        }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  <textarea
                    rows={12}
                    value={fileContent}
                    onChange={(e) => setFileContent(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background p-2 font-mono text-[11px]"
                  />
                </div>
              )}
            </div>
          )}

          {inspectorTab === "memory" && (
            <div className="space-y-3">
              <div className="flex gap-1.5">
                <Button
                  size="sm"
                  variant={memoryScope === "agent" ? "default" : "outline"}
                  onClick={() => setMemoryScope("agent")}
                >
                  {activeAgent?.name} MEMORY.md
                </Button>
                <Button
                  size="sm"
                  variant={memoryScope === "user" ? "default" : "outline"}
                  onClick={() => setMemoryScope("user")}
                >
                  Shared USER.md
                </Button>
              </div>
              <textarea
                rows={16}
                value={memoryScope === "agent" ? agentMemory : userMemory}
                onChange={(e) =>
                  memoryScope === "agent" ? setAgentMemory(e.target.value) : setUserMemory(e.target.value)
                }
                className="w-full rounded-lg border border-border bg-background p-2.5 font-mono text-[11px]"
              />
              <Button
                size="sm"
                className="w-full"
                onClick={async () => {
                  if (memoryScope === "agent" && activeAgent) {
                    await api.saveTeamAgentMemory(activeAgent.id, agentMemory);
                  } else {
                    await api.saveTeamUserMemory(userMemory);
                  }
                  flashBanner("Memory saved");
                }}
              >
                <Save className="mr-1.5 h-3.5 w-3.5" /> Save Memory
              </Button>
            </div>
          )}

          {inspectorTab === "routines" && (
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">Scheduler Timezone</label>
                <select
                  value={settings.timeZone}
                  onChange={(e) => void api.updateTeamSettings({ timeZone: e.target.value })}
                  className="w-full rounded border border-border bg-background px-2 py-1.5 text-xs"
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>{tz}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5 rounded-lg border border-border p-2.5">
                <div className="flex items-center gap-1 font-semibold">
                  <Clock className="h-3.5 w-3.5" /> Add 5-Field Cron Routine
                </div>
                <input
                  value={routineName}
                  onChange={(e) => setRoutineName(e.target.value)}
                  placeholder="Routine title"
                  className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                />
                <input
                  value={routineCron}
                  onChange={(e) => setRoutineCron(e.target.value)}
                  placeholder="0 9 * * 1-5"
                  className="w-full rounded border border-border bg-background px-2 py-1 font-mono text-xs"
                />
                <textarea
                  rows={2}
                  value={routineInstruction}
                  onChange={(e) => setRoutineInstruction(e.target.value)}
                  placeholder="Instruction to run..."
                  className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                />
                <Button
                  size="sm"
                  className="w-full"
                  onClick={async () => {
                    if (!activeAgent || !routineName.trim() || !routineInstruction.trim()) return;
                    await api.addTeamRoutine(activeAgent.id, {
                      name: routineName.trim(),
                      cron: routineCron.trim(),
                      instruction: routineInstruction.trim(),
                    });
                    setRoutineName("");
                    setRoutineInstruction("");
                    flashBanner("Routine added");
                  }}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" /> Schedule Routine
                </Button>
              </div>

              <div className="space-y-2">
                {routines.map((r) => (
                  <div key={r.id} className="rounded-lg border border-border p-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold">{r.name}</span>
                      <Badge variant={r.enabled ? "default" : "secondary"} className="text-[9px]">
                        {r.enabled ? "Active" : "Paused"}
                      </Badge>
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                      {r.cron} · {r.description}
                    </div>
                    <div className="mt-2 flex gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => void api.runTeamRoutine(r.id)}>
                        <Play className="mr-1 h-3 w-3" /> Run
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void api.updateTeamRoutine(r.id, { enabled: !r.enabled })}
                      >
                        {r.enabled ? "Pause" : "Resume"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void api.deleteTeamRoutine(r.id)}
                      >
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {inspectorTab === "policy" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-border p-2.5">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <span className="font-semibold">Auto-Review Gate</span>
                </div>
                <Button
                  size="sm"
                  variant={settings.autoReviewEnabled ? "default" : "outline"}
                  onClick={() =>
                    void api.updateTeamSettings({ autoReviewEnabled: !settings.autoReviewEnabled })
                  }
                >
                  {settings.autoReviewEnabled ? "Enabled" : "Disabled"}
                </Button>
              </div>

              <div className="space-y-1.5 rounded-lg border border-border p-2.5">
                <span className="font-semibold">Add Plain-English Rule</span>
                <div className="flex gap-1.5">
                  <select
                    value={ruleKind}
                    onChange={(e) => setRuleKind(e.target.value)}
                    className="rounded border border-border bg-background px-2 py-1 text-xs"
                  >
                    <option value="ask_first">Ask first</option>
                    <option value="allow_auto">Allow auto</option>
                  </select>
                  <input
                    value={ruleText}
                    onChange={(e) => setRuleText(e.target.value)}
                    placeholder="Ask first before modifying..."
                    className="flex-1 rounded border border-border bg-background px-2 py-1 text-xs"
                  />
                </div>
                <Button
                  size="sm"
                  className="w-full"
                  onClick={async () => {
                    if (!ruleText.trim()) return;
                    await api.addTeamRule(ruleKind, ruleText.trim());
                    setRuleText("");
                    flashBanner("Policy rule saved");
                  }}
                >
                  Add Policy Rule
                </Button>
              </div>

              <div className="space-y-1.5">
                {rules.map((rl) => (
                  <div key={rl.id} className="flex items-start justify-between gap-2 rounded border border-border p-2">
                    <div>
                      <Badge
                        variant={rl.kind === "ask_first" ? "destructive" : "secondary"}
                        className="mb-1 text-[9px]"
                      >
                        {rl.kind === "ask_first" ? "Ask first" : "Allow auto"}
                      </Badge>
                      <p className="text-[11px]">{rl.rule}</p>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => void api.deleteTeamRule(rl.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="space-y-2 rounded-lg border border-border p-2.5">
                <div className="flex items-center gap-1.5 font-semibold">
                  <Lock className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Encrypted Vault (AES-256-GCM)</span>
                </div>
                <input
                  value={vaultLabel}
                  onChange={(e) => setVaultLabel(e.target.value)}
                  placeholder="Label (e.g. Ops Webhook Token)"
                  className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                />
                <input
                  value={vaultKey}
                  onChange={(e) => setVaultKey(e.target.value)}
                  placeholder="KEY_NAME"
                  className="w-full rounded border border-border bg-background px-2 py-1 font-mono text-xs"
                />
                <input
                  type="password"
                  value={vaultVal}
                  onChange={(e) => setVaultVal(e.target.value)}
                  placeholder="Secret value (never returned to UI/LLM)"
                  className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                />
                <Button
                  size="sm"
                  className="w-full"
                  onClick={async () => {
                    if (!vaultLabel.trim() || !vaultKey.trim() || !vaultVal) return;
                    await api.addTeamVaultSecret({
                      label: vaultLabel.trim(),
                      key_name: vaultKey.trim(),
                      raw_value: vaultVal,
                    });
                    setVaultLabel("");
                    setVaultKey("");
                    setVaultVal("");
                    flashBanner("Encrypted in SQLite Vault");
                  }}
                >
                  <KeyRound className="mr-1.5 h-3.5 w-3.5" /> Seal Secret
                </Button>
                <div className="space-y-1">
                  {vaultSecrets.map((v) => (
                    <div key={v.id} className="flex items-center justify-between rounded bg-muted/50 px-2 py-1 font-mono text-[10px]">
                      <span>
                        {v.key_name} ({v.masked_hint})
                      </span>
                      <button
                        type="button"
                        onClick={() => void api.deleteTeamVaultSecret(v.id)}
                        className="text-destructive hover:underline"
                      >
                        del
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
