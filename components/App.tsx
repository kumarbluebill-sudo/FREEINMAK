"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { calcInvoice, inr } from "@/lib/calc.ts";
import { uid } from "@/lib/presets.ts";
import {
  emptyBusiness, loadBusiness, loadDraft, loadInvoices, newInvoice,
  saveBusiness, saveDraft, saveInvoices, setStorageOwner, today,
} from "@/lib/storage.ts";
import type { Business, Invoice } from "@/lib/types.ts";
import BusinessForm from "./BusinessForm";
import InvoiceForm from "./InvoiceForm";
import InvoicePreview from "./InvoicePreview";
import SavedList from "./SavedList";
import DownloadSheet from "./DownloadSheet";
import DesignPicker from "./DesignPicker";
import type { Account } from "./AuthGate";
import type { FormPart } from "./InvoiceForm";

type Tab = "business" | FormPart | "design" | "saved";
const TABS: [Tab, string][] = [
  ["business", "My business"],
  ["invoice", "Invoice"],
  ["customer", "Customer"],
  ["charges", "Charges"],
  ["payment", "Payment"],
  ["design", "Design"],
  ["saved", "Saved"],
];
const isFormPart = (t: Tab): t is FormPart => t === "invoice" || t === "customer" || t === "charges" || t === "payment";
const SHEET_PX = 794; // 210mm at 96dpi

