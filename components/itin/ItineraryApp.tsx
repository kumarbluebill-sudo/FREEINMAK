"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import SiteHeader, { Hero } from "@/components/SiteHeader";
import { duration, money, priceTotals } from "@/lib/itin/calc.ts";
import { newItinerary, uid } from "@/lib/itin/defaults.ts";
import { PAGE_W } from "@/lib/itin/docCss.ts";
import { loadAgency, loadDraft, loadList, nextNumber, saveAgency, saveDraft, saveList } from "@/lib/itin/storage.ts";
import type { Agency, Itinerary } from "@/lib/itin/types.ts";
import { DocStyles, Pages } from "./Doc";
import DownloadSheet from "./DownloadSheet";
import { AgencySection, DaysSection, LookSection, PolicySection, PriceSection, StaySection, TripSection } from "./Editor";

type Step = "trip" | "days" | "stay" | "price" | "policy" | "look" | "agency" | "saved";
const STEPS: [Step, string][] = [
  ["trip", "Trip"],
  ["days", "Day plan"],
  ["stay", "Hotels and travel"],
  ["price", "Price"],
  ["policy", "Inclusions"],
  ["look", "Look"],
  ["agency", "My agency"],
];

export default function ItineraryApp() {
  const [ready, setReady] = useState(false);
  const [agency, setAgency] = useState<Agency | null>(null);
  const [it, setIt] = useState<Itinerary | null>(null);
  const [list, setList] = useState<Itinerary[]>([]);
  const [step, setStep] = useState<Step>("trip");
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [sheet, setSheet] = useState(false);
  const [toast, setToast] = useState("");
  const [pendingDelete, setPendingDelete] = useState("");
  const [storageFull, setStorageFull] = useState(false);

  useEffect(() => {
    const { agency: a, fresh } = loadAgency();
    setAgency(a);
    setIt(loadDraft(a));
    setList(loadList());
    if (fresh && !a.name) setStep("trip");
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready && it) setStorageFull(!saveDraft(it));
  }, [it, ready]);
  useEffect(() => {
    if (ready && agency) setStorageFull((f) => !saveAgency(agency) || f);
  }, [agency, ready]);

  const flash = useCallback((m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(""), 2600);
  }, []);

  const set = useCallback((fn: (c: Itinerary) => Itinerary) => setIt((c) => (c ? fn(c) : c)), []);

  const save = () => {
    if (!it) return;
    const stamped = { ...it, updatedAt: Date.now() };
    const next = list.some((x) => x.id === it.id) ? list.map((x) => (x.id === it.id ? stamped : x)) : [...list, stamped];
    if (!saveList(next)) {
      flash("Browser storage is full. Delete an old itinerary or use smaller photos.");
      return;
    }
    setList(next);
    setIt(stamped);
    flash("Itinerary saved");
  };

  const startNew = () => {
    if (!agency) return;
    setIt(newItinerary(agency, nextNumber()));
    setStep("trip");
    setView("edit");
    flash("New itinerary started");
  };

  const copyOf = (src: Itinerary) => {
    setIt({
      ...structuredClone(src),
      id: uid(),
      ref: `TRIP-${String(nextNumber()).padStart(4, "0")}`,
      guestName: "",
      guestPhone: "",
      updatedAt: Date.now(),
      days: src.days.map((d) => ({ ...d, id: uid() })),
    });
    setStep("trip");
    flash("Copied. Change the guest and dates for the new trip.");
  };

  const remove = (target: Itinerary) => {
    if (pendingDelete !== target.id) {
      setPendingDelete(target.id);
      flash("Press Delete again to remove it");
      return;
    }
    const next = list.filter((x) => x.id !== target.id);
    saveList(next);
    setList(next);
    setPendingDelete("");
    flash("Itinerary deleted");
  };

  // Scale the A4 pages to the preview column.
  const wrapRef = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.6);
  const [docH, setDocH] = useState(1123);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setScale(Math.min(1, (el.clientWidth - 32) / PAGE_W));
      if (pagesRef.current) setDocH(pagesRef.current.offsetHeight);
    });
    ro.observe(el);
    if (pagesRef.current) ro.observe(pagesRef.current);
    return () => ro.disconnect();
  }, [ready, view]);

  const totals = useMemo(() => (it ? priceTotals(it) : null), [it]);
  const isSample = it?.ref === "SAMPLE";

  if (!ready || !it || !agency)
    return (
      <div className="mk-app">
        <SiteHeader active="itinerary" />
        <div className="grid place-items-center p-16 text-[#6b6253]">Opening the itinerary maker…</div>
      </div>
    );

  return (
    <div className="mk-app">
      <DocStyles />
      <SiteHeader active="itinerary" />
      <Hero
        badge="100% free, no sign-up"
        title="Free travel itinerary maker"
        accent="with your agency branding"
        text="Build a day-wise plan with hotels, travel and price, then download it as PDF, Word, image or a web page, or send a link and WhatsApp text."
      />

      <div className="no-print mk-bar">
        <div className="mk-bar-in">
          <div className="mr-auto min-w-0">
            <div className="mk-bar-title">{it.title || it.destination || "Untitled trip"}</div>
            <div className="text-[12px] text-[#6b6253] tabular-nums">
              {[duration(it.days.length), it.showPrices && totals && totals.total ? money(totals.total, it.currency) : ""].filter(Boolean).join(", ")}
            </div>
          </div>
          <div className="flex gap-1 lg:hidden" role="group" aria-label="View">
            <button className={`btn !min-h-9 ${view === "edit" ? "btn-ink" : ""}`} onClick={() => setView("edit")}>Edit</button>
            <button className={`btn !min-h-9 ${view === "preview" ? "btn-ink" : ""}`} onClick={() => setView("preview")}>Preview</button>
          </div>
          <button className="btn !min-h-9" onClick={startNew}>New</button>
          <button className="btn !min-h-9" onClick={() => { setStep("saved"); setView("edit"); }}>Saved ({list.length})</button>
          <button className="btn !min-h-9" onClick={save}>Save</button>
          <button className="btn btn-dark !min-h-9" onClick={() => setSheet(true)}>Download</button>
        </div>
      </div>

      <main className="mk-main">
        <div className={`no-print mk-editor ${view === "preview" ? "hidden lg:block" : ""}`}>
          {isSample && (
            <div className="mk-sample">
              <p>This is a sample trip so you can see the output. Change it, or start your own.</p>
              <button className="btn btn-dark !min-h-9" onClick={startNew}>Start my itinerary</button>
            </div>
          )}
          {storageFull && <p className="mk-note mb-3">Browser storage is full, so recent changes may not be kept. Use smaller photos or delete old itineraries.</p>}
          <nav className="mk-steps" aria-label="Itinerary sections">
            {STEPS.map(([k, label]) => (
              <button key={k} className="mk-step" aria-current={step === k ? "step" : undefined} onClick={() => setStep(k)}>
                {label}
              </button>
            ))}
          </nav>

          {step === "trip" && <TripSection it={it} set={set} />}
          {step === "days" && <DaysSection it={it} set={set} />}
          {step === "stay" && <StaySection it={it} set={set} />}
          {step === "price" && <PriceSection it={it} set={set} />}
          {step === "policy" && <PolicySection it={it} set={set} />}
          {step === "look" && <LookSection it={it} set={set} />}
          {step === "agency" && (
            <AgencySection
              a={agency}
              onChange={setAgency}
              onUseDefaults={() => {
                set((c) => ({ ...c, inclusions: agency.inclusions, exclusions: agency.exclusions, paymentTerms: agency.paymentTerms, cancellation: agency.cancellation, terms: agency.terms }));
                flash("Defaults copied into this itinerary");
              }}
            />
          )}
          {step === "saved" && (
            <SavedList list={list} open={(x) => { setIt(x); setStep("trip"); }} copy={copyOf} remove={remove} pendingDelete={pendingDelete} />
          )}

          {step !== "saved" && (
            <div className="flex justify-between mt-4">
              {(() => {
                const i = STEPS.findIndex(([k]) => k === step);
                return (
                  <>
                    <button className="btn" disabled={i <= 0} onClick={() => setStep(STEPS[Math.max(0, i - 1)][0])}>Back</button>
                    {i < STEPS.length - 1 ? (
                      <button className="btn btn-ink" onClick={() => setStep(STEPS[i + 1][0])}>Next: {STEPS[i + 1][1]}</button>
                    ) : (
                      <button className="btn btn-dark" onClick={() => setSheet(true)}>Download</button>
                    )}
                  </>
                );
              })()}
            </div>
          )}
        </div>

        <div ref={wrapRef} className={`mk-preview ${view === "edit" ? "hidden lg:block" : ""}`}>
          <div className="mk-preview-box" style={{ width: PAGE_W * scale, height: docH * scale }}>
            <div className="mk-preview-scale" style={{ transform: `scale(${scale})`, width: PAGE_W }}>
              <Pages it={it} a={agency} pagesRef={pagesRef} />
            </div>
          </div>
        </div>
      </main>

      <footer className="no-print mk-foot">
        <div className="mk-foot-in">
          <div>
            <h2>Your brand on every page</h2>
            <p>Logo, contact details and bank details print on the cover, page headers and price page.</p>
          </div>
          <div>
            <h2>Seven ways to send it</h2>
            <p>PDF, Word, image, web page, share link, WhatsApp text and print. Pick what your guest prefers.</p>
          </div>
          <div>
            <h2>Free and private</h2>
            <p>No sign-up. Your agency details and trips stay in this browser, on this device.</p>
          </div>
        </div>
        <p className="mk-foot-line">Free tools for travel businesses by <a href="https://www.mksolutionsind.com" target="_blank" rel="noopener">MK Solutions</a>, Coimbatore.</p>
      </footer>

      {sheet && <DownloadSheet it={it} a={agency} pagesRef={pagesRef} onClose={() => setSheet(false)} flash={flash} />}
      {toast && <div role="status" className="no-print mk-toast">{toast}</div>}
    </div>
  );
}

