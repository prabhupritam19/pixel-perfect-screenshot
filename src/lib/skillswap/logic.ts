// Pure SkillSwap rules. Every function takes the current state and `now`, and returns a new
// state or an error message, so the same rules run in the app, the demo seed and the tests.

export const CATEGORIES = [
  "Programming",
  "Design",
  "Languages",
  "Music",
  "Academics",
  "Life Skills",
] as const;
export const LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;

export type Category = (typeof CATEGORIES)[number];
export type Level = (typeof LEVELS)[number];
export type BookingStatus = "Booked" | "Completed" | "Cancelled";
export type TxType = "Starting credits" | "Booking" | "Refund" | "Earning";

export const STARTING_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;
export const FULL_REFUND_WINDOW_MS = 2 * 60 * 60 * 1000;
const MINUTE = 60 * 1000;

export interface Member {
  id: string;
  name: string;
  about: string;
}

export interface Slot {
  id: string;
  start: number;
  bookingId: string | null;
}

export interface Offer {
  id: string;
  mentorId: string;
  title: string;
  description: string;
  category: Category;
  level: Level;
  durationMin: number;
  cost: number;
  slots: Slot[];
  ratings: number[];
}

export interface Booking {
  id: string;
  offerId: string;
  slotId: string;
  learnerId: string;
  mentorId: string;
  title: string;
  start: number;
  end: number;
  cost: number;
  status: BookingStatus;
  rating: number | null;
  createdAt: number;
}

export interface Transaction {
  id: string;
  memberId: string;
  date: number;
  amount: number;
  type: TxType;
  bookingId: string | null;
  session: string | null;
}

export interface AppState {
  version: 1;
  members: Member[];
  offers: Offer[];
  bookings: Booking[];
  transactions: Transaction[];
  currentMemberId: string;
  nextBookingNo: number;
  nextTxNo: number;
  nextOfferNo: number;
}

export type ActionResult =
  | { ok: true; state: AppState; message: string; bookingId?: string }
  | { ok: false; message: string; errors?: Record<string, string> };

export interface OfferInput {
  title: string;
  description: string;
  category: string;
  level: string;
  durationMin: number;
  cost: number;
  slotStarts: number[];
}

const fail = (message: string, errors?: Record<string, string>): ActionResult =>
  errors ? { ok: false, message, errors } : { ok: false, message };

// ---------- read helpers ----------

export function memberName(state: AppState, id: string): string {
  return state.members.find((m) => m.id === id)?.name ?? "Unknown member";
}

/** The wallet balance is always the sum of the member's ledger, so the two can never disagree. */
export function balanceOf(state: AppState, memberId: string): number {
  return state.transactions
    .filter((t) => t.memberId === memberId)
    .reduce((sum, t) => sum + t.amount, 0);
}

export function availableSlots(offer: Offer, now: number): Slot[] {
  return offer.slots
    .filter((s) => s.bookingId === null && s.start > now)
    .sort((a, b) => a.start - b.start);
}

export function averageRating(offer: Offer): number | null {
  if (offer.ratings.length === 0) return null;
  return offer.ratings.reduce((a, b) => a + b, 0) / offer.ratings.length;
}

export function activeBookings(state: AppState, learnerId: string): Booking[] {
  return state.bookings.filter((b) => b.learnerId === learnerId && b.status === "Booked");
}

/** Credits returned for cancelling now: all of them 2+ hours ahead, otherwise half, rounded down. */
export function refundFor(booking: Booking, now: number): number {
  return booking.start - now >= FULL_REFUND_WINDOW_MS ? booking.cost : Math.floor(booking.cost / 2);
}

const overlaps = (aStart: number, aEnd: number, bStart: number, bEnd: number) =>
  aStart < bEnd && bStart < aEnd;

function addTx(
  state: AppState,
  tx: Omit<Transaction, "id">,
): Pick<AppState, "transactions" | "nextTxNo"> {
  return {
    transactions: [...state.transactions, { ...tx, id: `TX-${state.nextTxNo}` }],
    nextTxNo: state.nextTxNo + 1,
  };
}

