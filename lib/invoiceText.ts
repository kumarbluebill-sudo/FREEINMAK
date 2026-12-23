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

/** Heading and filled rows of the trip / stay / booking box, shared by the preview and the Word file. */
export function tripBlock(inv: Invoice): { title: string; rows: [string, string][]; namesLabel: string; names: string[] } {
  const tr = inv.trip;
  const pax = paxText(tr);
  const names = tr.passengers.split("\n").map((s) => s.trim()).filter(Boolean);
  if (isStay(inv.bizType)) {
    const nights = nightsBetween(tr.checkIn, tr.checkOut);
    const rows: [string, string][] = [
      ["Booking ref", tr.bookingRef],
      ["Check-in", fmtDate(tr.checkIn)],
      ["Check-out", fmtDate(tr.checkOut)],
      ["Nights", nights ? String(nights) : ""],
      ["Rooms", tr.rooms ? String(tr.rooms) : ""],
      ["Room type", tr.roomType],
      ["Room no.", tr.roomNos],
      ["Meal plan", tr.plan],
      ["Guests", pax],
    ];
    return { title: "Stay details", rows: rows.filter(([, v]) => v), namesLabel: "Guest names", names };
  }
  if (inv.bizType === "other") {
    const rows: [string, string][] = [
      ["Reference / PO", tr.bookingRef],
      ["Place", tr.destination],
      ["From", fmtDate(tr.startDate)],
      ["To", fmtDate(tr.endDate)],
    ];
    return { title: "Order details", rows: rows.filter(([, v]) => v), namesLabel: "Contact names", names };
  }
  const rows: [string, string][] = [
    ["Booking ref / PNR", tr.bookingRef],
    ["Destination", tr.destination],
    ["Travel from", fmtDate(tr.startDate)],
    ["Travel to", fmtDate(tr.endDate)],
    ["Travellers", pax],
  ];
  return { title: "Trip details", rows: rows.filter(([, v]) => v), namesLabel: "Passengers", names };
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

const csvCell = (v: string | number) => {
  const s = String(v ?? "");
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
