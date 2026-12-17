"use client";
import { Fragment, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  MEAL_PLAN_LABEL, MODE_LABEL, UNIT_LABEL, dayDate, duration, fmtDate, lineTotal, lines, money,
  priceTotals, route, travellers, tripDates,
} from "@/lib/itin/calc.ts";
import { CONTENT_H, DOC_CSS } from "@/lib/itin/docCss.ts";
import { themeVars } from "@/lib/itin/themes.ts";
import type { Agency, Itinerary } from "@/lib/itin/types.ts";

type Block = { key: string; heading?: boolean; newPage?: boolean; node: ReactNode };

export function DocStyles() {
  return <style dangerouslySetInnerHTML={{ __html: DOC_CSS }} />;
}

/** Topographic lines drawn over the cover when there is no photo. */
function Contours() {
  const rings = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  return (
    <svg className="it-contours" viewBox="0 0 794 610" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {rings.map((i) => {
        const r = 60 + i * 46;
        const cx = 610, cy = 170;
        const wob = 10 + i * 3;
        const d = `M ${cx - r} ${cy} C ${cx - r} ${cy - r * 0.62 - wob}, ${cx - r * 0.35} ${cy - r - wob}, ${cx + r * 0.1} ${cy - r * 0.92}
          S ${cx + r + wob} ${cy - r * 0.35}, ${cx + r * 0.96} ${cy + r * 0.12}
          S ${cx + r * 0.42} ${cy + r + wob}, ${cx - r * 0.12} ${cy + r * 0.9}
          S ${cx - r - wob * 0.6} ${cy + r * 0.4}, ${cx - r} ${cy} Z`;
        return <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth={i % 3 === 0 ? 1.5 : 0.8} />;
      })}
    </svg>
  );
}

function Cover({ it, a, flow }: { it: Itinerary; a: Agency; flow?: boolean }) {
  const { start, end } = tripDates(it);
  const r = route(it);
  const dates = start ? `${fmtDate(start)}${end && end !== start ? ` to ${fmtDate(end)}` : ""}` : "";
  return (
    <>
      <div className="it-band">
        {it.coverPhoto ? <img className="it-cover-photo" src={it.coverPhoto} alt="" /> : <Contours />}
        {it.coverPhoto && <div className="it-shade" />}
        <div className="it-band-top">
          {(a.logo || a.name) && (
            <div className="it-logo-chip">
              {a.logo && <img src={a.logo} alt={a.name || "Logo"} />}
              {a.name && !a.logo && <b>{a.name}</b>}
            </div>
          )}
          {it.ref && <div className="it-ref">Quote {it.ref}</div>}
        </div>
        <div className="it-band-text">
          {it.guestName && <p className="it-for">Prepared for {it.guestName}</p>}
          <h1 className="it-title">{it.title || it.destination || "Your holiday"}</h1>
          {it.days.length > 0 && <p className="it-sub">{[it.destination && it.title ? it.destination : "", duration(it.days.length)].filter(Boolean).join(", ")}</p>}
        </div>
      </div>
      <div className="it-cover-body">
        <dl className="it-facts">
          <div className="it-fact"><dt>Travel dates</dt><dd>{dates || "To be fixed"}</dd></div>
          <div className="it-fact"><dt>Duration</dt><dd>{duration(it.days.length) || "-"}</dd></div>
          <div className="it-fact"><dt>Travellers</dt><dd>{travellers(it) || "-"}</dd></div>
          <div className="it-fact"><dt>{it.rooms ? "Rooms" : "Destination"}</dt><dd>{it.rooms ? `${it.rooms} room${it.rooms === 1 ? "" : "s"}` : it.destination || "-"}</dd></div>
        </dl>
        {r.length > 1 && (
          <div className="it-route" aria-label="Route">
            {r.map((p, i) => <span className="it-stop" key={i}><i />{p}</span>)}
          </div>
        )}
        {it.intro.trim() && <p className="it-intro">{it.intro.trim()}</p>}
      </div>
      {!flow && (
        <div className="it-cover-foot">
          <div>
            <b>{a.name || "Your travel company"}</b>
            {a.tagline && <span>{a.tagline}</span>}
          </div>
          <div style={{ textAlign: "right" }}>
            {[a.phone, a.email, a.website].filter(Boolean).map((x, i) => <div key={i}>{x}</div>)}
          </div>
        </div>
      )}
    </>
  );
}

