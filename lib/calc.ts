import { hotelGstRate } from "./presets.ts";
import type { Invoice, Item } from "./types.ts";

export const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export interface LineCalc {
  item: Item;
  gross: number; // qty x rate
  taxable: number; // after discount
  gstRate: number;
  gst: number;
  total: number;
}

export interface TaxRow {
  rate: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
}

export interface Totals {
  lines: LineCalc[];
  interState: boolean;
  taxable: number;
  passThrough: number;
  cgst: number;
  sgst: number;
  igst: number;
  gst: number;
  taxRows: TaxRow[];
  subtotal: number;
  tcsBase: number;
  tcs: number;
  roundOff: number;
  grandTotal: number;
  advance: number;
  balance: number;
}

export function effectiveGstRate(item: Item): number {
  if (item.passThrough) return 0;
  if (item.kind === "hotel_room" && item.autoGst) return hotelGstRate(item.rate);
  return item.gstRate;
}

export function calcLine(item: Item, gstApplies: boolean): LineCalc {
  const gross = r2((item.qty || 0) * (item.rate || 0));
  const taxable = r2(Math.max(0, gross - (item.discount || 0)));
  const gstRate = gstApplies ? effectiveGstRate(item) : 0;
  const gst = r2((taxable * gstRate) / 100);
  return { item, gross, taxable, gstRate, gst, total: r2(taxable + gst) };
}

/**
 * Supply is inter-state (IGST) when the place of supply is in a different
 * state from the supplier's registration. Export (code 96) is treated as IGST.
 */
export function isInterState(supplierState: string, placeOfSupply: string) {
  if (!supplierState || !placeOfSupply) return false;
  return supplierState !== placeOfSupply;
}

export function calcInvoice(inv: Invoice, supplierState: string): Totals {
  // A bill of supply (unregistered or composition supplier) carries no GST.
  const gstApplies = inv.docType !== "bos";
  const lines = inv.items.map((it) => calcLine(it, gstApplies));
  const interState = isInterState(supplierState, inv.placeOfSupply);

  const byRate = new Map<number, number>();
  let taxable = 0;
  let passThrough = 0;
  for (const l of lines) {
    if (l.item.passThrough) {
      passThrough += l.taxable;
      continue;
    }
    taxable += l.taxable;
    if (l.gstRate > 0) byRate.set(l.gstRate, (byRate.get(l.gstRate) ?? 0) + l.taxable);
  }

  const taxRows: TaxRow[] = [...byRate.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([rate, base]) => {
      const tax = r2((base * rate) / 100);
      if (interState) return { rate, taxable: r2(base), cgst: 0, sgst: 0, igst: tax };
      const half = r2(tax / 2);
      return { rate, taxable: r2(base), cgst: half, sgst: r2(tax - half), igst: 0 };
    });

  const cgst = r2(taxRows.reduce((s, t) => s + t.cgst, 0));
  const sgst = r2(taxRows.reduce((s, t) => s + t.sgst, 0));
  const igst = r2(taxRows.reduce((s, t) => s + t.igst, 0));
  const gst = r2(cgst + sgst + igst);
  const subtotal = r2(taxable + passThrough + gst);

  // TCS is collected on the overseas tour package amount, GST included.
  const tcsBase = inv.tcsEnabled
    ? r2(
        lines
          .filter((l) => l.item.kind === "tour_international")
          .reduce((s, l) => s + l.total, 0),
      )
    : 0;
  const tcs = r2((tcsBase * (inv.tcsRate || 0)) / 100);

  const beforeRound = r2(subtotal + tcs);
  const grandTotal = inv.roundOff ? Math.round(beforeRound) : beforeRound;
  const roundOff = r2(grandTotal - beforeRound);
  const advance = r2(inv.advance || 0);

  return {
    lines,
    interState,
    taxable: r2(taxable),
    passThrough: r2(passThrough),
    cgst,
    sgst,
    igst,
    gst,
    taxRows,
    subtotal,
    tcsBase,
    tcs,
    roundOff,
    grandTotal,
    advance,
    balance: r2(grandTotal - advance),
  };
}

export const inr = (n: number) =>
  "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Nights between two yyyy-mm-dd dates (0 when invalid). */
export function nightsBetween(a: string, b: string): number {
  if (!a || !b) return 0;
  const d = (Date.parse(b) - Date.parse(a)) / 86400000;
  return Number.isFinite(d) && d > 0 ? Math.round(d) : 0;
}
