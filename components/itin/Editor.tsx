"use client";
import { useState } from "react";
import { Area, Check, Num, Select, Text } from "@/components/ui";
import { CURRENCIES, MEAL_PLAN_LABEL, MODE_LABEL, UNIT_LABEL, dayDate, duration, fmtDate, lineTotal, money, priceTotals } from "@/lib/itin/calc.ts";
import { newDay, newHotel, newPrice, newTransfer, uid } from "@/lib/itin/defaults.ts";
import { shrinkImage } from "@/lib/itin/image.ts";
import { THEMES } from "@/lib/itin/themes.ts";
import type { Agency, Itinerary, MealPlan, PriceUnit, ThemeKey, TransportMode } from "@/lib/itin/types.ts";

type SetIt = (fn: (cur: Itinerary) => Itinerary) => void;

function move<T>(arr: T[], i: number, by: number): T[] {
  const j = i + by;
  if (j < 0 || j >= arr.length) return arr;
  const out = [...arr];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

function PhotoPick({ label, value, onChange, maxSide = 1400 }: { label: string; value: string; onChange: (v: string) => void; maxSide?: number }) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="field">
      <span>{label}</span>
      {value ? (
        <div className="mk-photo">
          <img src={value} alt="" />
          <button type="button" className="btn !min-h-8 !text-[13px]" onClick={() => onChange("")}>Remove</button>
        </div>
      ) : (
        <label className="mk-drop">
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              setErr("");
              setBusy(true);
              try {
                onChange(await shrinkImage(f, maxSide));
              } catch (x) {
                setErr((x as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          />
          {busy ? "Adding photo…" : "Choose a photo"}
        </label>
      )}
      {err && <span className="text-[#a33a2f]">{err}</span>}
    </div>
  );
}

function RowTools({ i, n, onUp, onDown, onCopy, onDelete, what }: {
  i: number; n: number; onUp: () => void; onDown: () => void; onCopy?: () => void; onDelete: () => void; what: string;
}) {
  return (
    <div className="flex gap-1">
      <button type="button" className="mk-icon" onClick={onUp} disabled={i === 0} aria-label={`Move ${what} up`}>↑</button>
      <button type="button" className="mk-icon" onClick={onDown} disabled={i === n - 1} aria-label={`Move ${what} down`}>↓</button>
      {onCopy && <button type="button" className="mk-icon !w-auto px-2 text-[13px]" onClick={onCopy}>Copy</button>}
      <button type="button" className="mk-icon !w-auto px-2 text-[13px] text-[#a33a2f]" onClick={onDelete}>Delete</button>
    </div>
  );
}

export function TripSection({ it, set }: { it: Itinerary; set: SetIt }) {
  const up = <K extends keyof Itinerary>(k: K, v: Itinerary[K]) => set((c) => ({ ...c, [k]: v }));
  return (
    <div className="space-y-4">
      <section className="card">
        <h3>Trip</h3>
        <div className="grid grid-cols-2 gap-3">
          <Text label="Trip name" className="col-span-2" placeholder="Kerala backwaters and hills" value={it.title} onChange={(v) => up("title", v)} />
          <Text label="Destination" placeholder="Kerala" value={it.destination} onChange={(v) => up("destination", v)} />
          <Text label="Quote number" value={it.ref} onChange={(v) => up("ref", v)} />
          <Text label="Guest name" placeholder="Mr. Arun and family" value={it.guestName} onChange={(v) => up("guestName", v)} />
          <Text label="Guest phone (not printed)" type="tel" value={it.guestPhone} onChange={(v) => up("guestPhone", v)} />
          <Text label="Start date" type="date" value={it.startDate} onChange={(v) => up("startDate", v)} />
          <div className="field">
            <span>Length</span>
            <div className="input !bg-[#f7f2e8] text-[#6b6253]">{duration(it.days.length) || "Add days"}</div>
          </div>
          <div className="col-span-2 grid grid-cols-4 gap-3">
            <Num label="Adults" value={it.adults} step="1" onChange={(v) => up("adults", Math.max(0, Math.round(v)))} />
            <Num label="Children" value={it.children} step="1" onChange={(v) => up("children", Math.max(0, Math.round(v)))} />
            <Num label="Infants" value={it.infants} step="1" onChange={(v) => up("infants", Math.max(0, Math.round(v)))} />
            <Num label="Rooms" value={it.rooms} step="1" onChange={(v) => up("rooms", Math.max(0, Math.round(v)))} />
          </div>
          <Area label="Short introduction" className="col-span-2" rows={3} placeholder="Two lines about the trip, shown on the cover." value={it.intro} onChange={(v) => up("intro", v)} />
        </div>
      </section>
      <section className="card">
        <h3>Cover photo</h3>
        <p className="text-[13px] text-[#6b6253] mb-3">A wide photo of the destination. Without one, the cover uses your theme colour.</p>
        <PhotoPick label="Photo" value={it.coverPhoto} onChange={(v) => up("coverPhoto", v)} maxSide={1600} />
      </section>
    </div>
  );
}

export function DaysSection({ it, set }: { it: Itinerary; set: SetIt }) {
  const setDay = (id: string, patch: Partial<Itinerary["days"][number]>) =>
    set((c) => ({ ...c, days: c.days.map((d) => (d.id === id ? { ...d, ...patch } : d)) }));
  return (
    <div className="space-y-3">
      <p className="text-[13px] text-[#6b6253]">Dates fill in from the start date. Move days up or down to change the order.</p>
      {it.days.map((d, i) => {
        const date = dayDate(it, i);
        return (
          <section className="card" key={d.id}>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <h3 className="!mb-0 mr-auto">
                Day {i + 1}
                {date && <span className="font-sans font-normal text-[13px] text-[#6b6253] ml-2">{fmtDate(date, true)}</span>}
              </h3>
              <RowTools
                what={`day ${i + 1}`}
                i={i}
                n={it.days.length}
                onUp={() => set((c) => ({ ...c, days: move(c.days, i, -1) }))}
                onDown={() => set((c) => ({ ...c, days: move(c.days, i, 1) }))}
                onCopy={() => set((c) => ({ ...c, days: [...c.days.slice(0, i + 1), { ...d, id: uid() }, ...c.days.slice(i + 1)] }))}
                onDelete={() => set((c) => ({ ...c, days: c.days.filter((x) => x.id !== d.id) }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Text label="Title" className="col-span-2 sm:col-span-1" placeholder="Cochin to Munnar" value={d.title} onChange={(v) => setDay(d.id, { title: v })} />
              <Text label="Overnight at" className="col-span-2 sm:col-span-1" placeholder="Munnar" value={d.overnight} onChange={(v) => setDay(d.id, { overnight: v })} />
              <Area label="Plan for the day" className="col-span-2" rows={4} value={d.details} onChange={(v) => setDay(d.id, { details: v })} />
              <div className="col-span-2 flex flex-wrap gap-x-5">
                <span className="text-[13px] text-[#6b6253] self-center">Meals</span>
                <Check label="Breakfast" checked={d.breakfast} onChange={(v) => setDay(d.id, { breakfast: v })} />
                <Check label="Lunch" checked={d.lunch} onChange={(v) => setDay(d.id, { lunch: v })} />
                <Check label="Dinner" checked={d.dinner} onChange={(v) => setDay(d.id, { dinner: v })} />
              </div>
              <div className="col-span-2"><PhotoPick label="Photo (optional)" value={d.photo} onChange={(v) => setDay(d.id, { photo: v })} maxSide={900} /></div>
            </div>
          </section>
        );
      })}
      <button type="button" className="btn w-full" onClick={() => set((c) => ({ ...c, days: [...c.days, newDay("", c.days[c.days.length - 1]?.overnight ?? "")] }))}>
        Add a day
      </button>
    </div>
  );
}

export function StaySection({ it, set }: { it: Itinerary; set: SetIt }) {
  const setHotel = (id: string, patch: Partial<Itinerary["hotels"][number]>) =>
    set((c) => ({ ...c, hotels: c.hotels.map((h) => (h.id === id ? { ...h, ...patch } : h)) }));
  const setTr = (id: string, patch: Partial<Itinerary["transfers"][number]>) =>
    set((c) => ({ ...c, transfers: c.transfers.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  const hotelNights = it.hotels.reduce((s, h) => s + (Number(h.nights) || 0), 0);
  const tripNights = Math.max(0, it.days.length - 1);
  return (
    <div className="space-y-4">
      <section className="card">
        <h3>Hotels</h3>
        {hotelNights !== tripNights && it.hotels.some((h) => h.name) && (
          <p className="mk-note mb-3">Hotel nights add up to {hotelNights}, and the trip has {tripNights} nights.</p>
        )}
        <div className="space-y-4">
          {it.hotels.map((h, i) => (
            <div key={h.id} className="mk-row">
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                <Text label="City" className="col-span-1 sm:col-span-2" value={h.city} onChange={(v) => setHotel(h.id, { city: v })} />
                <Text label="Hotel" className="col-span-1 sm:col-span-3" value={h.name} onChange={(v) => setHotel(h.id, { name: v })} />
                <Num label="Nights" value={h.nights} step="1" onChange={(v) => setHotel(h.id, { nights: Math.max(0, Math.round(v)) })} />
                <Text label="Category" className="sm:col-span-2" placeholder="4 star" value={h.category} onChange={(v) => setHotel(h.id, { category: v })} />
                <Text label="Room type" className="sm:col-span-2" placeholder="Deluxe" value={h.roomType} onChange={(v) => setHotel(h.id, { roomType: v })} />
                <Select
                  label="Meal plan"
                  className="col-span-2 sm:col-span-2"
                  value={h.mealPlan}
                  onChange={(v) => setHotel(h.id, { mealPlan: v as MealPlan })}
                  options={[{ value: "", label: "Not shown" }, ...Object.entries(MEAL_PLAN_LABEL).map(([value, label]) => ({ value, label }))]}
                />
              </div>
              <div className="mt-2 flex justify-end">
                <RowTools what="hotel" i={i} n={it.hotels.length}
                  onUp={() => set((c) => ({ ...c, hotels: move(c.hotels, i, -1) }))}
                  onDown={() => set((c) => ({ ...c, hotels: move(c.hotels, i, 1) }))}
                  onDelete={() => set((c) => ({ ...c, hotels: c.hotels.filter((x) => x.id !== h.id) }))} />
              </div>
            </div>
          ))}
        </div>
        <button type="button" className="btn mt-3" onClick={() => set((c) => ({ ...c, hotels: [...c.hotels, newHotel()] }))}>Add a hotel</button>
      </section>

      <section className="card">
        <h3>Flights, trains and transfers</h3>
        {!it.transfers.length && <p className="text-[13px] text-[#6b6253] mb-3">Add flights, trains, ferries or the cab for the trip. Leave empty to hide this part.</p>}
        <div className="space-y-4">
          {it.transfers.map((t, i) => (
            <div key={t.id} className="mk-row">
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                <Select label="Type" className="sm:col-span-2" value={t.mode} onChange={(v) => setTr(t.id, { mode: v as TransportMode })}
                  options={Object.entries(MODE_LABEL).map(([value, label]) => ({ value, label }))} />
                <Text label="Date" type="date" className="sm:col-span-2" value={t.date} onChange={(v) => setTr(t.id, { date: v })} />
                <Text label="From" className="sm:col-span-1" value={t.from} onChange={(v) => setTr(t.id, { from: v })} />
                <Text label="To" className="sm:col-span-1" value={t.to} onChange={(v) => setTr(t.id, { to: v })} />
                <Text label="Details" className="col-span-2 sm:col-span-6" placeholder="6E 512, 07:40 to 09:05, 15 kg check-in" value={t.details} onChange={(v) => setTr(t.id, { details: v })} />
              </div>
              <div className="mt-2 flex justify-end">
                <RowTools what="travel line" i={i} n={it.transfers.length}
                  onUp={() => set((c) => ({ ...c, transfers: move(c.transfers, i, -1) }))}
                  onDown={() => set((c) => ({ ...c, transfers: move(c.transfers, i, 1) }))}
                  onDelete={() => set((c) => ({ ...c, transfers: c.transfers.filter((x) => x.id !== t.id) }))} />
              </div>
            </div>
          ))}
        </div>
        <button type="button" className="btn mt-3" onClick={() => set((c) => ({ ...c, transfers: [...c.transfers, newTransfer()] }))}>Add travel</button>
      </section>
    </div>
  );
}

export function PriceSection({ it, set }: { it: Itinerary; set: SetIt }) {
  const up = <K extends keyof Itinerary>(k: K, v: Itinerary[K]) => set((c) => ({ ...c, [k]: v }));
  const setLine = (id: string, patch: Partial<Itinerary["prices"][number]>) =>
    set((c) => ({ ...c, prices: c.prices.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
  const t = priceTotals(it);
  return (
    <div className="space-y-4">
      <section className="card">
        <h3>Price</h3>
        <div className="flex flex-wrap gap-x-6 mb-3">
          <Check label="Show prices in the itinerary" checked={it.showPrices} onChange={(v) => up("showPrices", v)} />
          <Check label="Show per person cost" checked={it.showPerPerson} onChange={(v) => up("showPerPerson", v)} />
        </div>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <Select label="Currency" value={it.currency} onChange={(v) => up("currency", v)} options={CURRENCIES.map((c) => ({ value: c.code, label: c.code }))} />
          <Text label="Price valid until" type="date" value={it.validUntil} onChange={(v) => up("validUntil", v)} />
        </div>
        <div className="space-y-4">
          {it.prices.map((p, i) => (
            <div key={p.id} className="mk-row">
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                <Text label="Item" className="col-span-2 sm:col-span-6" placeholder="Package cost" value={p.label} onChange={(v) => setLine(p.id, { label: v })} />
                <Select label="Charged" className="col-span-2 sm:col-span-2" value={p.unit} onChange={(v) => setLine(p.id, { unit: v as PriceUnit })}
                  options={Object.entries(UNIT_LABEL).map(([value, label]) => ({ value, label }))} />
                <Num label="Rate" className="sm:col-span-2" value={p.rate} onChange={(v) => setLine(p.id, { rate: v })} />
                <Num label="Qty" value={p.qty} onChange={(v) => setLine(p.id, { qty: v })} />
                <div className="field"><span>Amount</span><div className="input !bg-[#f7f2e8] tabular-nums">{money(lineTotal(p), it.currency)}</div></div>
              </div>
              <div className="mt-2 flex justify-end">
                <RowTools what="price line" i={i} n={it.prices.length}
                  onUp={() => set((c) => ({ ...c, prices: move(c.prices, i, -1) }))}
                  onDown={() => set((c) => ({ ...c, prices: move(c.prices, i, 1) }))}
                  onDelete={() => set((c) => ({ ...c, prices: c.prices.filter((x) => x.id !== p.id) }))} />
              </div>
            </div>
          ))}
        </div>
        <button type="button" className="btn mt-3" onClick={() => set((c) => ({ ...c, prices: [...c.prices, newPrice()] }))}>Add a price line</button>
        <div className="grid grid-cols-3 gap-3 mt-5">
          <Num label="Discount" value={it.discount} onChange={(v) => up("discount", v)} />
          <Text label="Tax name" value={it.taxLabel} onChange={(v) => up("taxLabel", v)} />
          <Num label="Tax %" value={it.taxRate} onChange={(v) => up("taxRate", v)} />
        </div>
        <dl className="mk-sum mt-4">
          <div><dt>Subtotal</dt><dd>{money(t.subtotal, it.currency)}</dd></div>
          {t.discount > 0 && <div><dt>Discount</dt><dd>-{money(t.discount, it.currency)}</dd></div>}
          {t.tax > 0 && <div><dt>{it.taxLabel || "Tax"}</dt><dd>{money(t.tax, it.currency)}</dd></div>}
          <div className="mk-sum-total"><dt>Total</dt><dd>{money(t.total, it.currency)}</dd></div>
          {t.heads > 1 && <div><dt>Per person</dt><dd>{money(t.perPerson, it.currency)}</dd></div>}
        </dl>
        <p className="text-[12px] text-[#6b6253] mt-3">Tour packages in India usually carry 5% GST without input credit. Check the rate for your case with your tax adviser.</p>
      </section>
    </div>
  );
}

export function PolicySection({ it, set }: { it: Itinerary; set: SetIt }) {
  const up = <K extends keyof Itinerary>(k: K, v: Itinerary[K]) => set((c) => ({ ...c, [k]: v }));
  return (
    <section className="card">
      <h3>Inclusions and policies</h3>
      <p className="text-[13px] text-[#6b6253] mb-3">One point per line. New itineraries start with the defaults from My agency.</p>
      <div className="grid gap-3">
        <Area label="Included" rows={5} value={it.inclusions} onChange={(v) => up("inclusions", v)} />
        <Area label="Not included" rows={5} value={it.exclusions} onChange={(v) => up("exclusions", v)} />
        <Area label="Payment terms" rows={2} value={it.paymentTerms} onChange={(v) => up("paymentTerms", v)} />
        <Area label="Cancellation policy" rows={4} value={it.cancellation} onChange={(v) => up("cancellation", v)} />
        <Area label="Terms and conditions" rows={4} value={it.terms} onChange={(v) => up("terms", v)} />
        <Area label="Notes for the guest" rows={2} value={it.notes} onChange={(v) => up("notes", v)} />
      </div>
    </section>
  );
}

export function AgencySection({ a, onChange, onUseDefaults }: { a: Agency; onChange: (a: Agency) => void; onUseDefaults: () => void }) {
  const up = <K extends keyof Agency>(k: K, v: Agency[K]) => onChange({ ...a, [k]: v });
  return (
    <div className="space-y-4">
      <p className="text-[13px] text-[#6b6253]">Saved only in this browser. Fill it once and every itinerary carries your brand.</p>
      <section className="card">
        <h3>Your agency</h3>
        <div className="grid grid-cols-2 gap-3">
          <Text label="Agency name" className="col-span-2" value={a.name} onChange={(v) => up("name", v)} />
          <Text label="Tagline (optional)" className="col-span-2" value={a.tagline} onChange={(v) => up("tagline", v)} />
          <div className="col-span-2"><PhotoPick label="Logo" value={a.logo} onChange={(v) => up("logo", v)} maxSide={500} /></div>
          <Text label="Phone" type="tel" value={a.phone} onChange={(v) => up("phone", v)} />
          <Text label="WhatsApp" type="tel" value={a.whatsapp} onChange={(v) => up("whatsapp", v)} />
          <Text label="Email" type="email" value={a.email} onChange={(v) => up("email", v)} />
          <Text label="Website" value={a.website} onChange={(v) => up("website", v)} />
          <Area label="Address" className="col-span-2" rows={2} value={a.address} onChange={(v) => up("address", v)} />
          <Text label="GSTIN (optional)" className="col-span-2" value={a.gstin} onChange={(v) => up("gstin", v.toUpperCase())} />
        </div>
      </section>
      <section className="card">
        <h3>Bank details</h3>
        <p className="text-[13px] text-[#6b6253] mb-3">Printed on the price page of the PDF, Word and image. Share links leave them out.</p>
        <div className="grid grid-cols-2 gap-3">
          <Text label="Bank" value={a.bankName} onChange={(v) => up("bankName", v)} />
          <Text label="Account name" value={a.accountName} onChange={(v) => up("accountName", v)} />
          <Text label="Account number" value={a.accountNo} onChange={(v) => up("accountNo", v)} />
          <Text label="IFSC" value={a.ifsc} onChange={(v) => up("ifsc", v.toUpperCase())} />
          <Text label="UPI ID" className="col-span-2" value={a.upi} onChange={(v) => up("upi", v)} />
        </div>
      </section>
      <section className="card">
        <h3>Default inclusions and policies</h3>
        <div className="grid gap-3">
          <Area label="Included" rows={4} value={a.inclusions} onChange={(v) => up("inclusions", v)} />
          <Area label="Not included" rows={4} value={a.exclusions} onChange={(v) => up("exclusions", v)} />
          <Area label="Payment terms" rows={2} value={a.paymentTerms} onChange={(v) => up("paymentTerms", v)} />
          <Area label="Cancellation policy" rows={3} value={a.cancellation} onChange={(v) => up("cancellation", v)} />
          <Area label="Terms and conditions" rows={3} value={a.terms} onChange={(v) => up("terms", v)} />
        </div>
        <button type="button" className="btn mt-3" onClick={onUseDefaults}>Use these in the open itinerary</button>
      </section>
    </div>
  );
}

export function LookSection({ it, set }: { it: Itinerary; set: SetIt }) {
  return (
    <section className="card">
      <h3>Look</h3>
      <div className="mk-themes" role="radiogroup" aria-label="Colour theme">
        {(Object.keys(THEMES) as ThemeKey[]).map((k) => {
          const th = THEMES[k];
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={it.theme === k}
              className="mk-theme"
              onClick={() => set((c) => ({ ...c, theme: k }))}
            >
              <span className="mk-swatch" style={{ background: th.primary }}><i style={{ background: th.accent }} /></span>
              {th.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
