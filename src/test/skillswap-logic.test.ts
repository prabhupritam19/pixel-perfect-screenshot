import { describe, expect, it } from "vitest";

import {
  availableSlots,
  averageRating,
  balanceOf,
  bookSlot,
  cancelBooking,
  completeBooking,
  createOffer,
  rateBooking,
  type AppState,
} from "@/lib/skillswap/logic";
import { createSeedState } from "@/lib/skillswap/seed";

const HOUR = 60 * 60 * 1000;
const NOW = new Date(2026, 11, 15, 9, 20).getTime();
const at = (hoursAhead: number) => NOW + hoursAhead * HOUR;

/** Five members with 10 credits each, no history, and offers by m2 at the given start hours. */
function blank(): AppState {
  const seed = createSeedState(NOW);
  return {
    ...seed,
    offers: [],
    bookings: [],
    transactions: seed.transactions.filter((t) => t.type === "Starting credits"),
  };
}

function withOffer(state: AppState, mentorId: string, cost: number, hours: number[], durationMin = 60) {
  const r = createOffer(
    state,
    mentorId,
    { title: `Skill ${state.nextOfferNo}`, description: "", category: "Design", level: "Beginner", durationMin, cost, slotStarts: hours.map(at) },
    NOW,
  );
  if (!r.ok) throw new Error(r.message);
  const offer = r.state.offers.at(-1);
  if (!offer) throw new Error("no offer");
  return { state: r.state, offer };
}

function mustBook(state: AppState, learner: string, offerId: string, slotId: string, now = NOW) {
  const r = bookSlot(state, learner, offerId, slotId, now);
  if (!r.ok || !r.bookingId) throw new Error(r.ok ? "no id" : r.message);
  return { state: r.state, id: r.bookingId };
}

const slotId = (offer: { slots: { id: string }[] }, i: number) => offer.slots[i]?.id ?? "";

describe("demo data", () => {
  const seed = createSeedState(NOW);
  it("has at least 12 offers and 4 members", () => {
    expect(seed.offers.length).toBeGreaterThanOrEqual(12);
    expect(seed.members.length).toBeGreaterThanOrEqual(4);
  });
  it("gives every offer but the fully booked one several open slots within 7 days", () => {
    for (const o of seed.offers) {
      const open = availableSlots(o, NOW);
      if (o.title.startsWith("Poster Design")) expect(open).toHaveLength(0);
      else expect(open.length).toBeGreaterThanOrEqual(2);
      for (const s of open) expect(s.start - NOW).toBeLessThanOrEqual(7 * 24 * HOUR);
    }
  });
  it("starts every member with 10 credits", () => {
    for (const m of blank().members) expect(balanceOf(blank(), m.id)).toBe(10);
  });
});

describe("booking", () => {
  it("deducts credits at once, takes the slot and issues a unique ID", () => {
    const { state, offer } = withOffer(blank(), "m2", 3, [5, 30]);
    const a = mustBook(state, "m1", offer.id, slotId(offer, 0));
    const b = mustBook(a.state, "m3", offer.id, slotId(offer, 1));
    expect(balanceOf(a.state, "m1")).toBe(7);
    expect(a.id).not.toBe(b.id);
    expect(availableSlots(b.state.offers[0]!, NOW)).toHaveLength(0);
    expect(balanceOf(a.state, "m2")).toBe(10);
  });
  it("refuses a slot someone already booked", () => {
    const { state, offer } = withOffer(blank(), "m2", 1, [5]);
    const a = mustBook(state, "m1", offer.id, slotId(offer, 0));
    expect(bookSlot(a.state, "m3", offer.id, slotId(offer, 0), NOW).ok).toBe(false);
  });
  it("refuses a slot that has started", () => {
    const { state, offer } = withOffer(blank(), "m2", 1, [5]);
    expect(bookSlot(state, "m1", offer.id, slotId(offer, 0), at(6)).ok).toBe(false);
  });
  it("refuses your own offer", () => {
    const { state, offer } = withOffer(blank(), "m2", 1, [5]);
    expect(bookSlot(state, "m2", offer.id, slotId(offer, 0), NOW).ok).toBe(false);
  });
  it("refuses when credits are short", () => {
    let { state, offer } = withOffer(blank(), "m2", 6, [5, 30]);
    state = mustBook(state, "m1", offer.id, slotId(offer, 0)).state;
    const r = bookSlot(state, "m1", offer.id, slotId(offer, 1), NOW);
    expect(r.ok).toBe(false);
    expect(balanceOf(state, "m1")).toBe(4);
  });
  it("refuses a fourth active booking", () => {
    let { state, offer } = withOffer(blank(), "m2", 1, [5, 30, 55, 80]);
    for (const i of [0, 1, 2]) state = mustBook(state, "m1", offer.id, slotId(offer, i)).state;
    expect(bookSlot(state, "m1", offer.id, slotId(offer, 3), NOW).ok).toBe(false);
  });
  it("refuses a session that overlaps another of yours", () => {
    const a = withOffer(blank(), "m2", 1, [5], 90);
    const b = withOffer(a.state, "m3", 1, [6]);
    const booked = mustBook(b.state, "m1", a.offer.id, slotId(a.offer, 0));
    expect(bookSlot(booked.state, "m1", b.offer.id, slotId(b.offer, 0), NOW).ok).toBe(false);
  });
});

