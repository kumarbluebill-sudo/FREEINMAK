"use client";
import { useEffect, useRef, useState } from "react";
import InvoicePreview from "@/components/InvoicePreview";
import { newItem } from "@/lib/presets.ts";
import { emptyBusiness, newInvoice } from "@/lib/storage.ts";
import { LAYOUTS, LAYOUT_KEYS, THEMES } from "@/lib/themes.ts";
import type { BizType, Business, Invoice, LayoutKey, ThemeKey } from "@/lib/types.ts";

// Sample invoices in every design, so visitors can see them before signing up.
const svg = (s: string) => `data:image/svg+xml;utf8,${encodeURIComponent(s)}`;
const LOGO = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="120" viewBox="0 0 360 120"><rect width="360" height="120" rx="18" fill="#0d5560"/><circle cx="62" cy="60" r="34" fill="#ffc914"/><path d="M40 74 L62 40 L84 74 Z" fill="#0d5560"/><text x="112" y="70" font-family="Arial" font-weight="700" font-size="40" fill="#fff">Blue Lagoon</text><text x="114" y="96" font-family="Arial" font-size="17" fill="#cfe9ea">TOURS &amp; TRAVELS</text></svg>`);
const SIGN = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="100" viewBox="0 0 300 100"><path d="M14 70 C40 20 60 20 58 62 C56 86 80 40 96 44 C110 48 98 74 118 66 C140 56 150 30 166 52 C178 70 196 38 214 48 C230 58 250 54 286 40" fill="none" stroke="#102a6e" stroke-width="4" stroke-linecap="round"/></svg>`);

const BASE = {
  bankName: "HDFC Bank", accountNo: "50200012345678", ifsc: "HDFC0001234",
};

type Kind = "travel" | "hotel" | "cab" | "other";