function H2({ title, note }: { title: string; note?: string }) {
  return (
    <div className="it-h2">
      <h2>{title}</h2>
      {note && <p>{note}</p>}
    </div>
  );
}

export function buildBlocks(it: Itinerary, a: Agency): Block[] {
  const b: Block[] = [];
  const hotels = it.hotels.filter((h) => h.name || h.city);
  const transfers = it.transfers.filter((t) => t.from || t.to || t.details);

  if (hotels.length || transfers.length) {
    b.push({ key: "h-stay", heading: true, node: <H2 title="Stay and travel" note={travellers(it) ? `For ${travellers(it)}` : undefined} /> });
    if (hotels.length)
      b.push({
        key: "hotels",
        node: (
          <table className="it-table">
            <thead><tr><th>City</th><th>Hotel</th><th>Room and meals</th><th className="num">Nights</th></tr></thead>
            <tbody>
              {hotels.map((h) => (
                <tr key={h.id}>
                  <td><b>{h.city}</b></td>
                  <td>{h.name}{h.category && <small>{h.category}</small>}</td>
                  <td>{h.roomType}{h.mealPlan && <small>{MEAL_PLAN_LABEL[h.mealPlan]}</small>}</td>
                  <td className="num">{h.nights}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ),
      });
    if (transfers.length)
      b.push({
        key: "transfers",
        node: (
          <table className="it-table">
            <thead><tr><th>Travel</th><th>From and to</th><th className="it-hide-sm">Date</th><th>Details</th></tr></thead>
            <tbody>
              {transfers.map((t) => (
                <tr key={t.id}>
                  <td><b>{MODE_LABEL[t.mode]}</b></td>
                  <td>{[t.from, t.to].filter(Boolean).join(" to ")}</td>
                  <td className="it-hide-sm">{fmtDate(t.date)}</td>
                  <td>{t.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ),
      });
  }

  if (it.days.length) {
    b.push({ key: "h-days", heading: true, newPage: b.length > 0, node: <H2 title="Day-wise plan" note={duration(it.days.length)} /> });
    it.days.forEach((d, i) => {
      const date = dayDate(it, i);
      const m = [d.breakfast && "Breakfast", d.lunch && "Lunch", d.dinner && "Dinner"].filter(Boolean).join(", ");
      b.push({
        key: `day-${d.id}`,
        node: (
          <div className={`it-day${d.photo ? " has-photo" : ""}${i === it.days.length - 1 ? " last" : ""}`}>
            <div className="it-dnum"><small>Day</small><b>{i + 1}</b></div>
            <div>
              {date && <div className="it-ddate">{fmtDate(date, true)}</div>}
              <h3>{d.title || (d.overnight ? `In ${d.overnight}` : `Day ${i + 1}`)}</h3>
              {d.details.trim() && <p>{d.details.trim()}</p>}
              <div className="it-dmeta">
                <span className="it-tag"><em>Meals</em>{m || "None included"}</span>
                {d.overnight && <span className="it-tag"><em>Overnight</em>{d.overnight}</span>}
              </div>
            </div>
            {d.photo && <img className="it-dphoto" src={d.photo} alt="" />}
          </div>
        ),
      });
    });
  }

  const priced = it.prices.filter((p) => p.label || p.rate);
  if (it.showPrices && priced.length) {
    const t = priceTotals(it);
    b.push({ key: "h-price", heading: true, node: <H2 title="Package price" note={it.currency !== "INR" ? `All prices in ${it.currency}` : undefined} /> });
    b.push({
      key: "price",
      node: (
        <div>
          <table className="it-table">
            <thead><tr><th>Item</th><th className="num">Rate</th><th className="num">Qty</th><th className="num">Amount</th></tr></thead>
            <tbody>
              {priced.map((p) => (
                <tr key={p.id}>
                  <td><b>{p.label || "Item"}</b></td>
                  <td className="num">{money(p.rate, it.currency)}<small>{UNIT_LABEL[p.unit]}</small></td>
                  <td className="num">{p.qty}</td>
                  <td className="num">{money(lineTotal(p), it.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="it-totals">
            <div><span>Subtotal</span><span>{money(t.subtotal, it.currency)}</span></div>
            {t.discount > 0 && <div><span>Discount</span><span>-{money(t.discount, it.currency)}</span></div>}
            {t.tax > 0 && <div><span>{it.taxLabel || "Tax"} ({it.taxRate}%)</span><span>{money(t.tax, it.currency)}</span></div>}
            <div className="grand"><span>Total</span><span>{money(t.total, it.currency)}</span></div>
            {it.showPerPerson && t.heads > 1 && <div className="pp"><span>Per person ({t.heads} travellers)</span><span>{money(t.perPerson, it.currency)}</span></div>}
          </div>
          {it.validUntil && <p className="it-valid">This price is valid until {fmtDate(it.validUntil)}.</p>}
        </div>
      ),
    });
  }

  const inc = lines(it.inclusions);
  const exc = lines(it.exclusions);
  if (inc.length || exc.length) {
    b.push({ key: "h-inc", heading: true, node: <H2 title="What the package covers" /> });
    b.push({
      key: "incexc",
      node: (
        <div className="it-two">
          {inc.length > 0 && <div><div className="it-sub-h">Included</div><ul className="it-list yes">{inc.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
          {exc.length > 0 && <div><div className="it-sub-h">Not included</div><ul className="it-list no">{exc.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
        </div>
      ),
    });
  }

  const pol: [string, string, string][] = [
    ["pay", "Payment terms", it.paymentTerms],
    ["cancel", "Cancellation policy", it.cancellation],
    ["terms", "Terms and conditions", it.terms],
    ["notes", "Notes", it.notes],
  ];
  const pols = pol.filter(([, , v]) => v.trim());
  if (pols.length) {
    b.push({ key: "h-pol", heading: true, node: <H2 title="Good to know" /> });
    for (const [k, title, v] of pols) {
      const ls = lines(v);
      b.push({
        key: `pol-${k}`,
        node: (
          <div className="it-policy">
            <div className="it-sub-h">{title}</div>
            {ls.length > 1 ? <ul className="it-list plain">{ls.map((x, i) => <li key={i}>{x}</li>)}</ul> : <p>{v.trim()}</p>}
          </div>
        ),
      });
    }
  }

  const bank = [["Bank", a.bankName], ["Account name", a.accountName], ["Account no.", a.accountNo], ["IFSC", a.ifsc], ["UPI", a.upi]].filter(([, v]) => v);
  const contact = [["Phone", a.phone], ["WhatsApp", a.whatsapp], ["Email", a.email], ["Website", a.website], ["GSTIN", a.gstin]].filter(([, v]) => v);
  if (bank.length || contact.length || a.name) {
    b.push({
      key: "close",
      node: (
        <div className="it-close">
          <div>
            <h4>{a.name || "Contact us"}</h4>
            {a.address && <p style={{ whiteSpace: "pre-line", marginBottom: 8 }}>{a.address}</p>}
            <dl>{contact.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}</dl>
            <p className="it-thanks">Thank you for choosing us.</p>
          </div>
          {bank.length > 0 && it.showPrices ? (
            <div>
              <h4>Pay to</h4>
              <dl>{bank.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}</dl>
            </div>
          ) : <div />}
        </div>
      ),
    });
  }
  return b;
}

function pack(blocks: Block[], heights: number[]): number[][] {
  const pages: number[][] = [[]];
  let used = 0;
  blocks.forEach((b, i) => {
    const h = heights[i] ?? 0;
    const cur = pages[pages.length - 1];
    const nextH = b.heading ? (heights[i + 1] ?? 0) : 0;
    const needNew = cur.length > 0 && (b.newPage || used + h + nextH > CONTENT_H || used + h > CONTENT_H);
    // A new section starts on a fresh page only if the current page is past half full.
    const soft = b.newPage && used < CONTENT_H * 0.5 && used + h + nextH <= CONTENT_H;
    if (needNew && !soft) {
      pages.push([i]);
      used = h;
    } else {
      cur.push(i);
      used += h;
    }
  });
  return pages.filter((p) => p.length);
}

function PageHead({ it, a }: { it: Itinerary; a: Agency }) {
  return (
    <div className="it-head">
      <div className="it-brand">
        {a.logo && <img src={a.logo} alt="" />}
        {a.name && <b>{a.name}</b>}
      </div>
      <div className="it-head-trip">{[it.title || it.destination, it.guestName].filter(Boolean).join(", ")}</div>
    </div>
  );
}

function PageFoot({ a, n, total }: { a: Agency; n: number; total: number }) {
  return (
    <div className="it-foot">
      <div>{[a.phone, a.email, a.website].filter(Boolean).map((x, i) => <span key={i}>{x}</span>)}</div>
      <div>Page {n} of {total}</div>
    </div>
  );
}

/** A4 pages, used for the preview, PDF, image and print. */
export function Pages({ it, a, pagesRef }: { it: Itinerary; a: Agency; pagesRef?: React.Ref<HTMLDivElement> }) {
  const blocks = useMemo(() => buildBlocks(it, a), [it, a]);
  const measureRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<number[][]>([]);
  const [fontsTick, setFontsTick] = useState(0);

  // Measure again once fonts load, and when a hidden preview becomes visible.
  useLayoutEffect(() => {
    let alive = true;
    document.fonts?.ready.then(() => alive && setFontsTick((n) => n + 1));
    const el = measureRef.current;
    let lastW = el?.offsetWidth ?? 0;
    const ro = el ? new ResizeObserver(() => {
      if (el.offsetWidth !== lastW) { lastW = el.offsetWidth; setFontsTick((n) => n + 1); }
    }) : null;
    if (el) ro?.observe(el);
    return () => { alive = false; ro?.disconnect(); };
  }, []);

  useLayoutEffect(() => {
    const el = measureRef.current;
    if (!el) return;
    // offsetHeight ignores the preview's scale transform.
    const hs = Array.from(el.children).map((c) => (c as HTMLElement).offsetHeight);
    if (!el.offsetWidth) return; // hidden; measure when shown
    const next = pack(blocks, hs);
    setLayout((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, [blocks, fontsTick]);

  const style = themeVars(it.theme) as CSSProperties;
  const total = 1 + layout.length;
  return (
    <div className="it-doc" style={style}>
      <div ref={measureRef} aria-hidden="true" style={{ position: "absolute", left: -20000, top: 0, width: 690, visibility: "hidden" }}>
        {blocks.map((b) => <div className="it-block" key={b.key}>{b.node}</div>)}
      </div>
      <div ref={pagesRef}>
        <section className="it-page it-cover"><Cover it={it} a={a} /></section>
        {layout.map((idx, p) => (
          <section className="it-page" key={p}>
            <PageHead it={it} a={a} />
            <div className="it-body">
              {idx.map((i) => blocks[i] && <div className="it-block" key={blocks[i].key}>{blocks[i].node}</div>)}
            </div>
            <PageFoot a={a} n={p + 2} total={total} />
          </section>
        ))}
      </div>
    </div>
  );
}

/** One long, phone-friendly page, used for the share link and the HTML file. */
export function Flow({ it, a }: { it: Itinerary; a: Agency }) {
  const blocks = buildBlocks(it, a);
  return (
    <div className="it-doc" style={themeVars(it.theme) as CSSProperties}>
      <article className="it-flow">
        <Cover it={it} a={a} flow />
        <div className="it-sections">
          {blocks.map((b) => <div className="it-block" key={b.key}>{b.node}</div>)}
        </div>
        <footer className="it-foot-web">
          {[a.name, a.phone, a.email, a.website].filter(Boolean).map((x, i) => <span key={i}>{x}</span>)}
        </footer>
      </article>
    </div>
  );
}
