import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, duration, fileName, fmtDate, money, priceTotals, route, travellers } from "./calc.ts";
import { emptyAgency, sampleItinerary } from "./defaults.ts";
import { whatsappText } from "./text.ts";

test("dates move across month and year ends", () => {
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(fmtDate("2026-12-17", true), "Thu, 17 Dec 2026");
  assert.equal(addDays("", 2), "");
});

test("duration and travellers read naturally", () => {
  assert.equal(duration(6), "5 nights / 6 days");
  assert.equal(duration(2), "1 night / 2 days");
  assert.equal(duration(1), "1 day");
  assert.equal(travellers({ adults: 2, children: 1, infants: 0 }), "2 adults, 1 child");
});

test("sample price adds up with discount and 5% tax", () => {
  const it = sampleItinerary(emptyAgency());
  const t = priceTotals(it);
  assert.equal(t.subtotal, 2 * 18500 + 9500); // 46,500
  assert.equal(t.discount, 1000);
  assert.equal(t.tax, 2275); // 5% of 45,500
  assert.equal(t.total, 47775);
  assert.equal(t.heads, 3);
  assert.equal(t.perPerson, 15925);
  assert.equal(money(t.total), "₹47,775");
});

test("discount never exceeds the subtotal", () => {
  const t = priceTotals({ prices: [{ id: "x", label: "", unit: "lump_sum", qty: 1, rate: 100 }], discount: 500, taxRate: 5, adults: 1, children: 0 });
  assert.equal(t.total, 0);
});

test("route drops repeated overnight towns", () => {
  const it = sampleItinerary(emptyAgency());
  assert.deepEqual(route(it), ["Cochin", "Munnar", "Thekkady", "Alleppey"]);
});

test("WhatsApp text carries the plan and the total", () => {
  const a = { ...emptyAgency(), name: "Sun Holidays", phone: "+91 90000 00000" };
  const s = whatsappText(sampleItinerary(a), a);
  assert.match(s, /^\*Kerala backwaters and hills\*/);
  assert.match(s, /\*Day 2 \(.+\): Cochin to Munnar\*/);
  assert.match(s, /\*Total: ₹47,775\*/);
  assert.match(s, /Sun Holidays\n\+91 90000 00000$/);
});

test("file names are safe", () => {
  assert.equal(fileName({ title: "x", destination: "Kerala / Goa", guestName: "Mr. Arun" }, "pdf"), "Kerala-Goa-Mr-Arun.pdf");
});