function sample(kind: Kind, layout: LayoutKey, theme: ThemeKey): { biz: Business; inv: Invoice } {
  const bizType: BizType = kind === "travel" ? "tour" : kind;
  const who: Partial<Business> =
    kind === "hotel"
      ? { name: "Hotel Lakeview Ooty", tagline: "A hill-view stay since 1998", address: "18, Club Road, Ooty\nThe Nilgiris 643001", state: "33", gstin: "33ABCDE1234F1Z5", phone: "+91 94430 12345", email: "stay@lakeviewooty.in", website: "lakeviewooty.in", accountName: "Hotel Lakeview", upi: "lakeview@hdfcbank", signatory: "R. Suresh, Front office manager" }
      : kind === "cab"
        ? { name: "Kovai Cabs & Travels", tagline: "Airport, outstation and local trips", address: "7, Race Course Road\nCoimbatore 641018", state: "33", gstin: "33AAKFK1234M1Z2", phone: "+91 98940 12345", email: "book@kovaicabs.in", website: "kovaicabs.in", accountName: "Kovai Cabs", upi: "kovaicabs@hdfcbank", signatory: "M. Senthil, Owner" }
        : kind === "other"
          ? { name: "Sri Ganesh Prints", tagline: "Digital and offset printing", address: "22, Cross Cut Road\nCoimbatore 641012", state: "33", gstin: "33AAPFS1234R1Z9", phone: "+91 90036 12345", email: "orders@sriganeshprints.in", website: "", accountName: "Sri Ganesh Prints", upi: "sriganesh@hdfcbank", signatory: "K. Ganesh, Proprietor" }
          : { name: "Blue Lagoon Tours & Travels", tagline: "Kerala holidays since 2009", logo: LOGO, address: "12, Marine Drive, Ernakulam\nKochi 682031", state: "32", gstin: "32ABCDE1234F1Z5", pan: "ABCDE1234F", phone: "+91 98470 12345", email: "hello@bluelagoon.in", website: "bluelagoon.in", licence: "Ministry of Tourism approved", accountName: "Blue Lagoon Tours", upi: "bluelagoon@hdfcbank", signatory: "Anil Menon, Proprietor" };
  const biz: Business = { ...emptyBusiness(), ...BASE, ...who, signature: SIGN, bizType, layout, theme };
  const inv = newInvoice(biz, bizType);
  const customer = { name: "Priya Raman", company: "Raman Exports Pvt Ltd", address: "45, Avinashi Road\nCoimbatore 641018", state: "33", gstin: "33AAACR1234K1Z2", pan: "", phone: "+91 90030 55555", email: "priya@ramanexports.in" };
  const common = { ...inv, docType: "tax" as const, date: "2026-12-20", dueDate: "2026-12-27", placeOfSupply: "33", customer };
  if (kind === "hotel")
    return { biz, inv: { ...common, number: "LVO-0318",
      trip: { ...inv.trip, bookingRef: "LV-77812", checkIn: "2026-12-17", checkOut: "2026-12-20", rooms: 2, roomType: "Deluxe valley view", roomNos: "204, 205", plan: "MAP (breakfast + 1 meal)", adults: 4, children: 1, passengers: "Priya Raman\nKarthik Raman" },
      items: [
        { ...newItem("hotel_room"), description: "Deluxe valley view room, MAP", qty: 6, rate: 5200 },
        { ...newItem("extra_bed"), qty: 3, rate: 900 },
        { ...newItem("food"), description: "Dinner, à la carte", qty: 1, rate: 3450 },
        { ...newItem("laundry"), qty: 1, rate: 480 },
      ], advance: 10000 } };
  if (kind === "cab")
    return { biz, inv: { ...common, number: "KC-1042", dueDate: "",
      trip: { ...inv.trip, bookingRef: "", pickup: "Coimbatore Airport", drop: "Hotel Lakeview, Ooty", tripType: "One way", startDate: "2026-12-17", endDate: "2026-12-17", vehicleNo: "TN 37 AB 1234", vehicleType: "Innova Crysta", driver: "Ravi Kumar", startKm: 45210, endKm: 45398, adults: 5, passengers: "" },
      items: [
        { ...newItem("cab"), description: "Airport to Ooty, one way (150 km included)", qty: 1, rate: 4500 },
        { ...newItem("km_charge"), description: "Extra km beyond 150 km", qty: 38, rate: 18 },
        { ...newItem("driver_bata"), qty: 1, rate: 400 },
        { ...newItem("toll_parking"), description: "Toll and parking (at actuals)", qty: 1, rate: 320 },
      ] } };
  if (kind === "other")
    return { biz, inv: { ...common, number: "SGP-2207",
      trip: { ...inv.trip, bookingRef: "PO-4471", destination: "Coimbatore", startDate: "", endDate: "", passengers: "" },
      items: [
        { ...newItem("goods"), description: "Brochure, A4 tri-fold, 300 gsm", sac: "4911", qty: 2000, rate: 6.5 },
        { ...newItem("goods"), description: "Visiting cards, matt laminated (boxes)", sac: "4911", qty: 10, rate: 350 },
        { ...newItem("service"), description: "Design charges", sac: "998391", qty: 1, rate: 2500 },
      ] } };
  return { biz, inv: { ...common, number: "BLT-0042",
    trip: { ...inv.trip, bookingRef: "KL-DEC-118", destination: "Munnar + Alleppey", startDate: "2027-01-10", endDate: "2027-01-14", adults: 2, children: 1, passengers: "Priya Raman\nKarthik Raman\nAnya Raman" },
    items: [
      { ...newItem("tour_domestic"), description: "Kerala 4N/5D package, deluxe houseboat", qty: 2, rate: 18500 },
      { ...newItem("tour_domestic"), description: "Child with bed", qty: 1, rate: 9500 },
      { ...newItem("flight"), description: "Air fare COK-CJB (collected for airline)", qty: 3, rate: 4200 },
      { ...newItem("service_fee"), qty: 1, rate: 1500 },
    ], advance: 20000 } };
}

