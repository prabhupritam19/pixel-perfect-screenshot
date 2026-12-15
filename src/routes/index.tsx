import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarCheck, GraduationCap, Store, Wallet } from "lucide-react";

import { Panel } from "@/components/skillswap-ui";
import { Button } from "@/components/ui/button";
import { activeBookings, availableSlots } from "@/lib/skillswap/logic";
import { useSkillSwap } from "@/lib/skillswap/store";

const TITLE = "SkillSwap – Peer Skill Exchange & Time-Credit Platform";
const DESCRIPTION =
  "Teach what you know, learn what you don't. Students swap skills using time credits instead of money.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const MODULES = [
  { to: "/marketplace", icon: Store, title: "Skill Marketplace", text: "Search, filter and sort skill offers from fellow students." },
  { to: "/sessions", icon: CalendarCheck, title: "My Sessions", text: "Track bookings, cancel with a refund and rate completed sessions." },
  { to: "/wallet", icon: Wallet, title: "Credit Wallet", text: "See your balance and every credit that moved in or out." },
  { to: "/mentor", icon: GraduationCap, title: "Mentor Desk", text: "Publish your own offers and mark sessions complete to earn." },
] as const;

function Index() {
  const { state, me, balance, now } = useSkillSwap();
  const stats = state && me
    ? [
        { label: "Your credits", value: balance },
        { label: "Active bookings", value: activeBookings(state, me.id).length },
        { label: "Your offers", value: state.offers.filter((o) => o.mentorId === me.id).length },
        { label: "Open slots this week", value: state.offers.reduce((n, o) => n + availableSlots(o, now).length, 0) },
      ]
    : [];

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl bg-brand-gradient p-6 text-primary-foreground shadow-card sm:p-10">
        <p className="inline-flex rounded-full bg-primary-foreground/15 px-3 py-1 text-xs font-semibold tracking-wide">
          Peer Skill Exchange &amp; Time-Credit Platform
        </p>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-6xl">SkillSwap</h1>
        <p className="mt-3 max-w-xl text-base text-primary-foreground/90 sm:text-lg">
          Teach what you know, learn what you don&apos;t. Every hour you mentor earns time credits you
          can spend on sessions from other students — no money involved.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button asChild size="lg" variant="secondary" className="rounded-xl">
            <Link to="/marketplace">
              Browse skills <ArrowRight />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="rounded-xl border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
            <Link to="/mentor">Offer a skill</Link>
          </Button>
        </div>
        <p className="mt-8 inline-flex flex-wrap items-baseline gap-x-2 rounded-2xl bg-primary-foreground/15 px-4 py-2.5 text-sm font-medium">
          College Roll No.
          <span className="text-xl font-extrabold tracking-wider" data-testid="roll-number">
            2601030104
          </span>
        </p>
      </section>

      {me && (
        <section aria-label="Your overview">
          <h2 className="mb-3 text-sm font-semibold text-muted-foreground">
            Signed in as demo member <span className="text-foreground">{me.name}</span> · {me.about}
          </h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map((s) => (
              <Panel key={s.label} className="p-4">
                <p className="text-3xl font-extrabold text-brand-gradient">{s.value}</p>
                <p className="mt-1 text-xs font-medium text-muted-foreground">{s.label}</p>
              </Panel>
            ))}
          </div>
        </section>
      )}

      <section aria-label="Modules" className="grid gap-3 sm:grid-cols-2">
        {MODULES.map((m) => (
          <Link key={m.to} to={m.to} className="group rounded-2xl border bg-card p-5 shadow-card transition-colors hover:border-primary/50">
            <span className="grid size-10 place-items-center rounded-xl bg-secondary text-secondary-foreground">
              <m.icon className="size-5" />
            </span>
            <h3 className="mt-3 flex items-center gap-1 font-bold">
              {m.title}
              <ArrowRight className="size-4 text-primary opacity-0 transition-opacity group-hover:opacity-100" />
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">{m.text}</p>
          </Link>
        ))}
      </section>

      <Panel>
        <h2 className="font-bold">How time credits work</h2>
        <ol className="mt-3 grid gap-4 text-sm text-muted-foreground sm:grid-cols-3">
          <li><span className="font-semibold text-foreground">1. Start with 10 credits.</span> Every demo member gets the same starting balance.</li>
          <li><span className="font-semibold text-foreground">2. Book a session.</span> Credits leave your wallet the moment you book a time slot.</li>
          <li><span className="font-semibold text-foreground">3. Teach to earn.</span> Mentors receive the credits once the session is marked complete.</li>
        </ol>
      </Panel>
    </div>
  );
}
