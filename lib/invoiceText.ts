import { calcInvoice, inr, nightsBetween } from "./calc.ts";
import { isStay } from "./presets.ts";
import { stateName } from "./states.ts";
import { rupeesInWords } from "./words.ts";
import type { Business, Invoice } from "./types.ts";

export const DOC_TITLES = { tax: "Tax Invoice", proforma: "Proforma Invoice", bos: "Bill of Supply" } as const;

export const fmtDate = (d: string) => {
  const [y, m, day] = (d || "").split("-");
  return y && m && day ? `${day}-${m}-${y}` : d;
};

export function paxText(tr: Invoice["trip"]): string {
  return [
    tr.adults ? `${tr.adults} Adult${tr.adults > 1 ? "s" : ""}` : "",
    tr.children ? `${tr.children} Child${tr.children > 1 ? "ren" : ""}` : "",
    tr.infants ? `${tr.infants} Infant${tr.infants > 1 ? "s" : ""}` : "",
  ].filter(Boolean).join(", ");
}

export interface TripBlock {
  title: string;
  /** Small label above the document title, so each business type reads as its own kind of bill. */
  eyebrow: string;
  /** The 3 to 6 facts shown as tiles at the top of modern designs. */
  tiles: [string, string][];
  /** Every filled detail, for the details box and the Word file. */
  rows: [string, string][];
  /** Details not already shown as tiles. */
  extra: [string, string][];
  /** Short list of the details that matter for this business, for the details box. */
  det: [string, string][];
  /** Cab trips: pickup and drop for the route line. */
  route?: { from: string; to: string };
  namesLabel: string;
  names: string[];
}

const filled = (rows: [string, string][]) => rows.filter(([, v]) => v);

