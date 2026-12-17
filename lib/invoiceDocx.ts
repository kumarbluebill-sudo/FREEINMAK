"use client";
import { calcInvoice, inr, nightsBetween } from "./calc.ts";
import { DOC_TITLES, fmtDate } from "./invoiceText.ts";
import { stateName } from "./states.ts";
import { THEMES } from "./themes.ts";
import { rupeesInWords } from "./words.ts";
import type { Business, Invoice } from "./types.ts";

async function logoImage(src: string) {
  const m = /^data:image\/(png|jpeg|jpg|gif|bmp|webp|svg\+xml)/.exec(src || "");
  if (!m) return null;
  const img = new Image();
  img.src = src;
  try { await img.decode(); } catch { return null; }
  let url = src;
  let type: "png" | "jpg" | "gif" | "bmp" = m[1] === "png" ? "png" : m[1] === "gif" ? "gif" : m[1] === "bmp" ? "bmp" : "jpg";
  if (m[1] === "webp" || m[1] === "svg+xml") {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth || 300;
    c.height = img.naturalHeight || 120;
    c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
    url = c.toDataURL("image/png");
    type = "png";
  }
  const bin = atob(url.split(",")[1] ?? "");
  const data = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
  const w = img.naturalWidth || 300, h = img.naturalHeight || 120;
  const k = Math.min(140 / w, 60 / h);
  return { data, type, width: Math.round(w * k), height: Math.round(h * k) };
}

