import { Link, useNavigate } from "@tanstack/react-router";
import { format } from "date-fns";
import {
  CloudSun,
  History,
  Languages,
  LayoutDashboard,
  LineChart,
  LogOut,
  MapPin,
  Menu,
  PlayCircle,
  Snowflake,
  Sparkles,
  Sprout,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { DemoBadge } from "@/components/common";
import { Footer } from "@/components/Footer";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { LANGUAGES, useAuth } from "@/hooks/useAuth";
import { useFarms, useSelectedFarm } from "@/hooks/useFarmData";
import { api } from "@/services/api";

const NAV = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/farms", label: "My Farms", icon: Sprout },
  { to: "/weather", label: "Weather & Forecast", icon: CloudSun },
  { to: "/alerts", label: "Frost Alerts", icon: Snowflake },
  { to: "/advisories", label: "AI Advisories", icon: Sparkles },
  { to: "/history", label: "Farm History", icon: History },
  { to: "/backtesting", label: "Backtesting", icon: LineChart },
  { to: "/demo", label: "Demo Control", icon: PlayCircle },
] as const;

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, language, setLanguage, signOut } = useAuth();
  const navigate = useNavigate();
  const initials = (user?.name ?? "F")
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="px-5 pt-6 pb-4">
        <Logo tone="light" />
        <p className="mt-2 text-xs text-sidebar-foreground/70">AI-powered frost warning</p>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="Main">
        {NAV.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            {...(onNavigate ? { onClick: onNavigate } : {})}
            className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            activeProps={{ className: "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary hover:text-sidebar-primary-foreground" }}
          >
            <Icon className="size-[18px] shrink-0" aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
      <div className="m-3 space-y-3 rounded-2xl bg-sidebar-accent p-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground">
            {initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-sidebar-accent-foreground">{user?.name ?? "Farmer"}</p>
            <p className="truncate text-xs text-sidebar-foreground/70">{user?.email}</p>
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs text-sidebar-foreground/80">
          <Languages className="size-4 shrink-0" aria-hidden />
          <span className="sr-only">Preferred language</span>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="h-9 w-full rounded-lg border border-sidebar-border bg-sidebar px-2 text-sm text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={async () => {
            await signOut();
            await navigate({ to: "/" });
          }}
          className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-sidebar-border text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar hover:text-sidebar-accent-foreground"
        >
          <LogOut className="size-4" aria-hidden /> Log out
        </button>
      </div>
    </div>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const now = useNow();
  const { data: farms } = useFarms();
  const { farm, select } = useSelectedFarm();

  return (
    <div className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Button variant="outline" size="icon" className="size-10 shrink-0 rounded-xl lg:hidden" onClick={onMenu} aria-label="Open navigation">
          <Menu />
        </Button>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <MapPin className="hidden size-4 shrink-0 text-leaf sm:block" aria-hidden />
          {farms && farms.length > 0 && farm ? (
            <Select value={farm.id} onValueChange={select}>
              <SelectTrigger className="h-10 w-full max-w-64 rounded-xl bg-card" aria-label="Selected farm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {farms.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <span className="text-sm text-muted-foreground">No farm selected</span>
          )}
          {farm && <span className="hidden truncate text-sm text-muted-foreground xl:inline">{farm.village}</span>}
        </div>
        <p className="hidden text-right text-sm leading-tight md:block">
          <span className="block font-medium text-forest-deep">{format(now, "EEEE, d MMMM yyyy")}</span>
          <span className="text-muted-foreground">{format(now, "h:mm a")}</span>
        </p>
        {api.isDemo && <DemoBadge label="Demo mode" className="shrink-0" />}
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        <SidebarContent />
      </aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 border-0 p-0 text-sidebar-foreground">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Main sections of Paala Guard</SheetDescription>
          <SidebarContent onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <div className="lg:pl-64">
        <TopBar onMenu={() => setOpen(true)} />
        <main className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
          {children}
          <Footer />
        </main>
      </div>
    </div>
  );
}
