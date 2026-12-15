import {
  STARTING_CREDITS,
  bookSlot,
  completeBooking,
  rateBooking,
  type AppState,
  type Category,
  type Level,
  type Member,
  type Offer,
} from "./logic";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const MEMBERS: Member[] = [
  { id: "m1", name: "Aarav Mehta", about: "B.Tech CSE, 2nd year" },
  { id: "m2", name: "Priya Nair", about: "B.Des Visual Communication" },
  { id: "m3", name: "Rohan Das", about: "B.Sc Mathematics, plays guitar" },
  { id: "m4", name: "Sneha Kapoor", about: "BA English, debate club lead" },
  { id: "m5", name: "Kabir Singh", about: "BBA Analytics, placement cell" },
];

type OfferSeed = [
  mentorId: string,
  title: string,
  description: string,
  category: Category,
  level: Level,
  durationMin: number,
  cost: number,
  ratings: number[],
];

const OFFERS: OfferSeed[] = [
  ["m1", "Python Basics for Absolute Beginners", "Variables, loops and your first small program, explained from zero.", "Programming", "Beginner", 60, 2, [5, 4, 5, 5]],
  ["m1", "Git & GitHub Crash Course", "Commits, branches and pull requests for your next group project.", "Programming", "Intermediate", 45, 2, [4, 4, 5]],
  ["m1", "Data Structures Interview Prep", "Arrays, trees and graphs through real placement questions.", "Programming", "Advanced", 90, 4, [5, 5, 4, 5, 5]],
  ["m2", "Figma UI Design Fundamentals", "Frames, auto layout and components by designing a simple app screen.", "Design", "Beginner", 60, 3, [5, 5, 4]],
  ["m2", "Poster Design with Canva", "Make a clean event poster for your club in one sitting.", "Design", "Beginner", 45, 1, [4, 3, 4]],
  ["m2", "Spoken Malayalam for Travellers", "Everyday phrases for shops, buses and making friends in Kerala.", "Languages", "Beginner", 30, 1, [5, 4]],
  ["m3", "Acoustic Guitar: First Chords", "Learn G, C, D and Em and play your first full song.", "Music", "Beginner", 45, 2, [5, 5, 5, 4]],
  ["m3", "Calculus Problem-Solving Clinic", "Bring your limits and integration doubts; we solve them together.", "Academics", "Intermediate", 60, 3, [4, 5, 4, 4]],
  ["m3", "Music Theory for Songwriters", "Keys, progressions and how to write a chorus that sticks.", "Music", "Advanced", 60, 4, [5, 4]],
  ["m4", "Conversational Spanish", "Practise real conversations: introductions, food and travel.", "Languages", "Intermediate", 60, 3, [4, 5, 5]],
  ["m4", "Public Speaking Confidence", "Structure a two-minute talk and deliver it without freezing.", "Life Skills", "Beginner", 45, 2, [5, 5, 4, 5]],
  ["m4", "IELTS Speaking Practice", "A full mock speaking test with band-wise feedback.", "Languages", "Advanced", 60, 4, [4, 4, 5]],
  ["m5", "Excel for Data Analysis", "Pivot tables, lookups and charts on a real sales dataset.", "Academics", "Intermediate", 60, 3, [5, 4, 4, 5]],
  ["m5", "Resume & LinkedIn Review", "Line-by-line feedback on your resume and profile before placements.", "Life Skills", "Beginner", 30, 1, [5, 5, 5]],
  ["m5", "React Fundamentals", "Components, props and state by building a small to-do app.", "Programming", "Intermediate", 90, 5, [5, 4, 5]],
];

// Each mentor's three offers use different hours of the day, so their own slots never clash.
const HOURS_BY_POSITION: [number, number][] = [
  [10, 15],
  [12, 17],
  [19, 8],
];

function dayAt(now: number, dayOffset: number, hour: number): number {
  const d = new Date(now);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, 0, 0, 0);
  return d.getTime();
}

