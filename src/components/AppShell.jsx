import { useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  BookMarked,
  Bot,
  Briefcase,
  Code2,
  Compass,
  Cpu,
  Database,
  Film,
  Gauge,
  Layers,
  Menu,
  MessageSquare,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CommandWheel, FirstDriveTourModal, PaintToggleIcon, dispatchStudioJump } from "@/components/CommandWheel";
import { MissionDrawer } from "@/components/MissionDrawer";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/", label: "Logic Chain", badge: "4-stage", icon: Cpu },
  { to: "/approve", label: "Approve Queue", badge: "1-tap", icon: ShieldCheck },
  { to: "/media", label: "Apex Media Studio", badge: "41 Bays", icon: Film },
  { to: "/code", label: "Code Forge", badge: "Files", icon: Code2 },
  { to: "/engagements", label: "Engagements", badge: "Runbook", icon: Briefcase },
  { to: "/skills", label: "Skills", badge: "Methods", icon: Sparkles },
  { to: "/ledger", label: "Ledger", badge: "Evidence", icon: BookMarked },
  { to: "/fleet", label: "Agent Fleet", badge: "Slots", icon: Bot },
  { to: "/team", label: "Team OS", badge: "Live", icon: MessageSquare },
  { to: "/rea", label: "REA Reverse Eng", badge: "Binary/JS", icon: Search },
  { to: "/bus", label: "Live Bus", badge: "chain.*", icon: Activity },
  { to: "/stack", label: "Chandra Stack", badge: "Forge", icon: Layers },
  { to: "/settings", label: "Engine & Keys", badge: "Local", icon: Settings },
];