describe("cancelling", () => {
  it("refunds 100% two hours or more before the start and frees the slot", () => {
    const { state, offer } = withOffer(blank(), "m2", 5, [5]);
    const b = mustBook(state, "m1", offer.id, slotId(offer, 0));
    const r = cancelBooking(b.state, "m1", b.id, at(3));
    expect(r.ok && balanceOf(r.state, "m1")).toBe(10);
    expect(r.ok && r.state.offers[0]?.slots[0]?.bookingId).toBe(null);
    expect(r.ok && r.state.bookings[0]?.status).toBe("Cancelled");
  });
  it("refunds 50% rounded down inside two hours", () => {
    const { state, offer } = withOffer(blank(), "m2", 5, [5]);
    const b = mustBook(state, "m1", offer.id, slotId(offer, 0));
    const r = cancelBooking(b.state, "m1", b.id, at(3.5));
    expect(r.ok && balanceOf(r.state, "m1")).toBe(7);
  });
  it("is allowed only while the status is Booked", () => {
    const { state, offer } = withOffer(blank(), "m2", 2, [5]);
    const b = mustBook(state, "m1", offer.id, slotId(offer, 0));
    const cancelled = cancelBooking(b.state, "m1", b.id, NOW);
    expect(cancelled.ok && cancelBooking(cancelled.state, "m1", b.id, NOW).ok).toBe(false);
    const done = completeBooking(b.state, "m2", b.id, at(6));
    expect(done.ok && cancelBooking(done.state, "m1", b.id, at(6)).ok).toBe(false);
  });
});

describe("completing and rating", () => {
  it("pays the mentor only on completion, and only after the start", () => {
    const { state, offer } = withOffer(blank(), "m2", 4, [5]);
    const b = mustBook(state, "m1", offer.id, slotId(offer, 0));
    expect(balanceOf(b.state, "m2")).toBe(10);
    expect(completeBooking(b.state, "m2", b.id, at(4)).ok).toBe(false);
    const done = completeBooking(b.state, "m2", b.id, at(5));
    expect(done.ok && balanceOf(done.state, "m2")).toBe(14);
    expect(done.ok && completeBooking(done.state, "m2", b.id, at(6)).ok).toBe(false);
  });
  it("never completes a cancelled session", () => {
    const { state, offer } = withOffer(blank(), "m2", 4, [5]);
    const b = mustBook(state, "m1", offer.id, slotId(offer, 0));
    const cancelled = cancelBooking(b.state, "m1", b.id, NOW);
    expect(cancelled.ok && completeBooking(cancelled.state, "m2", b.id, at(6)).ok).toBe(false);
  });
  it("takes one rating of 1 to 5 after completion and updates the average", () => {
    const { state, offer } = withOffer(blank(), "m2", 1, [5, 30]);
    const b = mustBook(state, "m1", offer.id, slotId(offer, 0));
    expect(rateBooking(b.state, "m1", b.id, 5).ok).toBe(false);
    const done = completeBooking(b.state, "m2", b.id, at(6));
    if (!done.ok) throw new Error(done.message);
    expect(rateBooking(done.state, "m1", b.id, 6).ok).toBe(false);
    expect(rateBooking(done.state, "m1", b.id, 0).ok).toBe(false);
    const rated = rateBooking(done.state, "m1", b.id, 4);
    if (!rated.ok) throw new Error(rated.message);
    expect(averageRating(rated.state.offers[0]!)).toBe(4);
    expect(rateBooking(rated.state, "m1", b.id, 2).ok).toBe(false);
  });
});

describe("creating offers", () => {
  const valid = { title: "Chess openings", description: "", category: "Life Skills", level: "Beginner", durationMin: 60, cost: 2, slotStarts: [at(5)] };
  it("accepts a complete offer", () => {
    expect(createOffer(blank(), "m1", valid, NOW).ok).toBe(true);
  });
  it.each([
    ["title", { title: " " }],
    ["category", { category: "" }],
    ["level", { level: "Expert" }],
    ["durationMin", { durationMin: 0 }],
    ["cost", { cost: 2.5 }],
    ["slots", { slotStarts: [] }],
    ["slots", { slotStarts: [at(-1)] }],
  ])("rejects a bad %s", (field, patch) => {
    const r = createOffer(blank(), "m1", { ...valid, ...patch }, NOW);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.errors?.[field]).toBeTruthy();
  });
});

describe("ledger", () => {
  it("keeps every wallet equal to its transactions, with credits never created from nothing", () => {
    const seed = createSeedState(NOW);
    const held = seed.bookings.filter((b) => b.status === "Booked").reduce((n, b) => n + b.cost, 0);
    const total = seed.members.reduce((n, m) => n + balanceOf(seed, m.id), 0);
    expect(total + held).toBe(seed.members.length * 10);
    expect(seed.transactions.filter((t) => t.type === "Booking")).toHaveLength(seed.bookings.length);
  });
});
