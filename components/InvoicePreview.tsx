"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { calcInvoice, inr, nightsBetween } from "@/lib/calc.ts";
import { stateName } from "@/lib/states.ts";
import { rupeesInWords } from "@/lib/words.ts";
import { themeVars } from "@/lib/themes.ts";
import type { Business, Invoice } from "@/lib/types.ts";

const TITLES = { tax: "Tax Invoice", proforma: "Proforma Invoice", bos: "Bill of Supply" } as const;

const fmtDate = (d: string) => {
  if (!d) return "";
  const [y, m, day] = d.split("-");
  return y && m && day ? `${day}-${m}-${y}` : d;
};

export default function InvoicePreview({ inv, biz }: { inv: Invoice; biz: Business }) {
  const t = calcInvoice(inv, biz.state);
  const [qr, setQr] = useState("");
  const showGst = inv.docType !== "bos";
  const anyDiscount = inv.items.some((i) => i.discount > 0);
  const hasPass = t.passThrough > 0;
  const trip = inv.trip;
  const nights = nightsBetween(trip.checkIn, trip.checkOut);
  const pax = [
    trip.adults ? `${trip.adults} Adult${trip.adults > 1 ? "s" : ""}` : "",
    trip.children ? `${trip.children} Child${trip.children > 1 ? "ren" : ""}` : "",
    trip.infants ? `${trip.infants} Infant${trip.infants > 1 ? "s" : ""}` : "",
  ].filter(Boolean).join(", ");
  const amountDue = t.balance > 0 ? t.balance : t.grandTotal;

  useEffect(() => {
    if (!biz.upi || amountDue <= 0) {
      setQr("");
      return;
    }
    const url =
      `upi://pay?pa=${encodeURIComponent(biz.upi)}&pn=${encodeURIComponent(biz.name || "Payee")}` +
      `&am=${amountDue.toFixed(2)}&cu=INR&tn=${encodeURIComponent("Invoice " + inv.number)}`;
    QRCode.toDataURL(url, { margin: 1, width: 220 }).then(setQr).catch(() => setQr(""));
  }, [biz.upi, biz.name, amountDue, inv.number]);

  const tripRows: [string, string][] =
    inv.bizType === "hotel"
      ? [
          ["Booking ref", trip.bookingRef],
          ["Check-in", fmtDate(trip.checkIn)],
          ["Check-out", fmtDate(trip.checkOut)],
          ["Nights", nights ? String(nights) : ""],
          ["Rooms", trip.rooms ? String(trip.rooms) : ""],
          ["Room type", trip.roomType],
          ["Room no.", trip.roomNos],
          ["Meal plan", trip.plan],
          ["Guests", pax],
        ]
      : [
          ["Booking ref / PNR", trip.bookingRef],
          ["Destination", trip.destination],
          ["Travel from", fmtDate(trip.startDate)],
          ["Travel to", fmtDate(trip.endDate)],
          ["Travellers", pax],
        ];
  const tripShown = tripRows.filter(([, v]) => v);
  const passengers = trip.passengers.split("\n").map((s) => s.trim()).filter(Boolean);

  return (
    <div className="sheet" id="invoice-sheet" style={themeVars(biz.theme) as React.CSSProperties}>
      {/* Header */}
      <div className="flex justify-between gap-6 pb-4 border-b-2 border-[var(--inv-primary)]">
        <div className="flex gap-3">
          {biz.logo && <img src={biz.logo} alt="" className="h-16 w-auto max-w-[120px] object-contain" />}
          <div>
            <div className="font-display text-[20px] font-bold leading-tight text-[var(--inv-primary)]">{biz.name || "Your business name"}</div>
            {biz.tagline && <div className="text-[#4b587a]">{biz.tagline}</div>}
            <div className="whitespace-pre-line mt-1">{biz.address}</div>
            {biz.state && <div>State: {stateName(biz.state)} ({biz.state})</div>}
            <div>
              {[biz.phone, biz.email, biz.website].filter(Boolean).join(" · ")}
            </div>
            <div className="font-medium">
              {[biz.gstin && `GSTIN: ${biz.gstin}`, biz.pan && `PAN: ${biz.pan}`].filter(Boolean).join("   ")}
            </div>
            {biz.licence && <div>{biz.licence}</div>}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="font-display text-[24px] font-bold text-[var(--inv-primary)]">{TITLES[inv.docType]}</div>
          <table className="mt-2 ml-auto !w-auto">
            <tbody>
              <tr><td className="!border-0 !py-0 !pl-0 !pr-3 text-[#4b587a]">Invoice no.</td><td className="!border-0 !p-0 font-semibold">{inv.number}</td></tr>
              <tr><td className="!border-0 !py-0 !pl-0 !pr-3 text-[#4b587a]">Date</td><td className="!border-0 !p-0">{fmtDate(inv.date)}</td></tr>
              {inv.dueDate && <tr><td className="!border-0 !py-0 !pl-0 !pr-3 text-[#4b587a]">Due date</td><td className="!border-0 !p-0">{fmtDate(inv.dueDate)}</td></tr>}
              {inv.placeOfSupply && (
                <tr><td className="!border-0 !py-0 !pl-0 !pr-3 text-[#4b587a]">Place of supply</td><td className="!border-0 !p-0">{stateName(inv.placeOfSupply)} ({inv.placeOfSupply})</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bill to + trip */}
      <div className="grid grid-cols-2 gap-6 py-4">
        <div>
          <div className="text-[10.5px] font-semibold text-[var(--inv-accent)] mb-1">Bill to</div>
          <div className="font-semibold text-[13px]">{inv.customer.name || "Customer name"}</div>
          {inv.customer.company && <div>{inv.customer.company}</div>}
          <div className="whitespace-pre-line">{inv.customer.address}</div>
          {inv.customer.state && <div>State: {stateName(inv.customer.state)} ({inv.customer.state})</div>}
          <div>{[inv.customer.phone, inv.customer.email].filter(Boolean).join(" · ")}</div>
          {inv.customer.gstin && <div className="font-medium">GSTIN: {inv.customer.gstin}</div>}
          {inv.customer.pan && <div>PAN: {inv.customer.pan}</div>}
        </div>
        {(tripShown.length > 0 || passengers.length > 0) && (
          <div>
            <div className="text-[10.5px] font-semibold text-[var(--inv-accent)] mb-1">
              {inv.bizType === "hotel" ? "Stay details" : "Trip details"}
            </div>
            <table>
              <tbody>
                {tripShown.map(([k, v]) => (
                  <tr key={k}><td className="!py-0 !pl-0 !pr-3 !border-0 text-[#4b587a] w-[40%]">{k}</td><td className="!p-0 !border-0">{v}</td></tr>
                ))}
              </tbody>
            </table>
            {passengers.length > 0 && (
              <div className="mt-1">
                <span className="text-[#4b587a]">{inv.bizType === "hotel" ? "Guest names: " : "Passengers: "}</span>
                {passengers.join(", ")}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Items */}
      <table>
        <thead>
          <tr>
            <th className="w-6">#</th>
            <th>Description</th>
            <th>SAC</th>
            <th className="num">Qty</th>
            <th className="num">Rate</th>
            {anyDiscount && <th className="num">Disc.</th>}
            <th className="num">{showGst ? "Taxable" : "Amount"}</th>
            {showGst && <th className="num">GST</th>}
            {showGst && <th className="num">Total</th>}
          </tr>
        </thead>
        <tbody>
          {t.lines.map((l, i) => (
            <tr key={l.item.id}>
              <td>{i + 1}</td>
              <td>
                {l.item.description}
                {l.item.passThrough && <span title="Collected on your behalf"> *</span>}
              </td>
              <td>{l.item.sac}</td>
              <td className="num">{l.item.qty} {l.item.unit}</td>
              <td className="num">{inr(l.item.rate)}</td>
              {anyDiscount && <td className="num">{l.item.discount ? inr(l.item.discount) : ""}</td>}
              <td className="num">{inr(l.taxable)}</td>
              {showGst && <td className="num">{l.item.passThrough ? "—" : `${l.gstRate}%`}</td>}
              {showGst && <td className="num">{inr(l.total)}</td>}
            </tr>
          ))}
        </tbody>
      </table>

      {/* Tax summary + totals */}
      <div className="grid grid-cols-[1.2fr_1fr] gap-6 mt-4">
        <div>
          {showGst && t.taxRows.length > 0 && (
            <table className="mb-3">
              <thead>
                <tr>
                  <th>GST rate</th>
                  <th className="num">Taxable</th>
                  {t.interState ? <th className="num">IGST</th> : (<><th className="num">CGST</th><th className="num">SGST/UTGST</th></>)}
                </tr>
              </thead>
              <tbody>
                {t.taxRows.map((r) => (
                  <tr key={r.rate}>
                    <td>{r.rate}%</td>
                    <td className="num">{inr(r.taxable)}</td>
                    {t.interState ? <td className="num">{inr(r.igst)}</td> : (<><td className="num">{inr(r.cgst)}</td><td className="num">{inr(r.sgst)}</td></>)}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="text-[10.5px] font-semibold text-[var(--inv-accent)]">Amount in words</div>
          <div className="font-medium">{rupeesInWords(t.grandTotal)}</div>
        </div>
        <table>
          <tbody>
            <tr><td>{showGst ? "Taxable value" : "Service value"}</td><td className="num">{inr(t.taxable)}</td></tr>
            {hasPass && <tr><td>Collected on your behalf *</td><td className="num">{inr(t.passThrough)}</td></tr>}
            {t.cgst > 0 && <tr><td>CGST</td><td className="num">{inr(t.cgst)}</td></tr>}
            {t.sgst > 0 && <tr><td>SGST / UTGST</td><td className="num">{inr(t.sgst)}</td></tr>}
            {t.igst > 0 && <tr><td>IGST</td><td className="num">{inr(t.igst)}</td></tr>}
            {t.tcs > 0 && <tr><td>TCS @ {inv.tcsRate}% on overseas package</td><td className="num">{inr(t.tcs)}</td></tr>}
            {t.roundOff !== 0 && <tr><td>Round off</td><td className="num">{inr(t.roundOff)}</td></tr>}
            <tr className="inv-total">
              <td className="font-display font-bold text-[13.5px]">Grand total</td>
              <td className="num font-display font-bold text-[13.5px]">{inr(t.grandTotal)}</td>
            </tr>
            {t.advance > 0 && <tr><td>Advance received</td><td className="num">{inr(t.advance)}</td></tr>}
            {t.advance > 0 && <tr><td className="font-semibold">Balance due</td><td className="num font-semibold">{inr(t.balance)}</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Notes */}
      <div className="mt-4 space-y-1 text-[10px] text-[#3a4766]">
        {hasPass && (
          <p>* Amounts marked * are collected on your behalf and paid to the airline, railway, hotel or other supplier as a pure agent. They are not part of our taxable value.</p>
        )}
        {t.tcs > 0 && (
          <p>TCS collected under section 394 of the Income-tax Act, 2025 on the sale of an overseas tour programme package{inv.customer.pan ? ` (customer PAN ${inv.customer.pan})` : ""}.</p>
        )}
        {inv.docType === "bos" && <p>Supplier is not charging GST on this bill of supply.</p>}
        {inv.docType === "proforma" && <p>This is a proforma invoice for confirmation and advance payment. A tax invoice will be issued on supply.</p>}
        {showGst && t.gst > 0 && !biz.gstin && <p className="text-red-700 no-print">Add your GSTIN in My business before charging GST.</p>}
        {inv.notes && <p className="whitespace-pre-line text-[11px] text-[#111]">{inv.notes}</p>}
      </div>

      {/* Footer: bank, terms, signature */}
      <div className="grid grid-cols-[1fr_auto_1fr] gap-5 mt-5 pt-4 border-t border-[#e3e9f3] items-start">
        <div>
          {(biz.bankName || biz.accountNo) && (
            <>
              <div className="text-[10.5px] font-semibold text-[var(--inv-accent)] mb-1">Bank details</div>
              {biz.accountName && <div>A/c name: {biz.accountName}</div>}
              {biz.bankName && <div>Bank: {biz.bankName}</div>}
              {biz.accountNo && <div>A/c no: {biz.accountNo}</div>}
              {biz.ifsc && <div>IFSC: {biz.ifsc}</div>}
            </>
          )}
          {biz.upi && <div>UPI: {biz.upi}</div>}
        </div>
        <div className="text-center">
          {qr && (
            <>
              <img src={qr} alt="UPI payment QR code" className="w-[88px] h-[88px] mx-auto" />
              <div className="text-[9px] text-[#4b587a]">Scan to pay {inr(amountDue)}</div>
            </>
          )}
        </div>
        <div className="text-right">
          <div>For {biz.name || "your business"}</div>
          <div className="h-12" />
          <div className="border-t border-[#999] inline-block pt-1 min-w-[140px]">{biz.signatory || "Authorised signatory"}</div>
        </div>
      </div>
      {biz.terms && (
        <div className="mt-4 text-[10px] text-[#3a4766]">
          <div className="font-semibold text-[10.5px] text-[var(--inv-accent)] mb-1">Terms</div>
          <div className="whitespace-pre-line">{biz.terms}</div>
        </div>
      )}
    </div>
  );
}
