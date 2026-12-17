import { test } from "node:test";
import assert from "node:assert/strict";
import { calcInvoice, nightsBetween } from "./calc.ts";
import { newItem } from "./presets.ts";
import { numberToIndianWords, rupeesInWords } from "./words.ts";
import type { Invoice } from "./types.ts";

function inv(over: Partial<Invoice>): Invoice {
  return {
    id: "x", docType: "tax", bizType: "tour", number: "1", date: "", dueDate: "",
    placeOfSupply: "33",
    customer: { name: "", company: "", address: "", state: "33", gstin: "", pan: "", phone: "", email: "" },
    trip: { bookingRef: "", destination: "", startDate: "", endDate: "", adults: 0, children: 0, infants: 0, passengers: "", checkIn: "", checkOut: "", roomType: "", roomNos: "", rooms: 0, plan: "" },
    items: [], tcsEnabled: false, tcsRate: 2, advance: 0, roundOff: false, notes: "", updatedAt: 0,
    ...over,
  };
}

test("hotel room GST follows the 7,500 tariff line", () => {
  const cheap = { ...newItem("hotel_room"), qty: 2, rate: 7500 };
  const dear = { ...newItem("hotel_room"), qty: 1, rate: 7501 };
  const t = calcInvoice(inv({ items: [cheap, dear] }), "33");
  assert.equal(t.lines[0].gstRate, 5);
  assert.equal(t.lines[1].gstRate, 18);
  assert.equal(t.gst, 2100.18);
});

test("same state splits CGST/SGST, other state uses IGST", () => {
  const item = { ...newItem("tour_domestic"), qty: 2, rate: 10000 };
  const same = calcInvoice(inv({ items: [item] }), "33");
  assert.equal(same.cgst, 500);
  assert.equal(same.sgst, 500);
  const other = calcInvoice(inv({ items: [item], placeOfSupply: "29" }), "33");
  assert.equal(other.igst, 1000);
  assert.equal(other.cgst, 0);
});

test("pass-through fare carries no GST; service fee does", () => {
  const fare = { ...newItem("flight"), qty: 2, rate: 6000 };
  const fee = { ...newItem("service_fee"), qty: 1, rate: 500 };
  const t = calcInvoice(inv({ items: [fare, fee] }), "33");
  assert.equal(t.passThrough, 12000);
  assert.equal(t.taxable, 500);
  assert.equal(t.gst, 90);
  assert.equal(t.subtotal, 12590);
});

test("TCS on overseas package includes GST and rounds", () => {
  const pkg = { ...newItem("tour_international"), qty: 2, rate: 100000 };
  const t = calcInvoice(inv({ items: [pkg], tcsEnabled: true, roundOff: true, advance: 50000 }), "33");
  assert.equal(t.tcsBase, 210000);
  assert.equal(t.tcs, 4200);
  assert.equal(t.grandTotal, 214200);
  assert.equal(t.balance, 164200);
});

test("bill of supply has no GST", () => {
  const pkg = { ...newItem("tour_domestic"), qty: 1, rate: 1000 };
  const t = calcInvoice(inv({ items: [pkg], docType: "bos" }), "33");
  assert.equal(t.gst, 0);
});

test("words and nights", () => {
  assert.equal(numberToIndianWords(1234567), "Twelve Lakh Thirty Four Thousand Five Hundred Sixty Seven");
  assert.equal(numberToIndianWords(105000000), "Ten Crore Fifty Lakh");
  assert.equal(rupeesInWords(1500.5), "Rupees One Thousand Five Hundred and Fifty Paise Only");
  assert.equal(nightsBetween("2026-12-20", "2026-12-23"), 3);
});