function SavedList({ list, open, copy, remove, pendingDelete }: {
  list: Itinerary[]; open: (x: Itinerary) => void; copy: (x: Itinerary) => void; remove: (x: Itinerary) => void; pendingDelete: string;
}) {
  if (!list.length) return <section className="card"><h3>Saved itineraries</h3><p className="text-[14px] text-[#6b6253]">Nothing saved yet. Press Save and the itinerary shows up here.</p></section>;
  return (
    <section className="card">
      <h3>Saved itineraries</h3>
      <p className="text-[13px] text-[#6b6253] mb-3">Kept in this browser only. Copy a trip to reuse it for the next guest.</p>
      <ul className="space-y-2">
        {[...list].sort((a, b) => b.updatedAt - a.updatedAt).map((x) => {
          const t = priceTotals(x);
          return (
            <li key={x.id} className="mk-row flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[180px]">
                <div className="font-semibold">{x.title || x.destination || "Untitled trip"}</div>
                <div className="text-[12px] text-[#6b6253]">{[x.ref, x.guestName, duration(x.days.length)].filter(Boolean).join(", ")}</div>
              </div>
              {x.showPrices && t.total > 0 && <div className="font-semibold tabular-nums">{money(t.total, x.currency)}</div>}
              <div className="flex gap-1">
                <button className="btn !min-h-9" onClick={() => open(x)}>Open</button>
                <button className="btn btn-ghost !min-h-9" onClick={() => copy(x)}>Copy</button>
                <button className="btn btn-ghost !min-h-9 text-[#a33a2f]" onClick={() => remove(x)}>{pendingDelete === x.id ? "Delete now" : "Delete"}</button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

