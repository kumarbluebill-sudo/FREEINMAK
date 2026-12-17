"use client";
import {
  MEAL_PLAN_LABEL, MODE_LABEL, UNIT_LABEL, dayDate, duration, fmtDate, lineTotal, lines, meals, money,
  priceTotals, route, travellers, tripDates,
} from "./calc.ts";
import { THEMES } from "./themes.ts";
import type { Agency, Itinerary } from "./types.ts";

type ImgInfo = { data: Uint8Array; type: "jpg" | "png" | "gif" | "bmp"; w: number; h: number };

async function readImage(src: string): Promise<ImgInfo | null> {
  if (!src.startsWith("data:image/")) return null;
  const m = /^data:image\/(png|jpeg|jpg|gif|bmp|webp|svg\+xml)/.exec(src);
  if (!m) return null;
  const img = new Image();
  img.src = src;
  try {
    await img.decode();
  } catch {
    return null;
  }
  let url = src;
  let type: ImgInfo["type"] = m[1] === "png" ? "png" : m[1] === "gif" ? "gif" : m[1] === "bmp" ? "bmp" : "jpg";
  // Word cannot show WebP or SVG, so redraw those as PNG.
  if (m[1] === "webp" || m[1] === "svg+xml") {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth || 400;
    c.height = img.naturalHeight || 200;
    c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
    url = c.toDataURL("image/png");
    type = "png";
  }
  const bin = atob(url.split(",")[1] ?? "");
  const data = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
  return { data, type, w: img.naturalWidth || 400, h: img.naturalHeight || 200 };
}

const fit = (i: ImgInfo, maxW: number, maxH: number) => {
  const k = Math.min(maxW / i.w, maxH / i.h, 1e9);
  return { width: Math.round(i.w * k), height: Math.round(i.h * k) };
};