function setSlotBooking(
  offers: Offer[],
  offerId: string,
  slotId: string,
  bookingId: string | null,
): Offer[] {
  return offers.map((o) =>
    o.id !== offerId
      ? o
      : { ...o, slots: o.slots.map((s) => (s.id === slotId ? { ...s, bookingId } : s)) },
  );
}

// ---------- actions ----------

export function bookSlot(
  state: AppState,
  learnerId: string,
  offerId: string,
  slotId: string,
  now: number,
): ActionResult {
  const offer = state.offers.find((o) => o.id === offerId);
  const slot = offer?.slots.find((s) => s.id === slotId);
  if (!offer || !slot) return fail("This time slot no longer exists.");
  if (offer.mentorId === learnerId) return fail("You can't book your own offer.");
  if (slot.bookingId !== null) return fail("This slot has already been booked by someone else.");
  if (slot.start <= now) return fail("This slot has already started, so it can't be booked.");
  const active = activeBookings(state, learnerId);
  if (active.length >= MAX_ACTIVE_BOOKINGS) {
    return fail(
      `You already have ${MAX_ACTIVE_BOOKINGS} active bookings. Complete or cancel one first.`,
    );
  }
  const end = slot.start + offer.durationMin * MINUTE;
  const clash = state.bookings.find(
    (b) =>
      b.status === "Booked" &&
      (b.learnerId === learnerId || b.mentorId === learnerId) &&
      overlaps(slot.start, end, b.start, b.end),
  );
  if (clash) return fail(`This overlaps with your session "${clash.title}" (${clash.id}).`);
  const balance = balanceOf(state, learnerId);
  if (balance < offer.cost) {
    return fail(
      `Not enough credits: this session costs ${offer.cost} and you have ${balance}.`,
    );
  }

  const bookingId = `SS-${String(state.nextBookingNo).padStart(4, "0")}`;
  const booking: Booking = {
    id: bookingId,
    offerId,
    slotId,
    learnerId,
    mentorId: offer.mentorId,
    title: offer.title,
    start: slot.start,
    end,
    cost: offer.cost,
    status: "Booked",
    rating: null,
    createdAt: now,
  };
  return {
    ok: true,
    bookingId,
    message: `Booked! Your booking ID is ${bookingId}. ${offer.cost} credit${offer.cost === 1 ? "" : "s"} deducted.`,
    state: {
      ...state,
      offers: setSlotBooking(state.offers, offerId, slotId, bookingId),
      bookings: [...state.bookings, booking],
      nextBookingNo: state.nextBookingNo + 1,
      ...addTx(state, {
        memberId: learnerId,
        date: now,
        amount: -offer.cost,
        type: "Booking",
        bookingId,
        session: offer.title,
      }),
    },
  };
}

export function cancelBooking(
  state: AppState,
  learnerId: string,
  bookingId: string,
  now: number,
): ActionResult {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking || booking.learnerId !== learnerId) return fail("Booking not found.");
  if (booking.status !== "Booked") {
    return fail(`Only booked sessions can be cancelled. This one is ${booking.status.toLowerCase()}.`);
  }
  const refund = refundFor(booking, now);
  const full = refund === booking.cost;
  return {
    ok: true,
    message: full
      ? `Cancelled. All ${refund} credits were refunded.`
      : `Cancelled less than 2 hours before the start: ${refund} of ${booking.cost} credits refunded.`,
    state: {
      ...state,
      offers: setSlotBooking(state.offers, booking.offerId, booking.slotId, null),
      bookings: state.bookings.map((b) =>
        b.id === bookingId ? { ...b, status: "Cancelled" as const } : b,
      ),
      ...addTx(state, {
        memberId: learnerId,
        date: now,
        amount: refund,
        type: "Refund",
        bookingId,
        session: booking.title,
      }),
    },
  };
}

