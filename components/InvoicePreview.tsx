"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { calcInvoice, inr } from "@/lib/calc.ts";
import { DOC_TITLES, fmtDate, tripBlock } from "@/lib/invoiceText.ts";
import { stateName } from "@/lib/states.ts";
import { rupeesInWords } from "@/lib/words.ts";
import { layoutOf, themeVars } from "@/lib/themes.ts";
import type { Business, Invoice } from "@/lib/types.ts";

/**
 * The A4 invoice. One set of markup with plain class names; each layout
 * (fresh, bold, cards, mono, wave, compact) is a CSS skin in globals.css,
 * so every layout prints and downloads the same way. The business type
 * (hotel, travel, cab, other) decides the eyebrow, the summary tiles and the route line.
 */
export default function InvoicePreview({ inv, biz }: { inv: Invoice; biz: Business }) {
  const t = calcInvoice(inv, biz.state);
  const [qr, setQr] = useState("");
  const layout = layoutOf(biz.layout);
  const showGst = inv.docType !== "bos";
  const anyDiscount = inv.items.some((i) => i.discount > 0);
  const anySac = inv.items.some((i) => i.sac);
  const hasPass = t.passThrough > 0;
  const tb = tripBlock(inv);
  const amountDue = t.balance > 0 ? t.balance : t.grandTotal;
  const title = DOC_TITLES[inv.docType];

  useEffect(() => {
    if (!biz.upi || amountDue <= 0 || inv.paid) {
      setQr("");
      return;
    }
    const url =
      `upi://pay?pa=${encodeURIComponent(biz.upi)}&pn=${encodeURIComponent(biz.name || "Payee")}` +
      `&am=${amountDue.toFixed(2)}&cu=INR&tn=${encodeURIComponent("Invoice " + inv.number)}`;
    QRCode.toDataURL(url, { margin: 1, width: 220 }).then(setQr).catch(() => setQr(""));
  }, [biz.upi, biz.name, amountDue, inv.number, inv.paid]);

  const contact = [biz.phone, biz.email, biz.website].filter(Boolean);
  const ids = [biz.gstin && `GSTIN: ${biz.gstin}`, biz.pan && `PAN: ${biz.pan}`].filter(Boolean);
  const c = inv.customer;
  const hasBank = !!(biz.bankName || biz.accountNo || biz.upi);

  return (
    <div className={`sheet lay-${layout} biz-${inv.bizType}`} id="invoice-sheet" style={themeVars(biz.theme) as React.CSSProperties}>
      <div className="deco" aria-hidden="true" />
      {inv.paid && <div className="paidstamp" aria-label="Paid">PAID</div>}

      {/* Header: business on one side, document title and number on the other */}
      <header className="hdr">
        <div className="hdr-biz">
          {biz.logo && (
            <div className="logo-box">
              <img src={biz.logo} alt="" />
            </div>
          )}
          <div className="biz">
            <div className="bizname">{biz.name || "Your business name"}</div>
            {biz.tagline && <div className="tagline">{biz.tagline}</div>}
            {biz.address && <div className="pre">{biz.address}</div>}
            {biz.state && <div>State: {stateName(biz.state)} ({biz.state})</div>}
            {contact.length > 0 && <div>{contact.join("  ·  ")}</div>}
            {ids.length > 0 && <div className="ids">{ids.join("   ")}</div>}
            {biz.licence && <div>{biz.licence}</div>}
          </div>
        </div>
        <div className="hdr-doc">
          {tb.eyebrow && <div className="eyebrow"><BizIcon type={inv.bizType} />{tb.eyebrow}</div>}
          <div className="doctitle">{title}</div>
          <div className="docno"># {inv.number}</div>
        </div>
      </header>

      {/* Dates and amount due */}
      <section className="metaband">
        <div className="mcell"><span>Invoice date</span><b>{fmtDate(inv.date)}</b></div>
        {inv.dueDate && <div className="mcell"><span>Due date</span><b>{fmtDate(inv.dueDate)}</b></div>}
        {inv.placeOfSupply && <div className="mcell"><span>Place of supply</span><b>{stateName(inv.placeOfSupply)} ({inv.placeOfSupply})</b></div>}
        <div className="mcell due">
          <span>{inv.paid ? "Paid in full" : t.advance > 0 ? "Balance due" : "Amount due"}</span>
          <b>{inr(inv.paid ? t.grandTotal : amountDue)}</b>
        </div>
      </section>

      {/* Bill to + details */}
      <section className="parties">
        <div className="party">
          <div className="lbl">Bill to</div>
          <div className="pname">{c.name || "Customer name"}</div>
          {c.company && <div>{c.company}</div>}
          {c.address && <div className="pre">{c.address}</div>}
          {c.state && <div>State: {stateName(c.state)} ({c.state})</div>}
          {(c.phone || c.email) && <div>{[c.phone, c.email].filter(Boolean).join("  ·  ")}</div>}
          {c.gstin && <div className="ids">GSTIN: {c.gstin}</div>}
          {c.pan && <div>PAN: {c.pan}</div>}
        </div>
        {(tb.extra.length > 0 || tb.names.length > 0) ? (
          <div className="party">
            <div className="lbl">{tb.title}</div>
            {tb.extra.length > 0 && (
              <dl className="kv">
                {tb.extra.map(([k, v]) => (
                  <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
                ))}
              </dl>
            )}
            {tb.names.length > 0 && (
              <div className="names"><span className="muted">{tb.namesLabel}: </span>{tb.names.join(", ")}</div>
            )}
          </div>
        ) : <div className="party empty" />}
      </section>

      {/* Cab route */}
      {tb.route && (
        <section className="route">
          <div className="stop"><i className="dot" /><span>Pickup</span><b>{tb.route.from}</b></div>
          <div className="line" aria-hidden="true" />
          <div className="stop end"><i className="dot" /><span>Drop</span><b>{tb.route.to}</b></div>
        </section>
      )}

      {/* Key facts for this kind of business */}
      {tb.tiles.length > 0 && (
        <section className={`tiles n${Math.min(tb.tiles.length, 6)}`}>
          {tb.tiles.map(([k, v]) => (
            <div key={k} className="tile"><span>{k}</span><b>{v}</b></div>
          ))}
        </section>
      )}

      {/* Items */}
      <table className="items">
        <colgroup>
          <col className="c-no" />
          <col />
          {anySac && <col className="c-sac" />}
          <col className="c-qty" />
          <col className="c-amt" />
          {anyDiscount && <col className="c-disc" />}
          <col className="c-amt" />
          {showGst && <col className="c-gst" />}
          {showGst && <col className="c-amt" />}
        </colgroup>
        <thead>
          <tr>
            <th className="ctr">#</th>
            <th>Description</th>
            {anySac && <th>HSN/SAC</th>}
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
              <td className="ctr">{i + 1}</td>
              <td className="desc">
                {l.item.description}
                {l.item.passThrough && <span title="Collected on your behalf">{"\u00a0*"}</span>}
              </td>
              {anySac && <td>{l.item.sac}</td>}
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
      <section className="sums">
        <div className="sums-left">
          {showGst && t.taxRows.length > 0 && (
            <table className="taxtable">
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
          <div className="words">
            <div className="lbl">Amount in words</div>
            <div className="strong">{rupeesInWords(t.grandTotal)}</div>
          </div>
        </div>
        <table className="totals">
          <tbody>
            <tr><td>{showGst ? "Taxable value" : "Service value"}</td><td className="num">{inr(t.taxable)}</td></tr>
            {hasPass && <tr><td>Collected on your behalf *</td><td className="num">{inr(t.passThrough)}</td></tr>}
            {t.cgst > 0 && <tr><td>CGST</td><td className="num">{inr(t.cgst)}</td></tr>}
            {t.sgst > 0 && <tr><td>SGST / UTGST</td><td className="num">{inr(t.sgst)}</td></tr>}
            {t.igst > 0 && <tr><td>IGST</td><td className="num">{inr(t.igst)}</td></tr>}
            {t.tcs > 0 && <tr><td>TCS @ {inv.tcsRate}% on overseas package</td><td className="num">{inr(t.tcs)}</td></tr>}
            {t.roundOff !== 0 && <tr><td>Round off</td><td className="num">{inr(t.roundOff)}</td></tr>}
            <tr className="inv-total">
              <td>Grand total</td>
              <td className="num">{inr(t.grandTotal)}</td>
            </tr>
            {t.advance > 0 && <tr><td>Advance received</td><td className="num">{inr(t.advance)}</td></tr>}
            {t.advance > 0 && <tr className="due"><td>Balance due</td><td className="num">{inr(t.balance)}</td></tr>}
          </tbody>
        </table>
      </section>

      {/* Notes */}
      <div className="notes">
        {hasPass && (
          <p>* Amounts marked * are collected on your behalf and paid to the airline, railway, hotel or other supplier as a pure agent. They are not part of our taxable value.</p>
        )}
        {t.tcs > 0 && (
          <p>TCS collected under section 394 of the Income-tax Act, 2025 on the sale of an overseas tour programme package{c.pan ? ` (customer PAN ${c.pan})` : ""}.</p>
        )}
        {inv.docType === "bos" && <p>Supplier is not charging GST on this bill of supply.</p>}
        {inv.docType === "proforma" && <p>This is a proforma invoice for confirmation and advance payment. A tax invoice will be issued on supply.</p>}
        {showGst && t.gst > 0 && !biz.gstin && <p className="warn no-print">Add your GSTIN in My business before charging GST.</p>}
        {inv.notes && <p className="pre usernote">{inv.notes}</p>}
      </div>

      {/* Footer: bank, QR, signature */}
      <footer className="foot">
        <div className="bank">
          {hasBank && (
            <>
              <div className="lbl">Bank details</div>
              {biz.accountName && <div><span className="muted">A/c name</span> {biz.accountName}</div>}
              {biz.bankName && <div><span className="muted">Bank</span> {biz.bankName}</div>}
              {biz.accountNo && <div><span className="muted">A/c no.</span> {biz.accountNo}</div>}
              {biz.ifsc && <div><span className="muted">IFSC</span> {biz.ifsc}</div>}
              {biz.upi && <div><span className="muted">UPI</span> {biz.upi}</div>}
            </>
          )}
        </div>
        <div className="qr">
          {qr && (
            <>
              <img src={qr} alt="UPI payment QR code" />
              <div className="qrcap">Scan to pay {inr(amountDue)}</div>
            </>
          )}
        </div>
        <div className="sign">
          <div className="for">For {biz.name || "your business"}</div>
          <div className="sigspace">{biz.signature && <img src={biz.signature} alt="" />}</div>
          <div className="sigline">{biz.signatory || "Authorised signatory"}</div>
        </div>
      </footer>

      {biz.terms && (
        <div className="terms">
          <div className="lbl">Terms and conditions</div>
          <div className="pre">{biz.terms}</div>
        </div>
      )}
      <div className="thanks">{THANKS[inv.bizType] ?? THANKS.other}</div>
    </div>
  );
}

const THANKS: Record<string, string> = {
  hotel: "Thank you for staying with us",
  resort: "Thank you for staying with us",
  agency: "Thank you for travelling with us",
  tour: "Thank you for travelling with us",
  cab: "Thank you for riding with us",
  other: "Thank you for your business",
};

/** Small line icon for the label above the title: bed for stays, plane for travel, car for cabs. */
function BizIcon({ type }: { type: string }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (type === "hotel" || type === "resort")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true"><path {...p} d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5M7 11.5a1.5 1.5 0 1 0 0-.01" /></svg>
    );
  if (type === "cab")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true"><path {...p} d="M5 16h14M6 16v2M18 16v2M4 16v-3l2-5h12l2 5v3M7 12.5h.01M17 12.5h.01" /></svg>
    );
  if (type === "agency" || type === "tour")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true"><path {...p} d="M10.5 13.5 4 11l1.5-1.5 7 1 4-4a2 2 0 0 1 3 3l-4 4 1 7L15 22l-2.5-6.5L9 19v2l-1.5 1L6 18l-4-1.5L3 15h2z" /></svg>
    );
  return null;
}