export async function makeDocx(it: Itinerary, a: Agency): Promise<Blob> {
  const d = await import("docx");
  const {
    AlignmentType, BorderStyle, Document, Footer, Header, HeadingLevel, ImageRun, Packer, PageNumber,
    Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, WidthType,
  } = d;
  const th = THEMES[it.theme] ?? THEMES.gold;
  const PRIMARY = th.primary.slice(1);
  const ACCENT = th.accent.slice(1);
  const MUTED = "6B6457";
  const SERIF = "Georgia";
  const SANS = "Calibri";

  const p = (text: string, o: { bold?: boolean; size?: number; color?: string; italic?: boolean; after?: number; before?: number; align?: (typeof AlignmentType)[keyof typeof AlignmentType]; font?: string } = {}) =>
    new Paragraph({
      alignment: o.align,
      spacing: { after: o.after ?? 80, before: o.before ?? 0 },
      children: [new TextRun({ text, bold: o.bold, italics: o.italic, size: o.size ?? 21, color: o.color, font: o.font ?? SANS })],
    });
  const h = (text: string) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      keepNext: true,
      spacing: { before: 320, after: 140 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: ACCENT, space: 4 } },
      children: [new TextRun({ text, font: SERIF, size: 34, bold: true, color: PRIMARY })],
    });
  const sub = (text: string) => new Paragraph({ keepNext: true, spacing: { before: 120, after: 80 }, children: [new TextRun({ text, bold: true, size: 24, color: PRIMARY, font: SERIF })] });
  const bullet = (text: string) => new Paragraph({ bullet: { level: 0 }, spacing: { after: 40 }, children: [new TextRun({ text, size: 21, font: SANS })] });

  const noBorder = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const cellBorders = { top: noBorder, left: noBorder, right: noBorder, bottom: { style: BorderStyle.SINGLE, size: 4, color: "E7E0D2" } };
  const cell = (text: string, o: { head?: boolean; right?: boolean; width?: number; bold?: boolean } = {}) =>
    new TableCell({
      width: o.width ? { size: o.width, type: WidthType.PERCENTAGE } : undefined,
      borders: o.head ? { ...cellBorders, bottom: { style: BorderStyle.SINGLE, size: 10, color: PRIMARY } } : cellBorders,
      margins: { top: 70, bottom: 70, left: 60, right: 60 },
      children: [
        new Paragraph({
          alignment: o.right ? AlignmentType.RIGHT : AlignmentType.LEFT,
          children: [new TextRun({ text, bold: o.head || o.bold, size: o.head ? 18 : 20, color: o.head ? MUTED : undefined, font: SANS })],
        }),
      ],
    });
  const table = (head: string[], rows: string[][], widths: number[], rightCols: number[] = []) =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({ tableHeader: true, children: head.map((x, i) => cell(x, { head: true, width: widths[i], right: rightCols.includes(i) })) }),
        ...rows.map((r) => new TableRow({ children: r.map((x, i) => cell(x, { width: widths[i], right: rightCols.includes(i), bold: i === 0 })) })),
      ],
    });

  const kids: (InstanceType<typeof Paragraph> | InstanceType<typeof Table>)[] = [];
  const logo = a.logo ? await readImage(a.logo) : null;
  const cover = it.coverPhoto ? await readImage(it.coverPhoto) : null;

  if (logo) kids.push(new Paragraph({ spacing: { after: 200 }, children: [new ImageRun({ type: logo.type, data: logo.data, transformation: fit(logo, 180, 70) })] }));
  else if (a.name) kids.push(p(a.name, { bold: true, size: 28, font: SERIF, color: PRIMARY, after: 200 }));
  if (cover) kids.push(new Paragraph({ spacing: { after: 240 }, children: [new ImageRun({ type: cover.type, data: cover.data, transformation: fit(cover, 600, 300) })] }));
  if (it.guestName) kids.push(p(`Prepared for ${it.guestName}`, { color: MUTED, size: 22 }));
  kids.push(new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: it.title || it.destination || "Your holiday", font: SERIF, size: 60, bold: true, color: PRIMARY })] }));
  const { start, end } = tripDates(it);
  const facts = [
    ["Travel dates", start ? `${fmtDate(start)}${end && end !== start ? ` to ${fmtDate(end)}` : ""}` : "To be fixed"],
    ["Duration", duration(it.days.length)],
    ["Travellers", travellers(it)],
    ["Rooms", it.rooms ? String(it.rooms) : ""],
    ["Route", route(it).join(" > ")],
    ["Quote", it.ref],
  ].filter(([, v]) => v);
  kids.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: facts.map(([k, v]) => new TableRow({ children: [cell(k, { width: 28 }), cell(v, { width: 72, bold: true })] })),
    }),
  );
  if (it.intro.trim()) kids.push(p(it.intro.trim(), { before: 200, size: 22 }));

  const hotels = it.hotels.filter((x) => x.name || x.city);
  if (hotels.length) {
    kids.push(h("Hotels"));
    kids.push(table(["City", "Hotel", "Room and meals", "Nights"], hotels.map((x) => [x.city, [x.name, x.category].filter(Boolean).join(", "), [x.roomType, x.mealPlan ? MEAL_PLAN_LABEL[x.mealPlan] : ""].filter(Boolean).join(", "), String(x.nights)]), [18, 34, 36, 12], [3]));
  }
  const tr = it.transfers.filter((x) => x.from || x.to || x.details);
  if (tr.length) {
    kids.push(h("Travel"));
    kids.push(table(["Mode", "From and to", "Date", "Details"], tr.map((x) => [MODE_LABEL[x.mode], [x.from, x.to].filter(Boolean).join(" to "), fmtDate(x.date), x.details]), [14, 28, 18, 40]));
  }

  if (it.days.length) {
    kids.push(h("Day-wise plan"));
    for (let i = 0; i < it.days.length; i++) {
      const day = it.days[i];
      const date = dayDate(it, i);
      kids.push(
        new Paragraph({
          spacing: { before: 200, after: 60 },
          keepNext: true,
          children: [
            new TextRun({ text: `Day ${i + 1}  `, font: SERIF, size: 28, bold: true, color: ACCENT }),
            new TextRun({ text: day.title || (day.overnight ? `In ${day.overnight}` : ""), font: SERIF, size: 28, bold: true }),
          ],
        }),
      );
      if (date) kids.push(p(fmtDate(date, true), { color: MUTED, size: 18, after: 60 }));
      const photo = day.photo ? await readImage(day.photo) : null;
      if (photo) kids.push(new Paragraph({ spacing: { after: 80 }, children: [new ImageRun({ type: photo.type, data: photo.data, transformation: fit(photo, 320, 200) })] }));
      for (const para of day.details.trim().split(/\n+/).filter(Boolean)) kids.push(p(para));
      kids.push(p(`Meals: ${meals(day)}${day.overnight ? `     Overnight: ${day.overnight}` : ""}`, { color: MUTED, size: 18, after: 120 }));
    }
  }

  const priced = it.prices.filter((x) => x.label || x.rate);
  if (it.showPrices && priced.length) {
    const t = priceTotals(it);
    kids.push(h("Package price"));
    const rows = priced.map((x) => [x.label || "Item", `${money(x.rate, it.currency)} ${UNIT_LABEL[x.unit]}`, String(x.qty), money(lineTotal(x), it.currency)]);
    rows.push(["Subtotal", "", "", money(t.subtotal, it.currency)]);
    if (t.discount) rows.push(["Discount", "", "", `-${money(t.discount, it.currency)}`]);
    if (t.tax) rows.push([`${it.taxLabel || "Tax"} (${it.taxRate}%)`, "", "", money(t.tax, it.currency)]);
    rows.push(["Total", "", "", money(t.total, it.currency)]);
    if (it.showPerPerson && t.heads > 1) rows.push([`Per person (${t.heads} travellers)`, "", "", money(t.perPerson, it.currency)]);
    kids.push(table(["Item", "Rate", "Qty", "Amount"], rows, [40, 28, 10, 22], [1, 2, 3]));
    if (it.validUntil) kids.push(p(`This price is valid until ${fmtDate(it.validUntil)}.`, { color: MUTED, size: 18, before: 80 }));
  }

  const inc = lines(it.inclusions);
  const exc = lines(it.exclusions);
  if (inc.length || exc.length) {
    kids.push(h("What the package covers"));
    if (inc.length) { kids.push(sub("Included")); inc.forEach((x) => kids.push(bullet(x))); }
    if (exc.length) { kids.push(sub("Not included")); exc.forEach((x) => kids.push(bullet(x))); }
  }
  const pols: [string, string][] = [["Payment terms", it.paymentTerms], ["Cancellation policy", it.cancellation], ["Terms and conditions", it.terms], ["Notes", it.notes]];
  const shown = pols.filter(([, v]) => v.trim());
  if (shown.length) {
    kids.push(h("Good to know"));
    for (const [title, v] of shown) {
      kids.push(sub(title));
      const ls = lines(v);
      if (ls.length > 1) ls.forEach((x) => kids.push(bullet(x)));
      else kids.push(p(v.trim()));
    }
  }
  const bank = [["Bank", a.bankName], ["Account name", a.accountName], ["Account no.", a.accountNo], ["IFSC", a.ifsc], ["UPI", a.upi]].filter(([, v]) => v);
  if (it.showPrices && bank.length) {
    kids.push(h("Pay to"));
    kids.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: bank.map(([k, v]) => new TableRow({ children: [cell(k, { width: 28 }), cell(v, { width: 72, bold: true })] })) }));
  }
  kids.push(p("Thank you for choosing us.", { italic: true, font: SERIF, size: 28, color: PRIMARY, before: 360 }));
  const contact = [a.name, a.address.replace(/\n+/g, ", "), a.phone, a.email, a.website, a.gstin && `GSTIN ${a.gstin}`].filter(Boolean) as string[];
  contact.forEach((x, i) => kids.push(p(x, { bold: i === 0, color: i === 0 ? undefined : MUTED, size: 20, after: 20 })));

  const doc = new Document({
    creator: a.name || "Itinerary maker",
    title: it.title || it.destination || "Itinerary",
    styles: { default: { document: { run: { font: SANS, size: 21 } } } },
    sections: [
      {
        properties: { page: { margin: { top: 1000, bottom: 1000, left: 1100, right: 1100 } } },
        headers: {
          default: new Header({
            children: [p([a.name, it.title || it.destination].filter(Boolean).join("   |   "), { size: 16, color: MUTED, align: AlignmentType.RIGHT })],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({ text: [a.phone, a.email].filter(Boolean).join("   ") + "   Page ", size: 16, color: MUTED }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 16, color: MUTED }),
                ],
              }),
            ],
          }),
        },
        children: kids,
      },
    ],
  });
  void ShadingType;
  return await Packer.toBlob(doc);
}
