import { createFileRoute, Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Empty, Loading, PageHeader, Stars, StatusPill } from "@/components/skillswap-ui";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { credits, fmtDay, fmtTime } from "@/lib/skillswap/format";
import {
  MAX_ACTIVE_BOOKINGS,
  cancelBooking,
  memberName,
  rateBooking,
  refundFor,
  type Booking,
} from "@/lib/skillswap/logic";
import { useSkillSwap } from "@/lib/skillswap/store";

const TITLE = "My Sessions – SkillSwap";
const DESCRIPTION = "Your booked, completed and cancelled SkillSwap sessions, with refunds and ratings.";

export const Route = createFileRoute("/sessions")({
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
  component: Sessions,
});

const ORDER = { Booked: 0, Completed: 1, Cancelled: 2 } as const;

function Sessions() {
  const { state, me, now, run } = useSkillSwap();
  const [cancelId, setCancelId] = useState<string | null>(null);
  if (!state || !me) return <Loading />;

  const mine = state.bookings
    .filter((b) => b.learnerId === me.id)
    .sort((a, b) =>
      a.status !== b.status
        ? ORDER[a.status] - ORDER[b.status]
        : a.status === "Booked"
          ? a.start - b.start
          : b.start - a.start,
    );
  const active = mine.filter((b) => b.status === "Booked").length;
  const toCancel = mine.find((b) => b.id === cancelId) ?? null;

  const report = (result: { ok: boolean; message: string }) =>
    result.ok ? toast.success(result.message) : toast.error(result.message);

  return (
    <div>
      <PageHeader
        title="My Sessions"
        text={`${active} of ${MAX_ACTIVE_BOOKINGS} active bookings used · sessions you booked as a learner`}
        action={
          <Button asChild className="rounded-xl">
            <Link to="/marketplace">Book another session</Link>
          </Button>
        }
      />

      {mine.length === 0 ? (
        <Empty>{me.name} has no sessions yet. Book one from the marketplace.</Empty>
      ) : (
        <ul className="space-y-3">
          {mine.map((b) => (
            <SessionCard
              key={b.id}
              booking={b}
              mentor={memberName(state, b.mentorId)}
              onCancel={() => setCancelId(b.id)}
              onRate={(stars) => report(run((s) => rateBooking(s, me.id, b.id, stars)))}
            />
          ))}
        </ul>
      )}

      <Dialog open={toCancel !== null} onOpenChange={(open) => !open && setCancelId(null)}>
        {toCancel && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Cancel booking {toCancel.id}?</DialogTitle>
              <DialogDescription>
                {toCancel.title} on {fmtDay(toCancel.start)} at {fmtTime(toCancel.start)}.{" "}
                {refundFor(toCancel, now) === toCancel.cost
                  ? `It starts in 2 hours or more, so you get all ${credits(toCancel.cost)} back.`
                  : `It starts in less than 2 hours, so you get 50% back: ${credits(refundFor(toCancel, now))} of ${toCancel.cost}.`}{" "}
                The time slot becomes available to others again.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCancelId(null)}>Keep session</Button>
              <Button
                variant="destructive"
                onClick={() => {
                  report(run((s, at) => cancelBooking(s, me.id, toCancel.id, at)));
                  setCancelId(null);
                }}
              >
                Cancel session
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function SessionCard({
  booking: b,
  mentor,
  onCancel,
  onRate,
}: {
  booking: Booking;
  mentor: string;
  onCancel: () => void;
  onRate: (stars: number) => void;
}) {
  return (
    <li data-testid="session-card" className="rounded-2xl border bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-lg bg-muted px-2 py-0.5 font-mono text-xs font-semibold">{b.id}</span>
        <StatusPill status={b.status} />
      </div>
      <h2 className="mt-2 text-lg font-bold">{b.title}</h2>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
        <div><dt className="text-xs text-muted-foreground">Mentor</dt><dd className="font-semibold">{mentor}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Date</dt><dd className="font-semibold">{fmtDay(b.start)}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Time</dt><dd className="font-semibold">{fmtTime(b.start)} – {fmtTime(b.end)}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Credits</dt><dd className="font-semibold">{b.cost}</dd></div>
      </dl>

      {b.status === "Booked" && (
        <div className="mt-4 border-t pt-4">
          <Button variant="outline" size="sm" className="rounded-xl" onClick={onCancel} aria-label={`Cancel ${b.id}`}>
            Cancel booking
          </Button>
        </div>
      )}
      {b.status === "Completed" && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4 text-sm">
          {b.rating === null ? (
            <>
              <span className="font-semibold">Rate this session:</span>
              <span className="flex">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-label={`Rate ${b.id} ${n} star${n === 1 ? "" : "s"}`}
                    onClick={() => onRate(n)}
                    className="group grid size-9 cursor-pointer place-items-center rounded-lg hover:bg-muted"
                  >
                    <Star className="size-5 text-muted-foreground group-hover:fill-star group-hover:text-star" />
                  </button>
                ))}
              </span>
            </>
          ) : (
            <>
              <span className="font-semibold">Your rating:</span>
              <Stars value={b.rating} />
              <span>{b.rating} / 5</span>
            </>
          )}
        </div>
      )}
    </li>
  );
}
