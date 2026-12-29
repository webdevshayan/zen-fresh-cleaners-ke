export function kes(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  return `KES ${n.toLocaleString("en-KE")}`;
}

export function kesRange(low: number | null | undefined, high: number | null | undefined): string {
  if (low === null || low === undefined || high === null || high === undefined) return "—";
  return `KES ${low.toLocaleString("en-KE")}–${high.toLocaleString("en-KE")}`;
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function prettyDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-KE", { weekday: "short", day: "numeric", month: "short" });
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Monday of the week containing iso. */
export function weekStart(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  const day = (d.getDay() + 6) % 7;
  return addDays(iso, -day);
}

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function statusChipClass(status: string): string {
  switch (status) {
    case "new":
      return "bg-cobalt/10 text-cobalt dark:bg-skyblue/15 dark:text-skyblue";
    case "quoted":
      return "bg-citron/25 text-amber-800 dark:bg-citron/20 dark:text-citron";
    case "won":
    case "confirmed":
    case "paid":
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300";
    case "lost":
    case "cancelled":
      return "bg-danger/10 text-danger dark:bg-danger/20 dark:text-red-300";
    case "in_progress":
      return "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300";
    case "done":
      return "bg-stone-200 text-stone-700 dark:bg-white/10 dark:text-stone-300";
    case "due":
      return "bg-danger/15 text-danger dark:bg-danger/25 dark:text-red-300";
    case "deposit_paid":
      return "bg-citron/30 text-amber-800 dark:bg-citron/20 dark:text-citron";
    default:
      return "bg-black/5 text-stone-600 dark:bg-white/10 dark:text-stone-300";
  }
}