/** What the trip / stay / booking box shows for each business type, shared by the preview and the Word file. */
export function tripBlock(inv: Invoice): TripBlock {
  const tr = inv.trip;
  const pax = paxText(tr);
  const names = tr.passengers.split("\n").map((s) => s.trim()).filter(Boolean);
  if (isStay(inv.bizType)) {
    const nights = nightsBetween(tr.checkIn, tr.checkOut);
    const rows = filled([
      ["Booking ref", tr.bookingRef],
      ["Check-in", fmtDate(tr.checkIn)],
      ["Check-out", fmtDate(tr.checkOut)],
      ["Nights", nights ? String(nights) : ""],
      ["Rooms", tr.rooms ? String(tr.rooms) : ""],
      ["Room type", tr.roomType],
      ["Room no.", tr.roomNos],
      ["Meal plan", tr.plan],
      ["Guests", pax],
    ]);
    const tiles = filled([
      ["Check-in", fmtDate(tr.checkIn)],
      ["Check-out", fmtDate(tr.checkOut)],
      ["Nights", nights ? String(nights) : ""],
      ["Room", tr.roomType ? (tr.rooms > 1 ? `${tr.rooms} × ${tr.roomType}` : tr.roomType) : tr.rooms ? `${tr.rooms} room${tr.rooms > 1 ? "s" : ""}` : ""],
      ["Guests", pax],
      ["Meal plan", tr.plan.split(" (")[0]],
    ]);
    const extra = filled([["Booking ref", tr.bookingRef], ["Room no.", tr.roomNos]]);
    const roomTxt = [tr.roomType ? (tr.rooms > 1 ? `${tr.rooms} × ${tr.roomType}` : tr.roomType) : tr.rooms ? `${tr.rooms} room${tr.rooms > 1 ? "s" : ""}` : "", tr.roomNos ? `(${tr.roomNos})` : ""].filter(Boolean).join(" ");
    const det = filled([
      ["Check-in", fmtDate(tr.checkIn)],
      ["Check-out", fmtDate(tr.checkOut)],
      ["Nights", nights ? String(nights) : ""],
      ["Rooms", roomTxt],
      ["Meal plan", tr.plan],
      ["Guests", pax],
      ["Booking ref", tr.bookingRef],
    ]);
    return { title: "Stay details", eyebrow: "Guest bill", tiles, rows, extra, det, namesLabel: "Guest names", names };
  }
  if (inv.bizType === "cab") {
    const km = (tr.endKm ?? 0) > (tr.startKm ?? 0) ? (tr.endKm ?? 0) - (tr.startKm ?? 0) : 0;
    const rows = filled([
      ["Booking ref", tr.bookingRef],
      ["Trip type", tr.tripType ?? ""],
      ["Pickup", tr.pickup ?? ""],
      ["Drop", tr.drop ?? ""],
      ["Start date", fmtDate(tr.startDate)],
      ["End date", fmtDate(tr.endDate)],
      ["Vehicle", [tr.vehicleType, tr.vehicleNo].filter(Boolean).join(" · ")],
      ["Driver", tr.driver ?? ""],
      ["Opening km", tr.startKm ? String(tr.startKm) : ""],
      ["Closing km", tr.endKm ? String(tr.endKm) : ""],
      ["Total km", km ? `${km} km` : ""],
      ["Passengers", pax],
    ]);
    const tiles = filled([
      ["Date", [fmtDate(tr.startDate), tr.endDate && tr.endDate !== tr.startDate ? fmtDate(tr.endDate) : ""].filter(Boolean).join(" – ")],
      ["Vehicle", tr.vehicleNo ?? ""],
      ["Type", tr.vehicleType ?? ""],
      ["Driver", tr.driver ?? ""],
      ["Distance", km ? `${km} km` : ""],
      ["Trip", tr.tripType ?? ""],
    ]);
    const route = tr.pickup || tr.drop ? { from: tr.pickup || "—", to: tr.drop || "—" } : undefined;
    const extra = filled([["Booking ref", tr.bookingRef], ["Opening km", tr.startKm ? String(tr.startKm) : ""], ["Closing km", tr.endKm ? String(tr.endKm) : ""], ["Passengers", pax]]);
    const kmTxt = tr.startKm || tr.endKm ? `${(tr.startKm ?? 0).toLocaleString("en-IN")} → ${(tr.endKm ?? 0).toLocaleString("en-IN")}${km ? ` = ${km} km` : ""}` : "";
    const det = filled([
      ["Route", tr.pickup || tr.drop ? `${tr.pickup || "—"} → ${tr.drop || "—"}` : ""],
      ["Trip", [tr.tripType ?? "", [fmtDate(tr.startDate), tr.endDate && tr.endDate !== tr.startDate ? fmtDate(tr.endDate) : ""].filter(Boolean).join(" to ")].filter(Boolean).join(" · ")],
      ["Vehicle", [tr.vehicleType, tr.vehicleNo].filter(Boolean).join(" · ")],
      ["Driver", tr.driver ?? ""],
      ["Kilometres", kmTxt],
      ["Passengers", pax],
      ["Booking ref", tr.bookingRef],
    ]);
    return { title: "Trip sheet", eyebrow: "Trip invoice", tiles, rows, extra, det, route, namesLabel: "Passengers", names };
  }
  if (inv.bizType === "other") {
    const rows = filled([
      ["Reference / PO", tr.bookingRef],
      ["Place", tr.destination],
      ["From", fmtDate(tr.startDate)],
      ["To", fmtDate(tr.endDate)],
    ]);
    return { title: "Order details", eyebrow: "", tiles: rows, rows, extra: [], det: rows, namesLabel: "Contact names", names };
  }
  const rows = filled([
    ["Booking ref / PNR", tr.bookingRef],
    ["Destination", tr.destination],
    ["Travel from", fmtDate(tr.startDate)],
    ["Travel to", fmtDate(tr.endDate)],
    ["Travellers", pax],
  ]);
  const nights = nightsBetween(tr.startDate, tr.endDate);
  const tiles = filled([
    ["Destination", tr.destination],
    ["Travel dates", [fmtDate(tr.startDate), fmtDate(tr.endDate)].filter(Boolean).join(" – ")],
    ["Duration", nights ? `${nights}N / ${nights + 1}D` : ""],
    ["Travellers", pax],
    ["PNR / Ref", tr.bookingRef],
  ]);
  const det = filled([
    ["Destination", tr.destination],
    ["Travel dates", [fmtDate(tr.startDate), fmtDate(tr.endDate)].filter(Boolean).join(" to ")],
    ["Duration", nights ? `${nights}N / ${nights + 1}D` : ""],
    ["Travellers", pax],
    ["Booking ref / PNR", tr.bookingRef],
  ]);
  return { title: "Trip details", eyebrow: inv.bizType === "tour" ? "Tour package invoice" : "Travel invoice", tiles, rows, extra: [], det, namesLabel: "Passengers", names };
}

