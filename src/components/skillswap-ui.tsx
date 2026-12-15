import { Star } from "lucide-react";
import type { ReactNode } from "react";

import type { BookingStatus } from "@/lib/skillswap/logic";
import { cn } from "@/lib/utils";

export function PageHeader({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      </div>
      {action}
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5 shadow-card", className)}>
      {children}
    </section>
  );
}

export function Pill({ tone = "muted", children }: { tone?: "primary" | "violet" | "success" | "warning" | "muted" | "danger"; children: ReactNode }) {
  const tones = {
    primary: "bg-primary/10 text-primary",
    violet: "bg-violet/10 text-violet",
    success: "bg-success/12 text-success",
    warning: "bg-warning/12 text-warning",
    danger: "bg-destructive/10 text-destructive",
    muted: "bg-muted text-muted-foreground",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>
      {children}
    </span>
  );
}

export function StatusPill({ status }: { status: BookingStatus }) {
  const tone = status === "Booked" ? "primary" : status === "Completed" ? "success" : "muted";
  return <Pill tone={tone}>{status}</Pill>;
}

export function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn("size-4", n <= Math.round(value) ? "fill-star text-star" : "text-border")}
        />
      ))}
    </span>
  );
}

export function Notice({ kind, children }: { kind: "error" | "success"; children: ReactNode }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "rounded-xl border px-3 py-2 text-sm font-medium",
        kind === "error"
          ? "border-destructive/30 bg-destructive/10 text-destructive"
          : "border-success/30 bg-success/12 text-success",
      )}
    >
      {children}
    </p>
  );
}

export function Loading() {
  return <p className="py-16 text-center text-sm text-muted-foreground">Loading your SkillSwap data…</p>;
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed bg-card px-4 py-10 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}