export function completeBooking(
  state: AppState,
  mentorId: string,
  bookingId: string,
  now: number,
): ActionResult {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking || booking.mentorId !== mentorId) return fail("Booking not found on your offers.");
  if (booking.status === "Cancelled") return fail("A cancelled session can't be completed.");
  if (booking.status === "Completed") return fail("This session is already completed.");
  if (now < booking.start) return fail("You can mark a session complete only after it has started.");
  return {
    ok: true,
    message: `Session completed. You earned ${booking.cost} credit${booking.cost === 1 ? "" : "s"}.`,
    state: {
      ...state,
      bookings: state.bookings.map((b) =>
        b.id === bookingId ? { ...b, status: "Completed" as const } : b,
      ),
      ...addTx(state, {
        memberId: mentorId,
        date: now,
        amount: booking.cost,
        type: "Earning",
        bookingId,
        session: booking.title,
      }),
    },
  };
}

export function rateBooking(
  state: AppState,
  learnerId: string,
  bookingId: string,
  stars: number,
): ActionResult {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking || booking.learnerId !== learnerId) return fail("Booking not found.");
  if (booking.status !== "Completed") return fail("You can rate a session only after it is completed.");
  if (booking.rating !== null) return fail("You have already rated this session.");
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return fail("Choose a rating from 1 to 5 stars.");
  }
  return {
    ok: true,
    message: `Thanks! You rated this session ${stars} out of 5.`,
    state: {
      ...state,
      bookings: state.bookings.map((b) => (b.id === bookingId ? { ...b, rating: stars } : b)),
      offers: state.offers.map((o) =>
        o.id === booking.offerId ? { ...o, ratings: [...o.ratings, stars] } : o,
      ),
    },
  };
}

export function createOffer(
  state: AppState,
  mentorId: string,
  input: OfferInput,
  now: number,
): ActionResult {
  const errors: Record<string, string> = {};
  const title = input.title.trim();
  if (title.length < 3) errors["title"] = "Enter a title of at least 3 characters.";
  else if (title.length > 60) errors["title"] = "Keep the title under 60 characters.";
  if (!(CATEGORIES as readonly string[]).includes(input.category)) {
    errors["category"] = "Choose a category.";
  }
  if (!(LEVELS as readonly string[]).includes(input.level)) errors["level"] = "Choose a level.";
  if (!Number.isInteger(input.durationMin) || input.durationMin < 15 || input.durationMin > 180) {
    errors["durationMin"] = "Duration must be a whole number from 15 to 180 minutes.";
  }
  if (!Number.isInteger(input.cost) || input.cost < 1 || input.cost > 10) {
    errors["cost"] = "Credit cost must be a whole number from 1 to 10.";
  }

  const starts = [...input.slotStarts].sort((a, b) => a - b);
  const length = input.durationMin * MINUTE;
  if (starts.length === 0) {
    errors["slots"] = "Add at least one time slot.";
  } else if (starts.some((s) => !Number.isFinite(s))) {
    errors["slots"] = "Pick a date and time for every slot.";
  } else if (starts.some((s) => s <= now)) {
    errors["slots"] = "Every time slot must be in the future.";
  } else if (!errors["durationMin"]) {
    const selfClash = starts.some((s, i) => {
      const prev = starts[i - 1];
      return prev !== undefined && s < prev + length;
    });
    const otherClash = state.offers
      .filter((o) => o.mentorId === mentorId)
      .some((o) =>
        o.slots.some((slot) =>
          starts.some((s) =>
            overlaps(s, s + length, slot.start, slot.start + o.durationMin * MINUTE),
          ),
        ),
      );
    if (selfClash) errors["slots"] = "Two of these time slots overlap each other.";
    else if (otherClash) errors["slots"] = "A time slot overlaps one of your other offers.";
  }

  if (Object.keys(errors).length > 0) return fail("Please fix the highlighted fields.", errors);

  const offerId = `OF-${state.nextOfferNo}`;
  const offer: Offer = {
    id: offerId,
    mentorId,
    title,
    description: input.description.trim(),
    category: input.category as Category,
    level: input.level as Level,
    durationMin: input.durationMin,
    cost: input.cost,
    slots: starts.map((start, i) => ({ id: `${offerId}-S${i + 1}`, start, bookingId: null })),
    ratings: [],
  };
  return {
    ok: true,
    message: `"${title}" is now live in the marketplace.`,
    state: { ...state, offers: [...state.offers, offer], nextOfferNo: state.nextOfferNo + 1 },
  };
}
