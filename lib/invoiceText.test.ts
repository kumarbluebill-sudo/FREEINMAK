import { test } from "node:test";
import assert from "node:assert/strict";
import { newItem } from "./presets.ts";
import { emptyBusiness } from "./storage.ts";
import { invoiceCsv, whatsappText } from "./invoiceText.ts";
import type { Invoice } from "./types.ts";

const biz = { ...emptyBusiness(), name: "My Tourbee", phone: "+91 90000 00000", state: "33", upi: "tourbee@upi" };
const inv: Invoice = {
  id: "x", docType: "tax", bizType: "tour", number: "INV-0007", date: "2027-01-10", dueDate: "2027-01-15",
  placeOfSupply: "33",
  customer: { name: "Arun, Kumar", company: "", address: "", state: "33", gstin: "", pan: "", phone: "", email: "" },
  trip: { bookingRef: "", destination: "Kerala", startDate: "", endDate: "", adults: 2, children: 0, infants: 0, passengers: "", checkIn: "", checkOut: "", roomType: "", roomNos: "", rooms: 0, plan: "" },
  items: [{ ...newItem("tour_domestic"), description: "Kerala 5N/6D package", qty: 2, rate: 18500 }],
  tcsEnabled: false, tcsRate: 2, advance: 10000, roundOff: true, notes: "", updatedAt: 0,
};

test("WhatsApp message gives the total, balance and how to pay", () => {
  const s = whatsappText(inv, biz);
  assert.match(s, /^\*Tax Invoice INV-0007\*/);
  assert.match(s, /\*Total: ₹38,850\.00\*/);
  assert.match(s, /\*Balance due: ₹28,850\.00\*/);
  assert.match(s, /Pay ₹28,850\.00 to\nUPI: tourbee@upi/);
  assert.match(s, /My Tourbee\n\+91 90000 00000$/);
});

test("CSV quotes commas and carries GST split and grand total", () => {
  const csv = invoiceCsv(inv, biz);
  assert.ok(csv.startsWith("\uFEFF"));
  assert.match(csv, /Customer,"Arun, Kumar"/);
  assert.match(csv, /\r\nCGST,925\r\n/);
  assert.match(csv, /\r\nGrand total,38850\r\n/);
});