function Scaled({ kind, layout, theme }: { kind: Kind; layout: LayoutKey; theme: ThemeKey }) {
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0.5);
  const [h, setH] = useState(1123);
  const inner = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const ro = new ResizeObserver(() => {
      if (box.current) setK(box.current.clientWidth / 794);
      if (inner.current) setH(inner.current.offsetHeight);
    });
    if (box.current) ro.observe(box.current);
    if (inner.current) ro.observe(inner.current);
    return () => ro.disconnect();
  }, []);
  const { biz, inv } = sample(kind, layout, theme);
  return (
    <div ref={box} style={{ height: h * k }} className="gal-sheet">
      <div ref={inner} style={{ width: 794, transform: `scale(${k})`, transformOrigin: "top left" }}>
        <InvoicePreview inv={inv} biz={biz} />
      </div>
    </div>
  );
}

const BY_BIZ: { kind: Kind; title: string; about: string; layout: LayoutKey; theme: ThemeKey }[] = [
  { kind: "hotel", title: "Hotels and resorts", about: "Guest bill with check-in, check-out, nights, rooms and meal plan", layout: "bold", theme: "emerald" },
  { kind: "travel", title: "Travel agents and tour operators", about: "Travel invoice with destination, dates, travellers and PNR", layout: "fresh", theme: "teal" },
  { kind: "cab", title: "Cab and taxi owners", about: "Trip invoice with pickup to drop, vehicle number, driver and km", layout: "wave", theme: "saffron" },
  { kind: "other", title: "Any other business", about: "Clean GST invoice for products and services", layout: "mono", theme: "charcoal" },
];

const ALL: Record<LayoutKey, { kind: Kind; theme: ThemeKey }> = {
  fresh: { kind: "travel", theme: "navy" },
  bold: { kind: "hotel", theme: "royal" },
  cards: { kind: "travel", theme: "purple" },
  mono: { kind: "cab", theme: "black" },
  wave: { kind: "hotel", theme: "rose" },
  compact: { kind: "other", theme: "maroon" },
};

export default function Designs() {
  return (
    <div className="mk-app gallery">
      <header className="topbar">
        <a className="brand" href="/free-invoice-maker">
          <span className="mklogo" role="img" aria-label="MK Solutions logo" />
          <span className="brandtxt">MK Invoice Maker <small>Invoice designs</small></span>
        </a>
        <div className="actions"><a className="btn btn-dark" href="/free-invoice-maker">Make your invoice free</a></div>
      </header>
      <main className="gal-in">
        <h1>Free invoice designs for your business</h1>
        <p className="hint">Pick your business type and the invoice shows the details that matter to you. Every design works with all {Object.keys(THEMES).length} colours, your logo and your signature.</p>
        <h2 className="gal-h2">Made for your business</h2>
        <div className="gal-grid">
          {BY_BIZ.map((b) => (
            <figure key={b.kind} className="gal-card" id={`biz-${b.kind}`}>
              <Scaled kind={b.kind} layout={b.layout} theme={b.theme} />
              <figcaption><b>{b.title}</b> <span>{b.about} · {LAYOUTS[b.layout].label} design</span></figcaption>
            </figure>
          ))}
        </div>
        <h2 className="gal-h2">All {LAYOUT_KEYS.length} designs</h2>
        <div className="gal-grid">
          {LAYOUT_KEYS.map((k) => (
            <figure key={k} className="gal-card" id={`design-${k}`}>
              <Scaled kind={ALL[k].kind} layout={k} theme={ALL[k].theme} />
              <figcaption><b>{LAYOUTS[k].label}</b> <span>{LAYOUTS[k].about} · {THEMES[ALL[k].theme].label}</span></figcaption>
            </figure>
          ))}
        </div>
      </main>
    </div>
  );
}
