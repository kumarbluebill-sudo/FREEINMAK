import { MEAL_PLAN_LABEL, MODE_LABEL, UNIT_LABEL, dayDate, duration, fmtDate, lineTotal, lines, meals, money, priceTotals, route, travellers, tripDates } from "./calc.ts";
import type { Agency, Itinerary } from "./types.ts";

/** Plain text with WhatsApp formatting (*bold*, _italic_), ready to paste in a chat. */
export function whatsappText(it: Itinerary, a: Agency): string {
  const out: string[] = [];
  const { start, end } = tripDates(it);
  out.push(`*${it.title || it.destination || "Your itinerary"}*`);
  const facts = [
    it.guestName && `For ${it.guestName}`,
    start && `${fmtDate(start)}${end && end !== start ? ` to ${fmtDate(end)}` : ""}`,
    duration(it.days.length),
    travellers(it),
  ].filter(Boolean);
  if (facts.length) out.push(facts.join("\n"));
  const r = route(it);
  if (r.length > 1) out.push(`Route: ${r.join(" > ")}`);
  if (it.intro.trim()) out.push(it.intro.trim());

  if (it.days.length) {
    out.push("*Day-wise plan*");
    it.days.forEach((d, i) => {
      const date = dayDate(it, i);
      const head = `*Day ${i + 1}${date ? ` (${fmtDate(date)})` : ""}: ${d.title || d.overnight || ""}*`.replace(/: \*$/, "*");
      const body = [d.details.trim(), `_Meals: ${meals(d)}${d.overnight ? ` | Stay: ${d.overnight}` : ""}_`].filter(Boolean);
      out.push([head, ...body].join("\n"));
    });
  }

  const hotels = it.hotels.filter((h) => h.name || h.city);
  if (hotels.length) {
    out.push(
      "*Hotels*\n" +
        hotels
          .map((h) => `- ${[h.city, h.name].filter(Boolean).join(": ")}${h.category ? ` (${h.category})` : ""}, ${h.nights} night${h.nights === 1 ? "" : "s"}${h.roomType ? `, ${h.roomType}` : ""}${h.mealPlan ? `, ${MEAL_PLAN_LABEL[h.mealPlan]}` : ""}`)
          .join("\n"),
    );
  }

  const tr = it.transfers.filter((t) => t.from || t.to || t.details);
  if (tr.length) {
    out.push(
      "*Travel*\n" +
        tr.map((t) => `- ${MODE_LABEL[t.mode]}: ${[t.from, t.to].filter(Boolean).join(" to ")}${t.date ? `, ${fmtDate(t.date)}` : ""}${t.details ? `. ${t.details}` : ""}`).join("\n"),
    );
  }

  if (it.showPrices && it.prices.some((p) => p.rate)) {
    const t = priceTotals(it);
    const rows = it.prices.filter((p) => p.rate).map((p) => `- ${p.label || "Item"}: ${p.qty} x ${money(p.rate, it.currency)} ${UNIT_LABEL[p.unit]} = ${money(lineTotal(p), it.currency)}`);
    if (t.discount) rows.push(`- Discount: -${money(t.discount, it.currency)}`);
    if (t.tax) rows.push(`- ${it.taxLabel || "Tax"} ${it.taxRate}%: ${money(t.tax, it.currency)}`);
    rows.push(`*Total: ${money(t.total, it.currency)}*`);
    if (it.showPerPerson && t.heads > 1) rows.push(`(${money(t.perPerson, it.currency)} per person)`);
    if (it.validUntil) rows.push(`Price valid until ${fmtDate(it.validUntil)}`);
    out.push("*Price*\n" + rows.join("\n"));
  }

  const inc = lines(it.inclusions);
  if (inc.length) out.push("*Included*\n" + inc.map((x) => `✓ ${x}`).join("\n"));
  const exc = lines(it.exclusions);
  if (exc.length) out.push("*Not included*\n" + exc.map((x) => `✗ ${x}`).join("\n"));
  if (it.paymentTerms.trim()) out.push(`*Payment*\n${it.paymentTerms.trim()}`);
  if (it.cancellation.trim()) out.push(`*Cancellation*\n${lines(it.cancellation).map((x) => `- ${x}`).join("\n")}`);
  if (it.notes.trim()) out.push(`*Notes*\n${it.notes.trim()}`);

  const sign = [a.name, a.phone, a.email, a.website].filter(Boolean);
  if (sign.length) out.push(sign.join("\n"));
  return out.join("\n\n");
}
