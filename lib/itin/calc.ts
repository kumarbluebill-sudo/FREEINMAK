import type { Itinerary, MealPlan, PriceLine, PriceUnit, TransportMode } from "./types.ts";

export const CURRENCIES: { code: string; symbol: string; locale: string }[] = [
  { code: "INR", symbol: "₹", locale: "en-IN" },
  { code: "USD", symbol: "$", locale: "en-US" },
  { code: "EUR", symbol: "€", locale: "en-IE" },
  { code: "GBP", symbol: "£", locale: "en-GB" },
  { code: "AED", symbol: "AED ", locale: "en-AE" },
  { code: "SGD", symbol: "S$", locale: "en-SG" },
  { code: "THB", symbol: "฿", locale: "en-US" },
  { code: "LKR", symbol: "Rs ", locale: "en-US" },
  { code: "NPR", symbol: "NPR ", locale: "en-US" },
];

export function money(n: number, code = "INR"): string {
  const c = CURRENCIES.find((x) => x.code === code) ?? CURRENCIES[0];
  const v = Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
  const s = v.toLocaleString(c.locale, { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 });
  return `${c.symbol}${s}`;
}

/** Adds days to an ISO date (yyyy-mm-dd) without time-zone drift. */
export function addDays(iso: string, n: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function fmtDate(iso: string, withDay = false): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const wd = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${withDay ? wd + ", " : ""}${d} ${MONTHS[m - 1]} ${y}`;
}

export function dayDate(it: Pick<Itinerary, "startDate">, index: number): string {
  return addDays(it.startDate, index);
}

export function tripDates(it: Pick<Itinerary, "startDate" | "days">): { start: string; end: string } {
  const start = it.startDate;
  const end = it.days.length ? addDays(start, it.days.length - 1) : start;
  return { start, end };
}

export function duration(daysCount: number): string {
  if (daysCount <= 0) return "";
  const nights = daysCount - 1;
  if (nights === 0) return "1 day";
  return `${nights} night${nights === 1 ? "" : "s"} / ${daysCount} days`;
}

export function travellers(it: Pick<Itinerary, "adults" | "children" | "infants">): string {
  const parts: string[] = [];
  if (it.adults) parts.push(`${it.adults} adult${it.adults === 1 ? "" : "s"}`);
  if (it.children) parts.push(`${it.children} child${it.children === 1 ? "" : "ren"}`);
  if (it.infants) parts.push(`${it.infants} infant${it.infants === 1 ? "" : "s"}`);
  return parts.join(", ");
}

/** Overnight towns in order, with repeats removed: "Cochin, Munnar, Thekkady". */
export function route(it: Pick<Itinerary, "days">): string[] {
  const out: string[] = [];
  for (const d of it.days) {
    const p = d.overnight.trim();
    if (p && out[out.length - 1]?.toLowerCase() !== p.toLowerCase()) out.push(p);
  }
  return out;
}

export function meals(d: { breakfast: boolean; lunch: boolean; dinner: boolean }): string {
  const m = [d.breakfast && "Breakfast", d.lunch && "Lunch", d.dinner && "Dinner"].filter(Boolean) as string[];
  return m.length ? m.join(", ") : "No meals";
}

export const MEAL_PLAN_LABEL: Record<Exclude<MealPlan, "">, string> = {
  EP: "Room only (EP)",
  CP: "Breakfast (CP)",
  MAP: "Breakfast and dinner (MAP)",
  AP: "All meals (AP)",
  AI: "All inclusive",
};

export const MODE_LABEL: Record<TransportMode, string> = {
  flight: "Flight",
  train: "Train",
  cab: "Cab",
  bus: "Bus",
  ferry: "Ferry",
  other: "Transfer",
};

export const UNIT_LABEL: Record<PriceUnit, string> = {
  per_adult: "per adult",
  per_child: "per child",
  per_person: "per person",
  per_room: "per room",
  per_vehicle: "per vehicle",
  lump_sum: "lump sum",
};

export const lineTotal = (l: PriceLine) => (Number(l.qty) || 0) * (Number(l.rate) || 0);

export function priceTotals(it: Pick<Itinerary, "prices" | "discount" | "taxRate" | "adults" | "children">) {
  const subtotal = it.prices.reduce((s, l) => s + lineTotal(l), 0);
  const discount = Math.min(Math.max(Number(it.discount) || 0, 0), subtotal);
  const taxable = subtotal - discount;
  const tax = Math.round(taxable * (Number(it.taxRate) || 0)) / 100;
  const total = Math.round((taxable + tax) * 100) / 100;
  const heads = (Number(it.adults) || 0) + (Number(it.children) || 0);
  const perPerson = heads > 0 ? Math.round((total / heads) * 100) / 100 : 0;
  return { subtotal, discount, taxable, tax, total, perPerson, heads };
}

export const lines = (s: string) => s.split("\n").map((x) => x.replace(/^\s*[-•*]\s*/, "").trim()).filter(Boolean);

export function fileName(it: Pick<Itinerary, "title" | "guestName" | "destination">, ext: string): string {
  const base = [it.destination || it.title || "itinerary", it.guestName].filter(Boolean).join(" ").trim();
  const safe = base.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 60) || "itinerary";
  return `${safe}.${ext}`;
}
