import { createFileRoute } from "@tanstack/react-router";
import { Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Empty, Loading, Notice, PageHeader, Panel, Pill, StatusPill } from "@/components/skillswap-ui";
import { Button } from "@/components/ui/button";
import { credits, fmtDay, fmtTime } from "@/lib/skillswap/format";
import {
  CATEGORIES,
  LEVELS,
  availableSlots,
  averageRating,
  completeBooking,
  createOffer,
  memberName,
} from "@/lib/skillswap/logic";
import { useSkillSwap } from "@/lib/skillswap/store";

const TITLE = "Mentor Desk – SkillSwap";
const DESCRIPTION = "Publish your own skill offers and complete sessions to earn time credits.";

export const Route = createFileRoute("/mentor")({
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
  component: MentorDesk,
});

const EMPTY_FORM = { title: "", description: "", category: "", level: "", durationMin: "60", cost: "2" };

function MentorDesk() {
  const { state, me, now, run } = useSkillSwap();
  const [form, setForm] = useState(EMPTY_FORM);
  const [slots, setSlots] = useState<string[]>([""]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<string | null>(null);
  if (!state || !me) return <Loading />;

  const myOffers = state.offers.filter((o) => o.mentorId === me.id);
  const bookings = state.bookings.filter((b) => b.mentorId === me.id).sort((a, b) => a.start - b.start);
  const set = (key: keyof typeof EMPTY_FORM, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const result = run((s, at) =>
      createOffer(
        s,
        me.id,
        {
          title: form.title,
          description: form.description,
          category: form.category,
          level: form.level,
          durationMin: Number(form.durationMin),
          cost: Number(form.cost),
          slotStarts: slots.map((v) => (v ? new Date(v).getTime() : Number.NaN)),
        },
        at,
      ),
    );
    if (result.ok) {
      setErrors({});
      setForm(EMPTY_FORM);
      setSlots([""]);
      setSuccess(result.message);
      toast.success(result.message);
    } else {
      setSuccess(null);
      setErrors(result.errors ?? {});
      toast.error(result.message);
    }
  };

  const err = (key: string) =>
    errors[key] ? <p role="alert" className="mt-1 text-xs font-medium text-destructive">{errors[key]}</p> : null;

  return (
    <div>
      <PageHeader title="Mentor Desk" text={`Offers and incoming sessions for ${me.name}`} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <Panel>
          <h2 className="font-bold">Create a skill offer</h2>
          <form className="mt-4 space-y-4" onSubmit={submit} noValidate>
            <div>
              <label htmlFor="title" className="text-sm font-semibold">Title</label>
              <input id="title" className="field mt-1" value={form.title} maxLength={80} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Intro to Photoshop" />
              {err("title")}
            </div>
            <div>
              <label htmlFor="description" className="text-sm font-semibold">Short description <span className="font-normal text-muted-foreground">(optional)</span></label>
              <input id="description" className="field mt-1" value={form.description} maxLength={140} onChange={(e) => set("description", e.target.value)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="category" className="text-sm font-semibold">Category</label>
                <select id="category" className="field mt-1" value={form.category} onChange={(e) => set("category", e.target.value)}>
                  <option value="">Select…</option>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                {err("category")}
              </div>
              <div>
                <label htmlFor="level" className="text-sm font-semibold">Level</label>
                <select id="level" className="field mt-1" value={form.level} onChange={(e) => set("level", e.target.value)}>
                  <option value="">Select…</option>
                  {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
                {err("level")}
              </div>
              <div>
                <label htmlFor="duration" className="text-sm font-semibold">Duration (minutes)</label>
                <input id="duration" type="number" inputMode="numeric" min={15} max={180} step={5} className="field mt-1" value={form.durationMin} onChange={(e) => set("durationMin", e.target.value)} />
                {err("durationMin")}
              </div>
              <div>
                <label htmlFor="cost" className="text-sm font-semibold">Credit cost</label>
                <input id="cost" type="number" inputMode="numeric" min={1} max={10} className="field mt-1" value={form.cost} onChange={(e) => set("cost", e.target.value)} />
                {err("cost")}
              </div>
            </div>
            <fieldset>
              <legend className="text-sm font-semibold">Time slots</legend>
              <div className="mt-1 space-y-2">
                {slots.map((value, i) => (
                  <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                    <input
                      type="datetime-local"
                      aria-label={`Time slot ${i + 1}`}
                      className="field"
                      value={value}
                      onChange={(e) => setSlots((list) => list.map((v, n) => (n === i ? e.target.value : v)))}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-10 rounded-xl"
                      aria-label={`Remove time slot ${i + 1}`}
                      disabled={slots.length === 1}
                      onClick={() => setSlots((list) => list.filter((_, n) => n !== i))}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                ))}
              </div>
              {err("slots")}
              <Button type="button" variant="ghost" size="sm" className="mt-2 rounded-xl text-primary" onClick={() => setSlots((list) => [...list, ""])}>
                <Plus /> Add another time slot
              </Button>
            </fieldset>
            {success && <Notice kind="success">{success}</Notice>}
            <Button type="submit" className="w-full rounded-xl">Publish offer</Button>
          </form>
        </Panel>

        <div className="space-y-5">
          <Panel>
            <h2 className="font-bold">Bookings on your offers</h2>
            <p className="text-xs text-muted-foreground">Sorted by start time. You earn the credits when you mark a session complete.</p>
            <div className="mt-4 space-y-3">
              {bookings.length === 0 ? (
                <Empty>No one has booked your offers yet.</Empty>
              ) : (
                bookings.map((b) => {
                  const started = now >= b.start;
                  return (
                    <div key={b.id} data-testid="mentor-booking" className="rounded-xl border p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-muted px-2 py-0.5 font-mono text-xs font-semibold">{b.id}</span>
                        <StatusPill status={b.status} />
                        <span className="ml-auto text-sm font-bold">{credits(b.cost)}</span>
                      </div>
                      <p className="mt-2 font-semibold">{b.title}</p>
                      <p className="text-sm text-muted-foreground">
                        Learner: {memberName(state, b.learnerId)} · {fmtDay(b.start)}, {fmtTime(b.start)} – {fmtTime(b.end)}
                      </p>
                      {b.status === "Booked" && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <Button
                            size="sm"
                            className="rounded-xl"
                            disabled={!started}
                            aria-label={`Mark ${b.id} complete`}
                            onClick={() => {
                              const r = run((s, at) => completeBooking(s, me.id, b.id, at));
                              if (r.ok) toast.success(r.message);
                              else toast.error(r.message);
                            }}
                          >
                            Mark complete
                          </Button>
                          {!started && <span className="text-xs text-muted-foreground">Available once the session has started</span>}
                        </div>
                      )}
                      {b.status === "Completed" && (
                        <p className="mt-2 text-xs font-medium text-success">
                          {credits(b.cost)} added to your wallet{b.rating !== null ? ` · learner rated ${b.rating}/5` : ""}
                        </p>
                      )}
                      {b.status === "Cancelled" && (
                        <p className="mt-2 text-xs text-muted-foreground">Cancelled by the learner. No credits earned.</p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </Panel>

          <Panel>
            <h2 className="font-bold">Your offers ({myOffers.length})</h2>
            <div className="mt-4 space-y-3">
              {myOffers.length === 0 ? (
                <Empty>You haven&apos;t published an offer yet.</Empty>
              ) : (
                myOffers.map((o) => {
                  const open = availableSlots(o, now).length;
                  const avg = averageRating(o);
                  return (
                    <div key={o.id} data-testid="my-offer" className="rounded-xl border p-4">
                      <p className="font-semibold">{o.title}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <Pill tone="primary">{o.category}</Pill>
                        <Pill tone="violet">{o.level}</Pill>
                        <Pill>{o.durationMin} min</Pill>
                        <Pill>{credits(o.cost)}</Pill>
                        <Pill>{avg === null ? "No ratings yet" : `${avg.toFixed(1)} ★ (${o.ratings.length})`}</Pill>
                        {open > 0 ? <Pill tone="success">{open} open slot{open === 1 ? "" : "s"}</Pill> : <Pill tone="danger">Fully Booked</Pill>}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
