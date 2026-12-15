const day = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" });
const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });

export const fmtDay = (ms: number) => day.format(ms);
export const fmtTime = (ms: number) => time.format(ms).toUpperCase();
export const fmtDateTime = (ms: number) => `${fmtDay(ms)}, ${fmtTime(ms)}`;
export const credits = (n: number) => `${n} credit${n === 1 ? "" : "s"}`;
export const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();