export default function App({ account, onSignOut }: { account: Account; onSignOut: () => void }) {
  const [ready, setReady] = useState(false);
  const [biz, setBiz] = useState<Business>(emptyBusiness);
  const [inv, setInv] = useState<Invoice>(() => newInvoice(emptyBusiness()));
  const [list, setList] = useState<Invoice[]>([]);
  const [tab, setTab] = useState<Tab>("invoice");
  const [sheet, setSheet] = useState(false);
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const [toast, setToast] = useState("");
  const [pendingDelete, setPendingDelete] = useState("");

  // Load saved data once in the browser.
  useEffect(() => {
    setStorageOwner(account.id);
    const loaded = loadBusiness();
    const b = {
      ...loaded,
      name: loaded.name || account.business,
      phone: loaded.phone || account.phone,
      email: loaded.email || account.email,
    };
    setBiz(b);
    setList(loadInvoices());
    setInv(loadDraft() ?? newInvoice(b));
    if (!b.name) setTab("business");
    setReady(true);
  }, [account.id, account.business, account.phone, account.email]);

  // Changing the business type in My business also switches the open invoice.
  const updateBiz = (next: Business) => {
    if (next.bizType !== biz.bizType) setInv((cur) => ({ ...cur, bizType: next.bizType }));
    setBiz(next);
  };

  useEffect(() => { if (ready) saveDraft(inv); }, [inv, ready]);
  useEffect(() => { if (ready) saveBusiness(biz); }, [biz, ready]);

  // Once a GSTIN is added, an unsaved bill of supply becomes a tax invoice.
  const hasGstin = !!biz.gstin;
  useEffect(() => {
    if (ready && hasGstin) setInv((cur) => (cur.docType === "bos" ? { ...cur, docType: "tax" } : cur));
  }, [hasGstin, ready]);

  const flash = (m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(""), 2200);
  };

  const save = useCallback(() => {
    const stamped = { ...inv, updatedAt: Date.now() };
    const exists = list.some((x) => x.id === inv.id);
    const next = exists ? list.map((x) => (x.id === inv.id ? stamped : x)) : [...list, stamped];
    setList(next);
    saveInvoices(next);
    setInv(stamped);
    if (!exists && inv.number === `${biz.invoicePrefix}${String(biz.nextNumber).padStart(4, "0")}`) {
      setBiz({ ...biz, nextNumber: biz.nextNumber + 1 });
    }
    flash("Invoice saved");
  }, [inv, list, biz]);

  const startNew = () => {
    setInv(newInvoice(biz));
    setTab("invoice");
    setMobileView("edit");
  };

  const duplicate = (src: Invoice) => {
    const copy: Invoice = {
      ...structuredClone(src),
      id: uid(),
      number: `${biz.invoicePrefix}${String(biz.nextNumber).padStart(4, "0")}`,
      date: today(),
      updatedAt: Date.now(),
      items: src.items.map((i) => ({ ...i, id: uid() })),
    };
    setInv(copy);
    setTab("invoice");
    flash("Copied into a new invoice");
  };

  const remove = (target: Invoice) => {
    if (pendingDelete !== target.id) {
      setPendingDelete(target.id);
      flash("Press Delete again to remove it");
      return;
    }
    const next = list.filter((x) => x.id !== target.id);
    setList(next);
    saveInvoices(next);
    setPendingDelete("");
    flash("Invoice deleted");
  };

  // Scale the A4 sheet to fit the preview column.
  const wrapRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [sheetH, setSheetH] = useState(1123);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth - 32;
      setScale(Math.min(1, w / SHEET_PX));
      if (sheetRef.current) setSheetH(sheetRef.current.offsetHeight);
    });
    ro.observe(el);
    if (sheetRef.current) ro.observe(sheetRef.current);
    return () => ro.disconnect();
  }, [ready]);

  const total = calcInvoice(inv, biz.state).grandTotal;

  const Icon = ({ d }: { d: string }) => (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
  );

  return (
    <div className="mk-app" data-mv={mobileView}>
      <header className="no-print topbar">
        <div className="brand">
          <span className="mklogo" role="img" aria-label="MK Solutions logo" />
          <span className="brandtxt">MK Invoice Maker <small>Free tool by MK Solutions</small></span>
        </div>
        <div className="actions">
          <div className="who" aria-live="polite">
            <b>{inv.number}</b>
            <span>{inr(total)}</span>
          </div>
          <button type="button" className="ghost" onClick={startNew}>New invoice</button>
          <button type="button" className="ghost hide-sm" onClick={() => duplicate(inv)}>Copy</button>
          <button type="button" className="hide-sm" onClick={save}>Save invoice</button>
          <button type="button" className="primary hide-sm" onClick={() => setSheet(true)}>Download</button>
          <button type="button" className="ghost hide-sm acct" onClick={onSignOut} title={account.email}>Sign out</button>
        </div>
      </header>

      {!ready ? (
        <div className="no-print loading">Loading your invoice…</div>
      ) : (
        <div className="app">
          <aside className="no-print editor">
            <div className="tabs" role="tablist" aria-label="Invoice sections">
              {TABS.map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  className="tab"
                  aria-selected={tab === k}
                  onClick={() => { setTab(k); setMobileView("edit"); }}
                >
                  {k === "saved" ? `${label} (${list.length})` : label}
                </button>
              ))}
            </div>
            <div className="pane" key={tab}>
              {isFormPart(tab) && <InvoiceForm inv={inv} biz={biz} onChange={setInv} only={tab} />}
              {tab === "business" && <BusinessForm biz={biz} onChange={updateBiz} />}
              {tab === "business" && (
                <section className="card acctcard">
                  <div className="cardhead"><b>Your account</b></div>
                  <div className="row between">
                    <span className="hint">{account.name ? `${account.name} · ` : ""}{account.email}</span>
                    <button type="button" className="ghost" onClick={onSignOut}>Sign out</button>
                  </div>
                </section>
              )}
              {tab === "design" && (
                <DesignPicker
                  layout={biz.layout}
                  theme={biz.theme}
                  onLayout={(layout) => setBiz({ ...biz, layout })}
                  onTheme={(theme) => setBiz({ ...biz, theme })}
                />
              )}
              {tab === "saved" && (
                <SavedList
                  list={list}
                  biz={biz}
                  onOpen={(i) => { setInv(i); setTab("invoice"); }}
                  onDuplicate={duplicate}
                  onDelete={remove}
                />
              )}
              <div className="pane-nav">
                {(() => {
                  const i = TABS.findIndex(([k]) => k === tab);
                  const next = TABS[i + 1];
                  return next && next[0] !== "saved" ? (
                    <button type="button" onClick={() => setTab(next[0])}>Next: {next[1]}</button>
                  ) : (
                    <button type="button" className="primary" onClick={() => setSheet(true)}>Download</button>
                  );
                })()}
              </div>
            </div>
          </aside>
          <main ref={wrapRef} className="viewer preview-wrap preview-pane">
            <div className="pagelabel no-print">Page 1 · {inv.docType === "bos" ? "Bill of supply" : inv.docType === "proforma" ? "Proforma invoice" : "Tax invoice"}</div>
            <div style={{ height: sheetH * scale, width: SHEET_PX * scale }} className="preview-scale-box mx-auto">
              <div ref={sheetRef} className="preview-scale" style={{ transform: `scale(${scale})`, width: SHEET_PX }}>
                <InvoicePreview inv={inv} biz={biz} />
              </div>
            </div>
          </main>
        </div>
      )}

      <section className="no-print about" aria-label="About MK Invoice Maker">
        <div className="about-in">
          <span className="free">100% free for travel and small businesses</span>
          <h1>GST invoices for travel <span className="grad">in minutes</span></h1>
          <p className="sub">A free tool for travel agents, tour operators, hotels, resorts and other small businesses. Add your logo, signature and business details once, fill in the booking, and send a clean invoice in the format your customer wants.</p>
          <ul className="feat">
            <li><Icon d="M3 4h18v16H3zM7 9h6M7 13h10M7 17h4" /><span><b>Your brand on every invoice</b>Logo, signature, GSTIN, PAN, bank details and UPI QR</span></li>
            <li><Icon d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" /><span><b>GST worked out</b>CGST and SGST or IGST, hotel 5% or 18%, TCS on overseas tours</span></li>
            <li><Icon d="M12 3v12M7 10l5 5 5-5M5 21h14" /><span><b>Seven ways to send</b>PDF, Word, image, Excel sheet, WhatsApp text and print</span></li>
            <li><Icon d="M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M3 12h18" /><span><b>Professional GST invoice, 13 colours</b>Classic GST design, plus Executive and Brand header. Hotels, travel agents and cab operators each get their own details on the invoice</span></li>
            <li><Icon d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6" /><span><b>Saved in your browser</b>Copy any invoice for the next booking, mark paid</span></li>
            <li><Icon d="M7 2h10v20H7zM11 18h2" /><span><b>Phone and laptop</b>On phones, switch between Edit and Preview</span></li>
          </ul>
          <p className="about-foot">Free account, nothing to install. Your invoices stay in this browser. Tax rates are defaults, so check them with your tax adviser. Made by <a href="https://www.mksolutionsind.com" target="_blank" rel="noopener">MK Solutions</a>, who also make the free <a href="https://www.mksolutionsind.com/free-itinerary-maker" target="_blank" rel="noopener">MK Itinerary Maker</a>. · <a href="/free-invoice-maker/admin">Admin login</a></p>
        </div>
      </section>

      <nav className="no-print mbar" aria-label="Quick actions">
        <button type="button" aria-pressed={mobileView === "edit"} onClick={() => setMobileView("edit")}><Icon d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" />Edit</button>
        <button type="button" aria-pressed={mobileView === "preview"} onClick={() => setMobileView("preview")}><Icon d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6" />Preview</button>
        <button type="button" onClick={save}><Icon d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6" />Save</button>
        <button type="button" className="primary" onClick={() => setSheet(true)}><Icon d="M12 3v12M7 10l5 5 5-5M5 21h14" />Download</button>
      </nav>

      {sheet && <DownloadSheet inv={inv} biz={biz} sheetRef={sheetRef} onClose={() => setSheet(false)} flash={flash} />}
      {toast && <div role="status" className="no-print toast">{toast}</div>}
    </div>
  );
}
