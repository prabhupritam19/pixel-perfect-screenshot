import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, Coins, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Empty, Loading, Notice, PageHeader, Pill, Stars } from "@/components/skillswap-ui";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { credits, fmtDay, fmtTime, initials } from "@/lib/skillswap/format";
import {
  CATEGORIES,
  LEVELS,
  availableSlots,
  averageRating,
  bookSlot,
  memberName,
  type Offer,
} from "@/lib/skillswap/logic";
import { useSkillSwap } from "@/lib/skillswap/store";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  level: z.string().optional(),
  sort: z.string().optional(),
});
type SearchKey = keyof z.infer<typeof searchSchema>;

const TITLE = "Skill Marketplace – SkillSwap";
const DESCRIPTION = "Browse skill offers from fellow students and book a session with your time credits.";

export const Route = createFileRoute("/marketplace")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Marketplace,
});

const SORTS = [
  { value: "", label: "Soonest available" },
  { value: "cost-asc", label: "Credit cost: low to high" },
  { value: "cost-desc", label: "Credit cost: high to low" },
  { value: "rating-desc", label: "Rating: high to low" },
  { value: "rating-asc", label: "Rating: low to high" },
];

function Marketplace() {
  const { state, me, now, balance } = useSkillSwap();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [openOfferId, setOpenOfferId] = useState<string | null>(null);

  if (!state || !me) return <Loading />;

  const setParam = (key: SearchKey, value: string) =>
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const next = { ...prev };
        if (value) next[key] = value;
        else delete next[key];
        return next;
      },
    });

  const q = (search.q ?? "").trim().toLowerCase();
  const sort = search.sort ?? "";
  const offers = state.offers
    .filter((o) => {
      if (search.category && o.category !== search.category) return false;
      if (search.level && o.level !== search.level) return false;
      if (!q) return true;
      return (
        o.title.toLowerCase().includes(q) ||
        memberName(state, o.mentorId).toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sort === "cost-asc") return a.cost - b.cost;
      if (sort === "cost-desc") return b.cost - a.cost;
      if (sort === "rating-desc") return (averageRating(b) ?? 0) - (averageRating(a) ?? 0);
      if (sort === "rating-asc") return (averageRating(a) ?? 0) - (averageRating(b) ?? 0);
      const next = (o: Offer) => availableSlots(o, now)[0]?.start ?? Number.POSITIVE_INFINITY;
      return next(a) - next(b);
    });
  const filtered = Boolean(search.q || search.category || search.level || search.sort);
  const openOffer = state.offers.find((o) => o.id === openOfferId) ?? null;

  return (
    <div>
      <PageHeader
        title="Skill Marketplace"
        text={`${offers.length} of ${state.offers.length} offers shown · you have ${credits(balance)}`}
      />

      <div className="mb-5 grid gap-3 rounded-2xl border bg-card p-4 shadow-card sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <label className="relative block">
          <span className="sr-only">Search by skill or mentor</span>
          <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
          <input
            type="search"
            className="field pl-9"
            placeholder="Search by skill or mentor"
            value={search.q ?? ""}
            onChange={(e) => setParam("q", e.target.value)}
          />
        </label>
        <select aria-label="Category" className="field" value={search.category ?? ""} onChange={(e) => setParam("category", e.target.value)}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select aria-label="Level" className="field" value={search.level ?? ""} onChange={(e) => setParam("level", e.target.value)}>
          <option value="">All levels</option>
          {LEVELS.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
        <select aria-label="Sort by" className="field" value={sort} onChange={(e) => setParam("sort", e.target.value)}>
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </div>

      {offers.length === 0 ? (
        <Empty>
          No offers match your search.{" "}
          {filtered && (
            <Link to="/marketplace" className="font-semibold text-primary underline">
              Clear filters
            </Link>
          )}
        </Empty>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {offers.map((offer) => {
            const open = availableSlots(offer, now).length;
            const avg = averageRating(offer);
            const mine = offer.mentorId === me.id;
            const mentor = memberName(state, offer.mentorId);
            return (
              <li key={offer.id} data-testid="offer-card" className="flex flex-col rounded-2xl border bg-card p-5 shadow-card">
                <div className="flex flex-wrap gap-1.5">
                  <Pill tone="primary">{offer.category}</Pill>
                  <Pill tone="violet">{offer.level}</Pill>
                  {mine && <Pill>Your offer</Pill>}
                </div>
                <h2 className="mt-3 text-lg font-bold leading-snug">{offer.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{offer.description}</p>
                <div className="mt-4 flex items-center gap-2.5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground">
                    {initials(mentor)}
                  </span>
                  <span className="min-w-0 truncate text-sm font-semibold">{mentor}</span>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-y-2 text-sm">
                  <div className="flex items-center gap-1.5">
                    <Clock className="size-4 text-muted-foreground" />
                    <dt className="sr-only">Duration</dt>
                    <dd>{offer.durationMin} min</dd>
                  </div>
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Coins className="size-4 text-violet" />
                    <dt className="sr-only">Credit cost</dt>
                    <dd>{credits(offer.cost)}</dd>
                  </div>
                  <div className="col-span-2 flex items-center gap-1.5">
                    <dt className="sr-only">Average rating</dt>
                    <dd className="flex items-center gap-1.5">
                      <Stars value={avg ?? 0} />
                      <span className="font-semibold">{avg === null ? "No ratings yet" : avg.toFixed(1)}</span>
                      {avg !== null && <span className="text-muted-foreground">({offer.ratings.length})</span>}
                    </dd>
                  </div>
                </dl>
                <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                  {open > 0 ? (
                    <Pill tone="success">{open} slot{open === 1 ? "" : "s"} available</Pill>
                  ) : (
                    <Pill tone="danger">Fully Booked</Pill>
                  )}
                  <Button
                    className="rounded-xl"
                    disabled={mine || open === 0}
                    onClick={() => setOpenOfferId(offer.id)}
                    aria-label={`Book ${offer.title}`}
                  >
                    {mine ? "Your offer" : open === 0 ? "Fully Booked" : "Book"}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {openOffer && <BookingDialog key={openOffer.id} offer={openOffer} onClose={() => setOpenOfferId(null)} />}
    </div>
  );
}

function BookingDialog({ offer, onClose }: { offer: Offer; onClose: () => void }) {
  const { state, me, now, balance, run } = useSkillSwap();
  const [slotId, setSlotId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  if (!state || !me) return null;
  const slots = availableSlots(offer, now);

  const confirm = () => {
    if (!slotId) {
      setError("Choose a time slot first.");
      return;
    }
    const result = run((s, at) => bookSlot(s, me.id, offer.id, slotId, at));
    if (result.ok) {
      setError(null);
      setDone(result.message);
      toast.success(result.message);
    } else {
      setError(result.message);
      toast.error(result.message);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{offer.title}</DialogTitle>
          <DialogDescription>
            With {memberName(state, offer.mentorId)} · {offer.durationMin} min · costs {credits(offer.cost)} · you
            have {credits(balance)}
          </DialogDescription>
        </DialogHeader>
        {done ? (
          <>
            <Notice kind="success">{done}</Notice>
            <DialogFooter>
              <Button variant="outline" onClick={onClose}>Keep browsing</Button>
              <Button asChild>
                <Link to="/sessions">View my sessions</Link>
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            {slots.length === 0 ? (
              <Notice kind="error">This offer is fully booked.</Notice>
            ) : (
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Choose a time slot</legend>
                <div className="grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2">
                  {slots.map((slot) => (
                    <label
                      key={slot.id}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium",
                        slotId === slot.id ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted",
                      )}
                    >
                      <input
                        type="radio"
                        name="slot"
                        className="accent-primary"
                        checked={slotId === slot.id}
                        onChange={() => {
                          setSlotId(slot.id);
                          setError(null);
                        }}
                      />
                      {fmtDay(slot.start)}, {fmtTime(slot.start)}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {error && <Notice kind="error">{error}</Notice>}
            <DialogFooter>
              <Button variant="outline" onClick={onClose}>Close</Button>
              <Button onClick={confirm} disabled={slots.length === 0}>
                Confirm booking · {credits(offer.cost)}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