/** A short message with WhatsApp formatting (*bold*), to send with or instead of the PDF. */
export function whatsappText(inv: Invoice, biz: Business): string {
  const t = calcInvoice(inv, biz.state);
  const due = t.balance > 0 && t.advance > 0 ? t.balance : t.grandTotal;
  const out: string[] = [];
  out.push(`*${DOC_TITLES[inv.docType]} ${inv.number}*`);
  out.push([`Date: ${fmtDate(inv.date)}`, inv.dueDate && `Due by: ${fmtDate(inv.dueDate)}`].filter(Boolean).join("\n"));
  if (inv.customer.name) out.push(`For ${inv.customer.name}${inv.trip.destination ? `, ${inv.trip.destination}` : ""}`);
  out.push(t.lines.map((l) => `- ${l.item.description || "Item"}: ${inr(l.total)}`).join("\n"));
  const sums = [`*Total: ${inr(t.grandTotal)}*`];
  if (t.advance > 0) sums.push(`Advance received: ${inr(t.advance)}`, `*Balance due: ${inr(t.balance)}*`);
  out.push(sums.join("\n"));
  const pay = [biz.upi && `UPI: ${biz.upi}`, biz.accountNo && `A/c ${biz.accountNo}${biz.ifsc ? `, IFSC ${biz.ifsc}` : ""}${biz.bankName ? `, ${biz.bankName}` : ""}`].filter(Boolean);
  if (pay.length && due > 0) out.push(`Pay ${inr(due)} to\n${pay.join("\n")}`);
  out.push([biz.name, biz.phone].filter(Boolean).join("\n"));
  return out.filter(Boolean).join("\n\n");
}

/** A leading quote stops Excel from running typed text (like =HYPERLINK...) as a formula. Numbers and phones stay as they are. */
export const csvSafe = (s: string) => (/^[=+\-@\t\r]/.test(s) && !/^[+-]?[\d\s().-]+$/.test(s) ? `'${s}` : s);

const csvCell = (v: string | number) => {
  const s = csvSafe(String(v ?? ""));
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Line items and totals as CSV, which opens in Excel and Google Sheets. */
export function invoiceCsv(inv: Invoice, biz: Business): string {
  const t = calcInvoice(inv, biz.state);
  const rows: (string | number)[][] = [
    ["Invoice no.", inv.number],
    ["Type", DOC_TITLES[inv.docType]],
    ["Date", fmtDate(inv.date)],
    ["Customer", inv.customer.name],
    ["Customer GSTIN", inv.customer.gstin],
    ["Place of supply", inv.placeOfSupply ? `${stateName(inv.placeOfSupply)} (${inv.placeOfSupply})` : ""],
    [],
    ["#", "Description", "SAC", "Qty", "Unit", "Rate", "Discount", "Taxable", "GST %", "GST", "Total", "Collected for customer"],
    ...t.lines.map((l, i) => [i + 1, l.item.description, l.item.sac, l.item.qty, l.item.unit, l.item.rate, l.item.discount || 0, l.taxable, l.gstRate, l.gst, l.total, l.item.passThrough ? "Yes" : ""]),
    [],
    ["Taxable value", t.taxable],
    ["Collected for customer", t.passThrough],
    ["CGST", t.cgst],
    ["SGST / UTGST", t.sgst],
    ["IGST", t.igst],
    ["TCS", t.tcs],
    ["Round off", t.roundOff],
    ["Grand total", t.grandTotal],
    ["Advance received", t.advance],
    ["Balance due", t.balance],
    ["Amount in words", rupeesInWords(t.grandTotal)],
  ];
  // The byte-order mark makes Excel read the rupee sign and Indian names correctly.
  return "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
}
