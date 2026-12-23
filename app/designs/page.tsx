"use client";
import { useEffect, useRef, useState } from "react";
import InvoicePreview from "@/components/InvoicePreview";
import { newItem } from "@/lib/presets.ts";
import { emptyBusiness, newInvoice } from "@/lib/storage.ts";
import { LAYOUTS, LAYOUT_KEYS, THEMES } from "@/lib/themes.ts";
import type { Business, Invoice, LayoutKey, ThemeKey } from "@/lib/types.ts";

// Sample invoices in every design, so visitors can see them before signing up.
const svg = (s: string) => `data:image/svg+xml;utf8,${encodeURIComponent(s)}`;
const LOGO = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="120" viewBox="0 0 360 120"><rect width="360" height="120" rx="18" fill="#0d5560"/><circle cx="62" cy="60" r="34" fill="#ffc914"/><path d="M40 74 L62 40 L84 74 Z" fill="#0d5560"/><text x="112" y="70" font-family="Arial" font-weight="700" font-size="40" fill="#fff">Blue Lagoon</text><text x="114" y="96" font-family="Arial" font-size="17" fill="#cfe9ea">TOURS &amp; TRAVELS</text></svg>`);
const SIGN = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="100" viewBox="0 0 300 100"><path d="M14 70 C40 20 60 20 58 62 C56 86 80 40 96 44 C110 48 98 74 118 66 C140 56 150 30 166 52 C178 70 196 38 214 48 C230 58 250 54 286 40" fill="none" stroke="#102a6e" stroke-width="4" stroke-linecap="round"/></svg>`);

function sample(layout: LayoutKey, theme: ThemeKey): { biz: Business; inv: Invoice } {
  const biz: Business = {
    ...emptyBusiness(),
    name: "Blue Lagoon Tours & Travels", tagline: "Kerala holidays since 2009", logo: LOGO, signature: SIGN,
    address: "12, Marine Drive, Ernakulam\nKochi 682031", state: "32", gstin: "32ABCDE1234F1Z5", pan: "ABCDE1234F",
    phone: "+91 98470 12345", email: "hello@bluelagoon.in", website: "bluelagoon.in", licence: "Ministry of Tourism approved · IATO member",
    accountName: "Blue Lagoon Tours", bankName: "HDFC Bank, Kochi", accountNo: "50200012345678", ifsc: "HDFC0001234", upi: "bluelagoon@hdfcbank",
    signatory: "Anil Menon, Proprietor", layout, theme,
  };
  const inv = newInvoice(biz);
  return {
    biz,
    inv: {
      ...inv, docType: "tax", number: "BLT-0042", date: "2026-12-20", dueDate: "2026-12-27", placeOfSupply: "33",
      customer: { name: "Priya Raman", company: "Raman Exports Pvt Ltd", address: "45, Avinashi Road\nCoimbatore 641018", state: "33", gstin: "33AAACR1234K1Z2", pan: "", phone: "+91 90030 55555", email: "priya@ramanexports.in" },
      trip: { ...inv.trip, bookingRef: "KL-DEC-118", destination: "Munnar + Alleppey", startDate: "2027-01-10", endDate: "2027-01-14", adults: 2, children: 1, passengers: "Priya Raman\nKarthik Raman\nAnya Raman" },
      items: [
        { ...newItem("tour_domestic"), description: "Kerala 4N/5D package, deluxe houseboat", qty: 2, rate: 18500 },
        { ...newItem("tour_domestic"), description: "Child with bed", qty: 1, rate: 9500 },
        { ...newItem("flight"), description: "Air fare COK-CJB (collected for airline)", qty: 3, rate: 4200 },
        { ...newItem("service_fee"), qty: 1, rate: 1500 },
      ],
      advance: 20000,
    },
  };
}

function Scaled({ layout, theme }: { layout: LayoutKey; theme: ThemeKey }) {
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
  const { biz, inv } = sample(layout, theme);
  return (
    <div ref={box} style={{ height: h * k }} className="gal-sheet">
      <div ref={inner} style={{ width: 794, transform: `scale(${k})`, transformOrigin: "top left" }}>
        <InvoicePreview inv={inv} biz={biz} />
      </div>
    </div>
  );
}

const THEME_FOR: Record<LayoutKey, ThemeKey> = { classic: "navy", modern: "teal", minimal: "charcoal", boxed: "maroon", elegant: "royal", stripe: "saffron" };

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
        <h1>6 free invoice designs</h1>
        <p className="hint">Sample invoices. Each design works with all {Object.keys(THEMES).length} colour themes, your logo and your signature.</p>
        <div className="gal-grid">
          {LAYOUT_KEYS.map((k) => (
            <figure key={k} className="gal-card" id={`design-${k}`}>
              <Scaled layout={k} theme={THEME_FOR[k]} />
              <figcaption><b>{LAYOUTS[k].label}</b> <span>{LAYOUTS[k].about} · {THEMES[THEME_FOR[k]].label}</span></figcaption>
            </figure>
          ))}
        </div>
      </main>
    </div>
  );
}
