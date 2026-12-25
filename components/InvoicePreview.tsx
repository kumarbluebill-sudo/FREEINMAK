"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { calcInvoice, inr } from "@/lib/calc.ts";
import { DOC_TITLES, fmtDate, tripBlock } from "@/lib/invoiceText.ts";
import { stateName } from "@/lib/states.ts";
import { rupeesInWords } from "@/lib/words.ts";
import { layoutOf, themeVars } from "@/lib/themes.ts";
import type { Business, Invoice } from "@/lib/types.ts";

const THANKS: Record<string, string> = {
  hotel: "Thank you for staying with us",
  resort: "Thank you for staying with us",
  agency: "Thank you for travelling with us",
  tour: "Thank you for travelling with us",
  cab: "Thank you for riding with us",
  other: "Thank you for your business",
};

/**
 * The A4 invoice in three designs: classic (boxed GST bill), executive (spacious) and
 * brand (colour header). The parts are shared, so every design shows the same figures,
 * prints and downloads the same way, and shows hotel, travel, cab or order details by business type.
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
  const dueLabel = inv.paid ? "Paid in full" : t.advance > 0 ? "Balance due" : "Amount due";
  const dueValue = inv.paid ? t.grandTotal : amountDue;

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
  const c = inv.customer;
  const hasBank = !!(biz.bankName || biz.accountNo || biz.upi);
  const bizName = biz.name || "Your business name";

  const logo = biz.logo ? (
    <div className="logo-box">
      <img src={biz.logo} alt="" />
    </div>
  ) : null;

  const bizBlock = (
    <div className="biz">
      <div className="bizname">{bizName}</div>
      {biz.tagline && <div className="tagline">{biz.tagline}</div>}
      <div className="baddr">
        {biz.address && <div className="pre">{biz.address}</div>}
        {biz.state && <div>State: {stateName(biz.state)} ({biz.state})</div>}
        {contact.length > 0 && <div>{contact.join("  ·  ")}</div>}
        {(biz.gstin || biz.pan) && (
          <div className="ids">{[biz.gstin && `GSTIN ${biz.gstin}`, biz.pan && `PAN ${biz.pan}`].filter(Boolean).join("   ")}</div>
        )}
        {biz.licence && <div>{biz.licence}</div>}
      </div>
    </div>
  );

  const customer = (
    <>
      <div className="lbl">Bill to</div>
      <div className="pname">{c.name || "Customer name"}</div>
      {c.company && <div>{c.company}</div>}
      {c.address && <div className="pre muted2">{c.address}</div>}
      {c.state && <div>State: {stateName(c.state)} ({c.state})</div>}
      {(c.phone || c.email) && <div>{[c.phone, c.email].filter(Boolean).join("  ·  ")}</div>}
      {c.gstin && <div className="ids">GSTIN {c.gstin}</div>}
      {c.pan && <div>PAN {c.pan}</div>}
    </>
  );

  const details =
    tb.det.length > 0 || tb.names.length > 0 ? (
      <>
        <div className="lbl">{tb.title}</div>
        {tb.det.length > 0 && (
          <dl className="kv">
            {tb.det.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {tb.names.length > 0 && (
          <div className="names">
            <span className="muted">{tb.namesLabel}: </span>
            {tb.names.join(", ")}
          </div>
        )}
      </>
    ) : null;

  const items = (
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
          {showGst && <th className="num">Amount</th>}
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
            {anySac && <td>{l.item.sac || "—"}</td>}
            <td className="num">
              {l.item.qty} {l.item.unit}
            </td>
            <td className="num">{inr(l.item.rate)}</td>
            {anyDiscount && <td className="num">{l.item.discount ? inr(l.item.discount) : ""}</td>}
            <td className="num">{inr(l.taxable)}</td>
            {showGst && <td className="num">{l.item.passThrough ? "—" : `${l.gstRate}%`}</td>}
            {showGst && <td className="num">{inr(l.total)}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );

  const sums = (
    <section className="sums">
      <div className="sums-left">
        {showGst && t.taxRows.length > 0 && (
          <table className="taxtable">
            <thead>
              <tr>
                <th>GST rate</th>
                <th className="num">Taxable</th>
                {t.interState ? (
                  <th className="num">IGST</th>
                ) : (
                  <>
                    <th className="num">CGST</th>
                    <th className="num">SGST/UTGST</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {t.taxRows.map((r) => (
                <tr key={r.rate}>
                  <td>{r.rate}%</td>
                  <td className="num">{inr(r.taxable)}</td>
                  {t.interState ? (
                    <td className="num">{inr(r.igst)}</td>
                  ) : (
                    <>
                      <td className="num">{inr(r.cgst)}</td>
                      <td className="num">{inr(r.sgst)}</td>
                    </>
                  )}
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
          <tr className="inv-total"><td>Total</td><td className="num">{inr(t.grandTotal)}</td></tr>
          {t.advance > 0 && <tr><td>Advance received</td><td className="num">− {inr(t.advance)}</td></tr>}
          {t.advance > 0 && <tr className="due"><td>Balance due</td><td className="num">{inr(t.balance)}</td></tr>}
        </tbody>
      </table>
    </section>
  );

  const notes = (
    <div className="notes">
      {hasPass && (
        <p>* Amounts marked * are collected on your behalf at actuals and paid to the airline, railway, hotel or other supplier as a pure agent. They are not part of our taxable value.</p>
      )}
      {t.tcs > 0 && (
        <p>TCS collected under section 394 of the Income-tax Act, 2025 on the sale of an overseas tour programme package{c.pan ? ` (customer PAN ${c.pan})` : ""}.</p>
      )}
      {inv.docType === "bos" && <p>Supplier is not charging GST on this bill of supply.</p>}
      {inv.docType === "proforma" && <p>This is a proforma invoice for confirmation and advance payment. A tax invoice will be issued on supply.</p>}
      {showGst && t.gst > 0 && !biz.gstin && <p className="warn no-print">Add your GSTIN in My business before charging GST.</p>}
      {inv.notes && <p className="pre usernote">{inv.notes}</p>}
    </div>
  );

  const foot = (
    <>
      <footer className="foot">
        <div className="bank">
          {hasBank && (
            <>
              <div className="lbl">Bank details</div>
              {biz.accountName && <div><span className="muted">Name</span>{biz.accountName}</div>}
              {biz.bankName && <div><span className="muted">Bank</span>{biz.bankName}</div>}
              {biz.accountNo && <div><span className="muted">A/c no.</span>{biz.accountNo}</div>}
              {biz.ifsc && <div><span className="muted">IFSC</span>{biz.ifsc}</div>}
              {biz.upi && <div><span className="muted">UPI</span>{biz.upi}</div>}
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
          <div className="for">For {bizName}</div>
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
      <div className="thanks">{THANKS[inv.bizType] ?? THANKS.other} · This is a computer generated invoice</div>
    </>
  );

  const dueDate = inv.dueDate ? fmtDate(inv.dueDate) : "On receipt";
  const pos = inv.placeOfSupply ? `${stateName(inv.placeOfSupply)} (${inv.placeOfSupply})` : "";
  const twoCol = (
    <section className="parties">
      <div className="party">{customer}</div>
      <div className="party">{details}</div>
    </section>
  );

  return (
    <div className={`sheet lay-${layout} biz-${inv.bizType}`} id="invoice-sheet" style={themeVars(biz.theme) as React.CSSProperties}>
      {inv.paid && <div className="paidstamp" aria-label="Paid">PAID</div>}

      {layout === "classic" && (
        <>
          <header className="hdr">
            <div className="hdr-biz">{logo}{bizBlock}</div>
            <div className="hdr-doc">
              <div className="doctitle">{title}</div>
              {inv.docType !== "proforma" && <div className="copy">Original for recipient</div>}
              {tb.eyebrow && <div className="kind">{tb.eyebrow}</div>}
            </div>
          </header>
          <section className="meta">
            <div><div className="lbl">Invoice no.</div><b>{inv.number}</b></div>
            <div><div className="lbl">Invoice date</div><b>{fmtDate(inv.date)}</b></div>
            <div><div className="lbl">Due date</div><b>{dueDate}</b></div>
            <div><div className="lbl">Place of supply</div><b>{pos || "—"}</b></div>
          </section>
          {twoCol}
          {items}
          {sums}
          {notes}
          {foot}
        </>
      )}

      {layout === "executive" && (
        <>
          <header className="hdr">
            <div className="hdr-biz">{logo}<div className="bizname">{bizName}</div></div>
            <div className="hno"><span>Invoice no.</span><b>{inv.number}</b></div>
          </header>
          <div className="doctitle">{title}</div>
          {tb.eyebrow && <div className="kind">{tb.eyebrow}</div>}
          <div className="hero">
            <em>{inr(dueValue)}</em> {inv.paid ? "paid in full" : inv.dueDate ? `due by ${fmtDate(inv.dueDate)}` : "due on receipt"}
          </div>
          <section className="cols">
            <div>{customer}</div>
            <div>{details}</div>
            <div>
              <div className="lbl">From</div>
              {bizBlock}
              <div className="lbl gap">Issued</div>
              <div>{fmtDate(inv.date)}{pos ? ` · ${pos}` : ""}</div>
            </div>
          </section>
          {items}
          {sums}
          {notes}
          {foot}
        </>
      )}

      {layout === "brand" && (
        <>
          <header className="hdr">
            <div className="hdr-biz">{logo}{bizBlock}</div>
            <div className="hdr-doc">
              <div className="doctitle">{title}</div>
              <div className="docno">{[tb.eyebrow, inv.number].filter(Boolean).join(" · ")}</div>
            </div>
          </header>
          <section className="strip">
            <div><div className="lbl">Invoice date</div><b>{fmtDate(inv.date)}</b></div>
            <div><div className="lbl">Due date</div><b>{dueDate}</b></div>
            {pos && <div><div className="lbl">Place of supply</div><b>{pos}</b></div>}
            <div className="amt"><div className="lbl">{dueLabel}</div><b>{inr(dueValue)}</b></div>
          </section>
          <div className="body">
            {twoCol}
            {items}
            {sums}
            {notes}
            {foot}
          </div>
        </>
      )}
    </div>
  );
}