/** The invoice as an editable Word file. */
export async function makeDocx(inv: Invoice, biz: Business): Promise<Blob> {
  const d = await import("docx");
  const { AlignmentType, BorderStyle, Document, ImageRun, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } = d;
  const t = calcInvoice(inv, biz.state);
  const th = THEMES[biz.theme] ?? THEMES.navy;
  const PRIMARY = th.primary.slice(1);
  const MUTED = "6B6253";
  const showGst = inv.docType !== "bos";

  const run = (text: string, o: { bold?: boolean; size?: number; color?: string; font?: string } = {}) =>
    new TextRun({ text, bold: o.bold, size: o.size ?? 19, color: o.color, font: o.font ?? "Calibri" });
  const para = (text: string, o: { bold?: boolean; size?: number; color?: string; right?: boolean; after?: number; font?: string } = {}) =>
    new Paragraph({ alignment: o.right ? AlignmentType.RIGHT : AlignmentType.LEFT, spacing: { after: o.after ?? 30 }, children: [run(text, o)] });
  const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const noBorders = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none };
  const line = { style: BorderStyle.SINGLE, size: 4, color: "E6DCC9" };
  const cell = (children: InstanceType<typeof Paragraph>[], o: { width?: number; fill?: string; borders?: object } = {}) =>
    new TableCell({
      width: o.width ? { size: o.width, type: WidthType.PERCENTAGE } : undefined,
      shading: o.fill ? { fill: o.fill, color: "auto", type: d.ShadingType.CLEAR } : undefined,
      borders: (o.borders as never) ?? { top: none, left: none, right: none, bottom: line },
      margins: { top: 60, bottom: 60, left: 70, right: 70 },
      children,
    });

  const logo = biz.logo ? await logoImage(biz.logo) : null;
  const left: InstanceType<typeof Paragraph>[] = [];
  if (logo) left.push(new Paragraph({ spacing: { after: 80 }, children: [new ImageRun({ type: logo.type, data: logo.data, transformation: { width: logo.width, height: logo.height } })] }));
  left.push(para(biz.name || "Your business name", { bold: true, size: 28, color: PRIMARY, font: "Georgia" }));
  if (biz.tagline) left.push(para(biz.tagline, { color: MUTED }));
  for (const l of biz.address.split("\n").filter(Boolean)) left.push(para(l));
  if (biz.state) left.push(para(`State: ${stateName(biz.state)} (${biz.state})`));
  const contact = [biz.phone, biz.email, biz.website].filter(Boolean).join("   ");
  if (contact) left.push(para(contact));
  const ids = [biz.gstin && `GSTIN: ${biz.gstin}`, biz.pan && `PAN: ${biz.pan}`].filter(Boolean).join("   ");
  if (ids) left.push(para(ids, { bold: true }));
  if (biz.licence) left.push(para(biz.licence));

  const right = [
    para(DOC_TITLES[inv.docType], { bold: true, size: 32, color: PRIMARY, right: true, font: "Georgia", after: 80 }),
    para(`Invoice no. ${inv.number}`, { right: true, bold: true }),
    para(`Date ${fmtDate(inv.date)}`, { right: true }),
    ...(inv.dueDate ? [para(`Due date ${fmtDate(inv.dueDate)}`, { right: true })] : []),
    ...(inv.placeOfSupply ? [para(`Place of supply ${stateName(inv.placeOfSupply)} (${inv.placeOfSupply})`, { right: true })] : []),
  ];

  const head = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: noBorders,
    rows: [new TableRow({ children: [cell(left, { width: 58, borders: { top: none, left: none, right: none, bottom: { style: BorderStyle.SINGLE, size: 14, color: PRIMARY } } }), cell(right, { width: 42, borders: { top: none, left: none, right: none, bottom: { style: BorderStyle.SINGLE, size: 14, color: PRIMARY } } })] })],
  });

  const c = inv.customer;
  const bill = [para("Bill to", { bold: true, color: th.accent.slice(1), size: 17 }), para(c.name || "Customer name", { bold: true, size: 22 })];
  if (c.company) bill.push(para(c.company));
  for (const l of c.address.split("\n").filter(Boolean)) bill.push(para(l));
  if (c.state) bill.push(para(`State: ${stateName(c.state)} (${c.state})`));
  const cc = [c.phone, c.email].filter(Boolean).join("   ");
  if (cc) bill.push(para(cc));
  if (c.gstin) bill.push(para(`GSTIN: ${c.gstin}`, { bold: true }));
  if (c.pan) bill.push(para(`PAN: ${c.pan}`));

  const tr = inv.trip;
  const pax = [tr.adults && `${tr.adults} Adult${tr.adults > 1 ? "s" : ""}`, tr.children && `${tr.children} Child${tr.children > 1 ? "ren" : ""}`, tr.infants && `${tr.infants} Infant${tr.infants > 1 ? "s" : ""}`].filter(Boolean).join(", ");
  const nights = nightsBetween(tr.checkIn, tr.checkOut);
  const tripRows: [string, string][] = (inv.bizType === "hotel"
    ? [["Booking ref", tr.bookingRef], ["Check-in", fmtDate(tr.checkIn)], ["Check-out", fmtDate(tr.checkOut)], ["Nights", nights ? String(nights) : ""], ["Rooms", tr.rooms ? String(tr.rooms) : ""], ["Room type", tr.roomType], ["Room no.", tr.roomNos], ["Meal plan", tr.plan], ["Guests", pax]]
    : [["Booking ref / PNR", tr.bookingRef], ["Destination", tr.destination], ["Travel from", fmtDate(tr.startDate)], ["Travel to", fmtDate(tr.endDate)], ["Travellers", pax]]) as [string, string][];
  const tripInfo = [para(inv.bizType === "hotel" ? "Stay details" : "Trip details", { bold: true, color: th.accent.slice(1), size: 17 }), ...tripRows.filter(([, v]) => v).map(([k, v]) => para(`${k}: ${v}`))];
  const passengers = tr.passengers.split("\n").map((s) => s.trim()).filter(Boolean);
  if (passengers.length) tripInfo.push(para(`${inv.bizType === "hotel" ? "Guest names" : "Passengers"}: ${passengers.join(", ")}`));
  const parties = new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: noBorders, rows: [new TableRow({ children: [cell(bill, { width: 50, borders: noBorders }), cell(tripInfo.length > 1 ? tripInfo : [para("")], { width: 50, borders: noBorders })] })] });

  const headCells = ["#", "Description", "SAC", "Qty", "Rate", showGst ? "Taxable" : "Amount", ...(showGst ? ["GST", "Total"] : [])];
  const numCol = (i: number) => i >= 3;
  const widths = showGst ? [5, 33, 10, 9, 12, 12, 7, 12] : [5, 45, 12, 10, 14, 14];
  const hdr = new TableRow({ tableHeader: true, children: headCells.map((h, i) => cell([para(h, { bold: true, color: PRIMARY, right: numCol(i), size: 17 })], { fill: th.tint.slice(1), width: widths[i] })) });
  const body = t.lines.map((l, i) => {
    const vals = [String(i + 1), `${l.item.description}${l.item.passThrough ? " *" : ""}`, l.item.sac, `${l.item.qty} ${l.item.unit}`, inr(l.item.rate), inr(l.taxable), ...(showGst ? [l.item.passThrough ? "-" : `${l.gstRate}%`, inr(l.total)] : [])];
    return new TableRow({ children: vals.map((v, j) => cell([para(v, { right: numCol(j) })], { width: widths[j] })) });
  });
  const items = new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, columnWidths: widths.map((w) => Math.round(w * 100)), rows: [hdr, ...body] });

  const sumRows: [string, string, boolean?][] = [[showGst ? "Taxable value" : "Service value", inr(t.taxable)]];
  if (t.passThrough) sumRows.push(["Collected on your behalf *", inr(t.passThrough)]);
  if (t.cgst) sumRows.push(["CGST", inr(t.cgst)]);
  if (t.sgst) sumRows.push(["SGST / UTGST", inr(t.sgst)]);
  if (t.igst) sumRows.push(["IGST", inr(t.igst)]);
  if (t.tcs) sumRows.push([`TCS @ ${inv.tcsRate}% on overseas package`, inr(t.tcs)]);
  if (t.roundOff) sumRows.push(["Round off", inr(t.roundOff)]);
  sumRows.push(["Grand total", inr(t.grandTotal), true]);
  if (t.advance) sumRows.push(["Advance received", inr(t.advance)], ["Balance due", inr(t.balance)]);
  const totals = new Table({
    width: { size: 50, type: WidthType.PERCENTAGE },
    alignment: AlignmentType.RIGHT,
    rows: sumRows.map(([k, v, grand]) => new TableRow({ children: [
      cell([para(k, { bold: grand, color: grand ? th.onPrimary.slice(1) : undefined, size: grand ? 22 : 19 })], { fill: grand ? PRIMARY : undefined }),
      cell([para(v, { bold: grand, right: true, color: grand ? th.onPrimary.slice(1) : undefined, size: grand ? 22 : 19 })], { fill: grand ? PRIMARY : undefined }),
    ] })),
  });

  const kids: (InstanceType<typeof Paragraph> | InstanceType<typeof Table>)[] = [head, new Paragraph({ spacing: { after: 120 } }), parties, new Paragraph({ spacing: { after: 120 } }), items, new Paragraph({ spacing: { after: 160 } }), totals];
  kids.push(para(`Amount in words: ${rupeesInWords(t.grandTotal)}`, { bold: true, after: 120 }));
  if (t.passThrough) kids.push(para("* Amounts marked * are collected on your behalf and paid to the airline, railway, hotel or other supplier as a pure agent. They are not part of our taxable value.", { size: 16, color: MUTED }));
  if (t.tcs) kids.push(para(`TCS collected under section 394 of the Income-tax Act, 2025 on the sale of an overseas tour programme package${c.pan ? ` (customer PAN ${c.pan})` : ""}.`, { size: 16, color: MUTED }));
  if (inv.docType === "bos") kids.push(para("Supplier is not charging GST on this bill of supply.", { size: 16, color: MUTED }));
  if (inv.docType === "proforma") kids.push(para("This is a proforma invoice for confirmation and advance payment. A tax invoice will be issued on supply.", { size: 16, color: MUTED }));
  if (inv.notes) for (const l of inv.notes.split("\n")) kids.push(para(l));
  const bank = [biz.accountName && `A/c name: ${biz.accountName}`, biz.bankName && `Bank: ${biz.bankName}`, biz.accountNo && `A/c no: ${biz.accountNo}`, biz.ifsc && `IFSC: ${biz.ifsc}`, biz.upi && `UPI: ${biz.upi}`].filter(Boolean) as string[];
  if (bank.length) {
    kids.push(para("Bank details", { bold: true, color: th.accent.slice(1), size: 17, after: 40 }));
    bank.forEach((b) => kids.push(para(b)));
  }
  kids.push(new Paragraph({ spacing: { before: 400 } }), para(`For ${biz.name || "your business"}`, { right: true }), new Paragraph({ spacing: { before: 500 } }), para(biz.signatory || "Authorised signatory", { right: true }));
  if (biz.terms) {
    kids.push(para("Terms", { bold: true, color: th.accent.slice(1), size: 17, after: 40 }));
    biz.terms.split("\n").filter(Boolean).forEach((l) => kids.push(para(l, { size: 17 })));
  }

  const doc = new Document({
    creator: biz.name || "Invoice maker",
    title: `${DOC_TITLES[inv.docType]} ${inv.number}`,
    styles: { default: { document: { run: { font: "Calibri", size: 19 } } } },
    sections: [{ properties: { page: { margin: { top: 800, bottom: 800, left: 850, right: 850 } } }, children: kids }],
  });
  return Packer.toBlob(doc);
}
