import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  BookMarked,
  Bot,
  Briefcase,
  Code2,
  Cpu,
  Database,
  Film,
  Layers,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/", label: "Logic Chain", badge: "4-stage", icon: Cpu },
  { to: "/approve", label: "Approve Queue", badge: "1-tap", icon: ShieldCheck },
  { to: "/media", label: "Media Forge", badge: "Render", icon: Film },
  { to: "/code", label: "Code Forge", badge: "Files", icon: Code2 },
  { to: "/engagements", label: "Engagements", badge: "Runbook", icon: Briefcase },
  { to: "/skills", label: "Skills", badge: "Methods", icon: Sparkles },
  { to: "/ledger", label: "Ledger", badge: "Evidence", icon: BookMarked },
  { to: "/fleet", label: "Agent Fleet", badge: "Slots", icon: Bot },
  { to: "/bus", label: "Live Bus", badge: "chain.*", icon: Activity },
  { to: "/stack", label: "Chandra Stack", badge: "Forge", icon: Layers },
  { to: "/settings", label: "Engine & Keys", badge: "Local", icon: Settings },
];

export function AppShell({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [health, setHealth] = useState(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    let active = true;
    api
      .health()
      .then((res) => {
        if (active) setHealth(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-sidebar-border bg-sidebar">
        <SidebarContent pathname={pathname} health={health} />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-foreground/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] flex flex-col bg-sidebar border-r border-sidebar-border shadow-xl">
            <div className="absolute top-3 right-3">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close navigation"
                onClick={() => setMobileOpen(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <SidebarContent
              pathname={pathname}
              health={health}
              onNavigate={() => setMobileOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-30 h-14 border-b border-border bg-card/85 backdrop-blur-md flex items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden shrink-0"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-semibold tracking-tight text-foreground truncate">
                {NAV_ITEMS.find((n) => n.to === pathname)?.label ?? "FRAYMUS Studio"}
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded-md">
                <span className="w-1.5 h-1.5 rounded-full bg-stage-border" />
                server/chain/
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/settings">
              <Badge
                variant="outline"
                className="inline-flex gap-1.5 border-engine-border/30 bg-engine-bg text-engine-fg font-mono text-[11px] hover:bg-engine-bg/80 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                {health?.provider ? `Provider: ${health.provider}` : "Standalone Engine"}
              </Badge>
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

function SidebarContent({ pathname, health, onNavigate }) {
  return (
    <div className="flex flex-col h-full">
      <div className="h-14 px-5 flex items-center gap-2.5 border-b border-sidebar-border">
        <div className="w-8 h-8 rounded-lg bg-engine-bg border border-engine-border/40 flex items-center justify-center text-engine-fg shrink-0">
          <Cpu className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold tracking-tight text-foreground leading-none">
            FRAYMUS
          </div>
          <div className="text-[11px] text-muted-foreground font-mono mt-0.5 truncate">
            Standalone v6.6
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Architecture
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={cn(
                "flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground hover:bg-muted/70 hover:text-foreground"
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              <span
                className={cn(
                  "text-[10px] font-mono px-1.5 py-0.5 rounded",
                  active
                    ? "bg-engine-border/15 text-engine-fg"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {item.badge}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-sidebar-border space-y-2">
        <div className="rounded-lg bg-muted/60 p-2.5 text-[11px] space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Storage</span>
            <span className="font-mono text-foreground font-medium inline-flex items-center gap-1">
              <Database className="w-3 h-3 text-stage-border" />
              SQLite
            </span>
          </div>
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Ledger Policy</span>
            <span className="font-mono text-ledger-fg font-medium">Never-Drop</span>
          </div>
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Model</span>
            <span className="font-mono text-foreground font-medium truncate max-w-[120px]">
              {health?.model || "local"}
            </span>
          </div>
          <div className="flex items-center justify-between text-muted-foreground pt-1 border-t border-border/60">
            <span>Verified by</span>
            <a
              href="https://www.npmjs.com/package/@eyeoverthink/sva-gate"
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[10px] text-primary hover:underline truncate max-w-[130px]"
            >
              @eyeoverthink/sva-gate
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AppShell;
