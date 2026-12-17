"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { calcInvoice, inr } from "@/lib/calc.ts";
import { uid } from "@/lib/presets.ts";
import {
  emptyBusiness, loadBusiness, loadDraft, loadInvoices, newInvoice,
  saveBusiness, saveDraft, saveInvoices, today,
} from "@/lib/storage.ts";
import type { Business, Invoice } from "@/lib/types.ts";
import BusinessForm from "./BusinessForm";
import InvoiceForm from "./InvoiceForm";
import InvoicePreview from "./InvoicePreview";
import SavedList from "./SavedList";

type Tab = "invoice" | "business" | "saved";
const SHEET_PX = 794; // 210mm at 96dpi

export default function App() {
  const [ready, setReady] = useState(false);
  const [biz, setBiz] = useState<Business>(emptyBusiness);
  const [inv, setInv] = useState<Invoice>(() => newInvoice(emptyBusiness()));
  const [list, setList] = useState<Invoice[]>([]);
  const [tab, setTab] = useState<Tab>("invoice");
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const [toast, setToast] = useState("");
  const [pendingDelete, setPendingDelete] = useState("");

  // Load saved data once in the browser.
  useEffect(() => {
    const b = loadBusiness();
    setBiz(b);
    setList(loadInvoices());
    setInv(loadDraft() ?? newInvoice(b));
    if (!b.name) setTab("business");
    setReady(true);
  }, []);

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

  const downloadPdf = () => {
    const prev = document.title;
    document.title = [inv.number, inv.customer.name].filter(Boolean).join(" ") || "invoice";
    try {
      window.print();
    } catch {
      flash("Printing is blocked here. Open the tool in its own tab.");
    }
    document.title = prev;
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

  return (
    <div className="min-h-screen flex flex-col">
      <header className="no-print bg-[#b8f5d0] border-b border-[#0b1517]/10">
        <div className="max-w-[1500px] mx-auto px-4 py-3 flex flex-wrap items-center gap-3">
          <div className="mr-auto">
            <h1 className="font-display text-[22px] sm:text-[26px] font-bold leading-[1.05]">Free travel invoice maker</h1>
            <p className="text-[13px] text-[#0b1517]/75">GST invoices for travel agents, tour operators and hotels in India.</p>
          </div>
          <nav className="flex gap-1 bg-white/70 rounded-full p-1" aria-label="Sections">
            {([["invoice", "Invoice"], ["business", "My business"], ["saved", `Saved (${list.length})`]] as [Tab, string][]).map(([k, label]) => (
              <button
                key={k}
                className={`btn !min-h-9 ${tab === k ? "btn-dark" : "btn-ghost"}`}
                aria-current={tab === k ? "page" : undefined}
                onClick={() => setTab(k)}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <div className="no-print sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-[#dfe5e3]">
        <div className="max-w-[1500px] mx-auto px-4 py-2 flex flex-wrap items-center gap-2">
          <span className="text-sm text-[#4a5a5d] mr-auto tabular-nums">
            {inv.number} · <b className="text-[#0b1517]">{inr(total)}</b>
          </span>
          <div className="flex gap-1 lg:hidden">
            <button className={`btn !min-h-9 ${mobileView === "edit" ? "btn-dark" : ""}`} onClick={() => { setMobileView("edit"); setTab("invoice"); }}>Edit</button>
            <button className={`btn !min-h-9 ${mobileView === "preview" ? "btn-dark" : ""}`} onClick={() => setMobileView("preview")}>Preview</button>
          </div>
          <button className="btn !min-h-9" onClick={startNew}>New</button>
          <button className="btn !min-h-9" onClick={() => duplicate(inv)}>Copy</button>
          <button className="btn !min-h-9" onClick={save}>Save</button>
          <button className="btn btn-dark !min-h-9" onClick={downloadPdf}>Download PDF</button>
        </div>
      </div>

      {!ready ? (
        <div className="no-print flex-1 grid place-items-center p-10 text-[#4a5a5d]">Loading your invoice…</div>
      ) : (
      <main className="flex-1 max-w-[1500px] w-full mx-auto lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-0">
        <div className={`no-print p-4 lg:max-h-[calc(100vh-130px)] lg:overflow-y-auto ${mobileView === "preview" ? "hidden lg:block" : ""}`}>
          {tab === "invoice" && <InvoiceForm inv={inv} biz={biz} onChange={setInv} />}
          {tab === "business" && <BusinessForm biz={biz} onChange={setBiz} />}
          {tab === "saved" && (
            <SavedList
              list={list}
              biz={biz}
              onOpen={(i) => { setInv(i); setTab("invoice"); }}
              onDuplicate={duplicate}
              onDelete={remove}
            />
          )}
        </div>
        <div
          ref={wrapRef}
          className={`preview-wrap preview-pane bg-[#eef2f1] p-4 lg:max-h-[calc(100vh-130px)] ${mobileView === "edit" ? "hidden lg:block" : ""}`}
        >
          <div style={{ height: sheetH * scale, width: SHEET_PX * scale }} className="preview-scale-box mx-auto">
            <div ref={sheetRef} className="preview-scale" style={{ transform: `scale(${scale})`, width: SHEET_PX }}>
              <InvoicePreview inv={inv} biz={biz} />
            </div>
          </div>
          <p className="no-print text-xs text-[#4a5a5d] text-center mt-3">
            Download PDF opens your print window. Choose “Save as PDF” as the printer.
          </p>
        </div>
      </main>
      )}

      <footer className="no-print border-t border-[#dfe5e3] bg-[#0b1517] text-white">
        <div className="max-w-[1500px] mx-auto px-4 py-8 grid gap-6 md:grid-cols-3 text-sm">
          <div>
            <h2 className="font-display text-lg font-bold mb-2">Made for travel billing</h2>
            <p className="text-white/75">Tour packages per pax, hotel room-nights, flight and rail fares as pass-through, transfers, visa and insurance, all on one invoice.</p>
          </div>
          <div>
            <h2 className="font-display text-lg font-bold mb-2">GST handled</h2>
            <p className="text-white/75">CGST and SGST or IGST from the place of supply. Hotel rooms switch between 5% and 18% at a ₹7,500 tariff. TCS on overseas packages.</p>
          </div>
          <div>
            <h2 className="font-display text-lg font-bold mb-2">Free and private</h2>
            <p className="text-white/75">No sign-up. Your business details and invoices stay in your own browser. Rates are defaults, so check them with your tax adviser.</p>
          </div>
        </div>
      </footer>

      {toast && (
        <div role="status" className="no-print fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#0b1517] text-white text-sm rounded-full px-4 py-2 shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