export function AppShell({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [health, setHealth] = useState(null);
  const [hud, setHud] = useState(null);
  const [wheelOpen, setWheelOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    try {
      return window.localStorage.getItem("fraymus-theme") || "dark";
    } catch {
      return "dark";
    }
  });
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();

  // Apply Obsidian Carbon Dark / Pearl Silver Light paint class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      window.localStorage.setItem("fraymus-theme", theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Global Ctrl+K / Cmd+K Smart Steering Wheel listener
  useEffect(() => {
    function onKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setWheelOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    api
      .health()
      .then((res) => {
        if (active) setHealth(res);
      })
      .catch(() => {});
    api
      .getApexCockpitSummary()
      .then((res) => {
        if (active) setHud(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  const gpu = hud?.telemetry?.gpu;
  const gpuOnline = Boolean(gpu?.detected || gpu?.available);
  const gpuLabel = gpuOnline
    ? `${gpu.name?.replace(/^NVIDIA GeForce\s+/i, "") || "RTX GPU"} · ${gpu.temperature_c ?? "--"}°C`
    : "Local Core";
  const readinessPct = hud?.readiness?.readiness_pct ?? 88;

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-sidebar-border bg-sidebar">
        <SidebarContent pathname={pathname} health={health} hud={hud} />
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
              hud={hud}
              onNavigate={() => setMobileOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-30 h-14 border-b border-border apex-glass-bar flex items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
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
                {NAV_ITEMS.find((n) => n.to === pathname)?.label ?? "FRAYMUS Apex Studio"}
              </span>
              <span className="hidden xl:inline-flex items-center gap-1.5 text-[11px] font-mono text-muted-foreground bg-muted/80 px-2 py-0.5 rounded-md border border-border/60">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Grand Touring v8.3
              </span>
            </div>
          </div>

          {/* Center / Right Live Cockpit HUD & Smart Steering Wheel */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setWheelOpen(true)}
              className="inline-flex items-center gap-2 h-8 px-2.5 sm:px-3 rounded-lg border border-border bg-muted/60 hover:bg-muted text-xs text-muted-foreground hover:text-foreground transition-colors"
              title="Open Smart Steering Wheel (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="hidden md:inline">Command Wheel...</span>
              <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-background border border-border">Ctrl+K</kbd>
            </button>

            <button
              type="button"
              onClick={() => dispatchStudioJump(navigate, "apex-cockpit")}
              className="hidden md:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 text-[11px] font-mono hover:bg-emerald-500/15 transition-colors whitespace-nowrap"
              title="Live RTX & Engine Readiness HUD — click for Apex Cockpit"
            >
              <Gauge className="w-3.5 h-3.5 shrink-0" />
              <span>{gpuLabel}</span>
              <span className="opacity-60">·</span>
              <span>{readinessPct}%</span>
            </button>

            <Button
              variant="outline"
              size="sm"
              className="h-8 px-2.5 text-xs gap-1.5 whitespace-nowrap border-primary/35 hover:bg-primary/10"
              onClick={() => setDrawerOpen(true)}
              title="Open Global Mission & Render Queue Drawer"
            >
              <Activity className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="hidden sm:inline">Missions</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="h-8 px-2.5 text-xs gap-1.5 whitespace-nowrap"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              title="Switch Paint Mode (Obsidian Dark / Pearl Light)"
            >
              <PaintToggleIcon theme={theme} />
              <span className="hidden sm:inline">{theme === "dark" ? "Obsidian" : "Pearl"}</span>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              onClick={() => setTourOpen(true)}
              title="First-Drive Guided Cockpit Tour"
              aria-label="First-Drive Guided Tour"
            >
              <Compass className="w-4 h-4 text-amber-500" />
            </Button>

            <Link to="/settings" className="hidden xl:inline-flex">
              <Badge
                variant="outline"
                className="inline-flex gap-1.5 border-engine-border/30 bg-engine-bg text-engine-fg font-mono text-[11px] hover:bg-engine-bg/80 cursor-pointer h-8 px-2.5"
              >
                <Sparkles className="w-3 h-3" />
                {health?.provider ? health.provider : "local"}
              </Badge>
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-5 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      <CommandWheel
        open={wheelOpen}
        onClose={() => setWheelOpen(false)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        onOpenTour={() => setTourOpen(true)}
      />
      <FirstDriveTourModal open={tourOpen} onClose={() => setTourOpen(false)} />
      <MissionDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </div>
  );
}

function SidebarContent({ pathname, health, hud, onNavigate }) {
  return (
    <div className="flex flex-col h-full">
      <div className="h-14 px-5 flex items-center gap-2.5 border-b border-sidebar-border">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500/25 to-amber-500/20 border border-primary/40 flex items-center justify-center text-primary shrink-0 shadow-sm">
          <Cpu className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold tracking-tight text-foreground leading-none flex items-center gap-1.5">
            FRAYMUS
            <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-amber-500/15 text-amber-500 border border-amber-500/30">GT</span>
          </div>
          <div className="text-[11px] text-muted-foreground font-mono mt-0.5 truncate">
            Apex Cockpit v8.3
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Grand Touring Chassis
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
                  ? "bg-sidebar-accent text-sidebar-accent-foreground border border-primary/25 shadow-xs"
                  : "text-sidebar-foreground hover:bg-muted/70 hover:text-foreground border border-transparent"
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              <span
                className={cn(
                  "text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0",
                  active
                    ? "bg-primary/15 text-primary"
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
        <div className="rounded-xl bg-muted/50 border border-border/70 p-2.5 text-[11px] space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Owner</span>
            <span className="font-mono text-foreground font-medium truncate max-w-[130px]">
              {hud?.passport?.brand || "Eyeoverthink®"}
            </span>
          </div>
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Storage</span>
            <span className="font-mono text-foreground font-medium inline-flex items-center gap-1">
              <Database className="w-3 h-3 text-emerald-500" />
              SQLite WAL
            </span>
          </div>
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Coverage</span>
            <span className="font-mono text-emerald-500 font-medium">
              {hud?.insurance?.coverage_tier === "FULL_COVERAGE" ? "Full Coverage ✓" : "Armed ✓"}
            </span>
          </div>
          <div className="flex items-center justify-between text-muted-foreground pt-1 border-t border-border/60">
            <span>Engine</span>
            <span className="font-mono text-[10px] text-primary truncate max-w-[130px]">
              {health?.model || "sovereign-v8"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AppShell;
