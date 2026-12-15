import { Link } from "@tanstack/react-router";
import { ArrowLeftRight, CalendarCheck, GraduationCap, Home, RotateCcw, Store, Wallet } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSkillSwap } from "@/lib/skillswap/store";

const NAV = [
  { to: "/", label: "Home", short: "Home", icon: Home },
  { to: "/marketplace", label: "Marketplace", short: "Market", icon: Store },
  { to: "/sessions", label: "My Sessions", short: "Sessions", icon: CalendarCheck },
  { to: "/wallet", label: "Credit Wallet", short: "Wallet", icon: Wallet },
  { to: "/mentor", label: "Mentor Desk", short: "Mentor", icon: GraduationCap },
] as const;

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-gradient text-primary-foreground">
        <ArrowLeftRight className="size-5" />
      </span>
      <span className="text-lg font-extrabold tracking-tight">SkillSwap</span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { state, me, balance, switchMember, reset } = useSkillSwap();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="min-h-screen bg-background lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r bg-sidebar p-5 lg:flex">
        <Logo />
        <nav aria-label="Main" className="mt-8 flex flex-col gap-1">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: true }}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground data-[status=active]:bg-primary data-[status=active]:text-primary-foreground"
            >
              <item.icon className="size-4.5 shrink-0" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl bg-secondary p-4 text-xs text-secondary-foreground">
          <p className="font-semibold">College Roll No.</p>
          <p className="mt-0.5 text-base font-bold tracking-wide">2601030104</p>
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-6">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">
            <label className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden font-medium text-muted-foreground sm:inline">Demo member</span>
              <select
                aria-label="Demo member"
                className="field h-9 w-auto max-w-40 sm:max-w-none"
                value={me?.id ?? ""}
                onChange={(e) => switchMember(e.target.value)}
                disabled={!state}
              >
                {!state && <option value="">Loading…</option>}
                {state?.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
            <Link
              to="/wallet"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-secondary px-3 text-sm font-bold text-secondary-foreground"
              aria-label={`Wallet balance: ${balance} credits`}
            >
              <Wallet className="size-4" />
              <span data-testid="header-balance">{state ? balance : "–"}</span>
            </Link>
            <Button variant="outline" size="sm" className="h-9 rounded-xl" onClick={() => setConfirmReset(true)}>
              <RotateCcw />
              <span>Reset Demo</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12">{children}</main>

      <nav
        aria-label="Main mobile"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-card lg:hidden"
      >
        {NAV.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: true }}
            className="flex flex-col items-center gap-1 px-1 py-2.5 text-[11px] font-semibold text-muted-foreground data-[status=active]:text-primary"
          >
            <item.icon className="size-5" />
            {item.short}
          </Link>
        ))}
      </nav>

      <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset the demo?</DialogTitle>
            <DialogDescription>
              This clears every booking, offer, rating and wallet change you made and brings back the
              original demo data with fresh time slots.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmReset(false)}>
              Keep my data
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                reset();
                setConfirmReset(false);
                toast.success("Demo data has been reset.");
              }}
            >
              Yes, reset
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