/** Builds the demo data relative to `now`, so there are always open slots in the next 7 days. */
export function createSeedState(now: number): AppState {
  const thisHour = new Date(now).setMinutes(0, 0, 0);
  const nextHour = thisHour + HOUR;

  const offers: Offer[] = OFFERS.map((o, i) => {
    const [mentorId, title, description, category, level, durationMin, cost, ratings] = o;
    const [hourA, hourB] = HOURS_BY_POSITION[i % 3] ?? [10, 15];
    const firstDay = (i % 3) + 1;
    const starts = [
      dayAt(now, firstDay, hourA),
      dayAt(now, firstDay + 2, hourB),
      dayAt(now, firstDay + 3, hourA),
      ...(i % 2 === 0 ? [dayAt(now, 6, hourB)] : []),
    ];
    // Extra slots that set up the demo history below.
    if (title.startsWith("Python Basics")) starts.push(thisHour - HOUR);
    if (title.startsWith("Git & GitHub")) starts.push(nextHour + 4 * HOUR);
    if (title.startsWith("Excel")) starts.push(nextHour + HOUR);
    if (title.startsWith("Public Speaking")) starts.push(thisHour - 26 * HOUR);
    if (title.startsWith("Acoustic Guitar")) starts.push(thisHour - 49 * HOUR);
    if (title.startsWith("Poster Design")) starts.length = 1;
    const id = `OF-${i + 1}`;
    return {
      id,
      mentorId,
      title,
      description,
      category,
      level,
      durationMin,
      cost,
      ratings,
      slots: [...new Set(starts)]
        .sort((a, b) => a - b)
        .map((start, n) => ({ id: `${id}-S${n + 1}`, start, bookingId: null })),
    };
  });

  let state: AppState = {
    version: 1,
    members: MEMBERS,
    offers,
    bookings: [],
    transactions: MEMBERS.map((m, i) => ({
      id: `TX-${i + 1}`,
      memberId: m.id,
      date: now - 7 * DAY,
      amount: STARTING_CREDITS,
      type: "Starting credits" as const,
      bookingId: null,
      session: null,
    })),
    currentMemberId: "m1",
    nextBookingNo: 1,
    nextTxNo: MEMBERS.length + 1,
    nextOfferNo: OFFERS.length + 1,
  };

  // The history goes through the same rules as the app, so wallets and slots stay consistent.
  const book = (learnerId: string, titleStart: string, start: number | "first"): string => {
    const offer = state.offers.find((o) => o.title.startsWith(titleStart));
    const slot = start === "first" ? offer?.slots[0] : offer?.slots.find((s) => s.start === start);
    if (!offer || !slot) throw new Error(`Seed slot missing for ${titleStart}`);
    const r = bookSlot(state, learnerId, offer.id, slot.id, now - 3 * DAY);
    if (!r.ok || !r.bookingId) throw new Error(`Seed booking failed for ${titleStart}`);
    state = r.state;
    return r.bookingId;
  };
  const complete = (mentorId: string, bookingId: string, at: number) => {
    const r = completeBooking(state, mentorId, bookingId, at);
    if (!r.ok) throw new Error(r.message);
    state = r.state;
  };

  // Sneha learned guitar from Rohan two days ago, and rated it.
  const guitar = book("m4", "Acoustic Guitar", thisHour - 49 * HOUR);
  complete("m3", guitar, thisHour - 48 * HOUR);
  const rated = rateBooking(state, "m4", guitar, 5);
  if (rated.ok) state = rated.state;
  // Aarav finished a public speaking session yesterday and can still rate it.
  const speaking = book("m1", "Public Speaking", thisHour - 26 * HOUR);
  complete("m4", speaking, thisHour - 25 * HOUR);
  // Priya's Python session with Aarav has started: Aarav can mark it complete.
  book("m2", "Python Basics", thisHour - HOUR);
  // Rohan has an upcoming Git session with Aarav.
  book("m3", "Git & GitHub", nextHour + 4 * HOUR);
  // Aarav's Excel session starts in under 2 hours: cancelling it refunds only half.
  book("m1", "Excel", nextHour + HOUR);
  // Kabir took the only Canva slot, so that offer is fully booked.
  book("m5", "Poster Design", "first");

  return state;
}
