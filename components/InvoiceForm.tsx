"use client";
import { calcInvoice, effectiveGstRate, inr, nightsBetween } from "@/lib/calc.ts";
import { BIZ_LABEL, HOTEL_RATE_LIMIT, KINDS_BY_BIZ, PRESETS, isStay, newItem, presetFor } from "@/lib/presets.ts";
import { isValidGstin, stateFromGstin } from "@/lib/states.ts";
import type { BizType, Business, Customer, Invoice, Item, ItemKind, Trip } from "@/lib/types.ts";
import { Area, Check, Num, Select, StateSelect, Text } from "./ui";

const GST_RATES = [0, 5, 12, 18, 28, 40];

export type FormPart = "invoice" | "customer" | "charges" | "payment";

export default function InvoiceForm({ inv, biz, onChange, only }: { inv: Invoice; biz: Business; onChange: (i: Invoice) => void; only?: FormPart }) {
  const show = (p: FormPart) => !only || only === p;
  const t = calcInvoice(inv, biz.state);
  const set = <K extends keyof Invoice>(k: K, v: Invoice[K]) => onChange({ ...inv, [k]: v });
  const setCust = <K extends keyof Customer>(k: K, v: Customer[K]) => {
    const customer = { ...inv.customer, [k]: v };
    let placeOfSupply = inv.placeOfSupply;
    if (k === "gstin") {
      const sc = stateFromGstin(String(v));
      if (sc) {
        customer.state = sc;
        placeOfSupply = sc;
      }
    }
    if (k === "state") placeOfSupply = String(v);
    onChange({ ...inv, customer, placeOfSupply });
  };
  const setTrip = <K extends keyof Trip>(k: K, v: Trip[K]) => onChange({ ...inv, trip: { ...inv.trip, [k]: v } });
  const setItem = (id: string, patch: Partial<Item>) =>
    onChange({ ...inv, items: inv.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) });
  const changeKind = (id: string, kind: ItemKind) => {
    const p = presetFor(kind);
    setItem(id, { kind, description: p.label, sac: p.sac, unit: p.unit, gstRate: p.gstRate, passThrough: p.passThrough, autoGst: !!p.autoGst });
  };
  const addItem = (kind: ItemKind) => onChange({ ...inv, items: [...inv.items, newItem(kind)] });
  const removeItem = (id: string) => onChange({ ...inv, items: inv.items.filter((i) => i.id !== id) });
  const moveItem = (id: string, dir: -1 | 1) => {
    const i = inv.items.findIndex((x) => x.id === id);
    const j = i + dir;
    if (j < 0 || j >= inv.items.length) return;
    const items = [...inv.items];
    [items[i], items[j]] = [items[j], items[i]];
    onChange({ ...inv, items });
  };

  const nights = nightsBetween(inv.trip.checkIn, inv.trip.checkOut);
  const tripKm = Math.max(0, (inv.trip.endKm ?? 0) - (inv.trip.startKm ?? 0));
  const hasOverseas = inv.items.some((i) => i.kind === "tour_international");
  const custGstinBad = inv.customer.gstin && !isValidGstin(inv.customer.gstin);
  const kindOptions = PRESETS.map((p) => ({ value: p.kind, label: p.label }));

  return (
    <div className="space-y-4">
      {show("invoice") && (
      <section className="card">
        <h3>Invoice</h3>
        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Business type"
            value={inv.bizType}
            onChange={(v) => set("bizType", v as BizType)}
            options={(Object.keys(BIZ_LABEL) as BizType[]).map((k) => ({ value: k, label: BIZ_LABEL[k] }))}
          />
          <Select
            label="Document"
            value={inv.docType}
            onChange={(v) => set("docType", v as Invoice["docType"])}
            options={[
              { value: "tax", label: "Tax invoice (GST)" },
              { value: "proforma", label: "Proforma / quotation" },
              { value: "bos", label: "Bill of supply (no GST)" },
            ]}
          />
          <Text label="Invoice no." value={inv.number} onChange={(v) => set("number", v)} />
          <Text label="Invoice date" type="date" value={inv.date} onChange={(v) => set("date", v)} />
          <Text label="Due date" type="date" value={inv.dueDate} onChange={(v) => set("dueDate", v)} />
          <StateSelect label="Place of supply" value={inv.placeOfSupply} onChange={(v) => set("placeOfSupply", v)} />
        </div>
        <p className="text-xs text-[#4b587a] mt-2">
          {t.interState ? "Different state from yours, so IGST applies." : "Same state as yours, so CGST + SGST apply."} For hotel stays, the place of supply is where the hotel is.
        </p>
      </section>
      )}

      {show("customer") && (
      <section className="card">
        <h3>Bill to</h3>
        <div className="grid grid-cols-2 gap-3">
          <Text label="Customer name" value={inv.customer.name} onChange={(v) => setCust("name", v)} />
          <Text label="Company (optional)" value={inv.customer.company} onChange={(v) => setCust("company", v)} />
          <Area label="Address" className="col-span-2" rows={2} value={inv.customer.address} onChange={(v) => setCust("address", v)} />
          <Text label="Phone" type="tel" value={inv.customer.phone} onChange={(v) => setCust("phone", v)} />
          <Text label="Email" type="email" value={inv.customer.email} onChange={(v) => setCust("email", v)} />
          <div>
            <Text label="GSTIN (for B2B)" value={inv.customer.gstin} onChange={(v) => setCust("gstin", v.toUpperCase())} />
            {custGstinBad && <p className="text-xs text-red-700 mt-1">This GSTIN doesn&apos;t look right.</p>}
          </div>
          <Text label={hasOverseas ? "PAN (needed for TCS)" : "PAN (optional)"} value={inv.customer.pan} onChange={(v) => setCust("pan", v.toUpperCase())} />
          <StateSelect label="State" className="col-span-2" value={inv.customer.state} onChange={(v) => setCust("state", v)} />
        </div>
      </section>
      )}

      {show("customer") && (
      <section className="card">
        <h3>{isStay(inv.bizType) ? "Stay details" : inv.bizType === "other" ? "Order details (optional)" : inv.bizType === "cab" ? "Trip sheet" : "Trip details"}</h3>
        {inv.bizType === "cab" ? (
          <div className="grid grid-cols-2 gap-3">
            <Text label="Pickup" className="col-span-2" placeholder="Coimbatore Airport" value={inv.trip.pickup ?? ""} onChange={(v) => setTrip("pickup", v)} />
            <Text label="Drop" className="col-span-2" placeholder="Ooty, Hotel Lakeview" value={inv.trip.drop ?? ""} onChange={(v) => setTrip("drop", v)} />
            <Text label="Start date" type="date" value={inv.trip.startDate} onChange={(v) => setTrip("startDate", v)} />
            <Text label="End date" type="date" value={inv.trip.endDate} onChange={(v) => setTrip("endDate", v)} />
            <Select
              label="Trip type"
              value={inv.trip.tripType ?? ""}
              onChange={(v) => setTrip("tripType", v)}
              options={[
                { value: "", label: "Not shown" },
                { value: "One way", label: "One way" },
                { value: "Round trip", label: "Round trip" },
                { value: "Local (hourly)", label: "Local (hourly)" },
                { value: "Airport transfer", label: "Airport transfer" },
                { value: "Outstation", label: "Outstation" },
              ]}
            />
            <Text label="Booking ref" value={inv.trip.bookingRef} onChange={(v) => setTrip("bookingRef", v)} />
            <Text label="Vehicle number" placeholder="TN 37 AB 1234" value={inv.trip.vehicleNo ?? ""} onChange={(v) => setTrip("vehicleNo", v.toUpperCase())} />
            <Text label="Vehicle type" placeholder="Innova Crysta" value={inv.trip.vehicleType ?? ""} onChange={(v) => setTrip("vehicleType", v)} />
            <Text label="Driver name" className="col-span-2" value={inv.trip.driver ?? ""} onChange={(v) => setTrip("driver", v)} />
            <Num label="Opening km" value={inv.trip.startKm ?? 0} onChange={(n) => setTrip("startKm", n)} step="1" />
            <Num label="Closing km" value={inv.trip.endKm ?? 0} onChange={(n) => setTrip("endKm", n)} step="1" />
            <div className="field col-span-2"><span>Total km</span><div className="input readonly">{tripKm || "—"}</div></div>
            <Num label="Passengers" value={inv.trip.adults} onChange={(n) => setTrip("adults", n)} step="1" />
            <div />
          </div>
        ) : inv.bizType === "other" ? (
          <div className="grid grid-cols-2 gap-3">
            <Text label="Reference / PO no." value={inv.trip.bookingRef} onChange={(v) => setTrip("bookingRef", v)} />
            <Text label="Place / site" value={inv.trip.destination} onChange={(v) => setTrip("destination", v)} />
            <Text label="From date" type="date" value={inv.trip.startDate} onChange={(v) => setTrip("startDate", v)} />
            <Text label="To date" type="date" value={inv.trip.endDate} onChange={(v) => setTrip("endDate", v)} />
          </div>
        ) : isStay(inv.bizType) ? (
          <div className="grid grid-cols-2 gap-3">
            <Text label="Booking ref" value={inv.trip.bookingRef} onChange={(v) => setTrip("bookingRef", v)} />
            <Text label="Room type" placeholder="Deluxe double" value={inv.trip.roomType} onChange={(v) => setTrip("roomType", v)} />
            <Text label="Check-in" type="date" value={inv.trip.checkIn} onChange={(v) => setTrip("checkIn", v)} />
            <Text label="Check-out" type="date" value={inv.trip.checkOut} onChange={(v) => setTrip("checkOut", v)} />
            <Num label="Rooms" value={inv.trip.rooms} onChange={(n) => setTrip("rooms", n)} step="1" />
            <Text label="Room no(s)." value={inv.trip.roomNos} onChange={(v) => setTrip("roomNos", v)} />
            <Select
              label="Meal plan"
              value={inv.trip.plan}
              onChange={(v) => setTrip("plan", v)}
              options={[
                { value: "", label: "Not shown" },
                { value: "EP (room only)", label: "EP (room only)" },
                { value: "CP (with breakfast)", label: "CP (with breakfast)" },
                { value: "MAP (breakfast + 1 meal)", label: "MAP (breakfast + 1 meal)" },
                { value: "AP (all meals)", label: "AP (all meals)" },
              ]}
            />
            <div className="field"><span>Nights</span><div className="input readonly">{nights || "—"}</div></div>
            <Num label="Adults" value={inv.trip.adults} onChange={(n) => setTrip("adults", n)} step="1" />
            <Num label="Children" value={inv.trip.children} onChange={(n) => setTrip("children", n)} step="1" />
            <Area label="Guest names (one per line)" className="col-span-2" rows={2} value={inv.trip.passengers} onChange={(v) => setTrip("passengers", v)} />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Text label="Booking ref / PNR" value={inv.trip.bookingRef} onChange={(v) => setTrip("bookingRef", v)} />
            <Text label="Destination" placeholder="Kerala, Munnar + Alleppey" value={inv.trip.destination} onChange={(v) => setTrip("destination", v)} />
            <Text label="Travel from" type="date" value={inv.trip.startDate} onChange={(v) => setTrip("startDate", v)} />
            <Text label="Travel to" type="date" value={inv.trip.endDate} onChange={(v) => setTrip("endDate", v)} />
            <div className="col-span-2 grid grid-cols-3 gap-3">
              <Num label="Adults" value={inv.trip.adults} onChange={(n) => setTrip("adults", n)} step="1" />
              <Num label="Children" value={inv.trip.children} onChange={(n) => setTrip("children", n)} step="1" />
              <Num label="Infants" value={inv.trip.infants} onChange={(n) => setTrip("infants", n)} step="1" />
            </div>
            <Area label="Passenger names (one per line)" className="col-span-2" rows={3} value={inv.trip.passengers} onChange={(v) => setTrip("passengers", v)} />
          </div>
        )}
      </section>
      )}

      {show("charges") && (
      <section className="card">
        <h3>Charges</h3>
        <div className="space-y-3">
          {inv.items.map((it, idx) => {
            const p = presetFor(it.kind);
            const rate = inv.docType === "bos" ? 0 : effectiveGstRate(it);
            return (
              <div key={it.id} className="lineitem">
                <div className="linehead">
                  <b>Line {idx + 1}</b>
                  <div className="lineactions">
                    <button type="button" aria-label="Move up" className="iconbtn" disabled={idx === 0} onClick={() => moveItem(it.id, -1)}>↑</button>
                    <button type="button" aria-label="Move down" className="iconbtn" disabled={idx === inv.items.length - 1} onClick={() => moveItem(it.id, 1)}>↓</button>
                    <button type="button" className="iconbtn danger" onClick={() => removeItem(it.id)}>Remove</button>
                  </div>
                </div>
                <div className="grid grid-cols-6 gap-x-2 gap-y-3">
                  <Select label="Charge type" className="col-span-6" value={it.kind} onChange={(v) => changeKind(it.id, v as ItemKind)} options={kindOptions} />
                  <Text label="Description" className="col-span-6" value={it.description} onChange={(v) => setItem(it.id, { description: v })} />
                  <Num label={it.kind === "hotel_room" ? "Room-nights" : "Qty"} className="col-span-2" value={it.qty} onChange={(n) => setItem(it.id, { qty: n })} />
                  <Text label="Unit" className="col-span-2" value={it.unit} onChange={(v) => setItem(it.id, { unit: v })} />
                  <Num label={it.kind === "hotel_room" ? "Tariff / night" : "Rate (₹)"} className="col-span-2" value={it.rate} onChange={(n) => setItem(it.id, { rate: n })} />
                  <Num label="Discount (₹)" className="col-span-2" value={it.discount} onChange={(n) => setItem(it.id, { discount: n })} />
                  <Text label="HSN / SAC" className="col-span-2" value={it.sac} onChange={(v) => setItem(it.id, { sac: v })} />
                  {it.kind === "hotel_room" && it.autoGst && !it.passThrough ? (
                    <div className="field col-span-2"><span>GST</span><div className="input readonly">{rate}% auto</div></div>
                  ) : (
                    <Select
                      label="GST %"
                      className="col-span-2"
                      value={String(it.passThrough ? 0 : it.gstRate)}
                      onChange={(v) => setItem(it.id, { gstRate: Number(v) })}
                      options={GST_RATES.map((r) => ({ value: String(r), label: `${r}%` }))}
                    />
                  )}
                </div>
                <div className="linechecks">
                  <Check label="Collected on customer's behalf (no GST)" checked={it.passThrough} onChange={(v) => setItem(it.id, { passThrough: v })} />
                  {it.kind === "hotel_room" && (
                    <Check label={`Auto GST by tariff (≤ ₹${HOTEL_RATE_LIMIT.toLocaleString("en-IN")} = 5%)`} checked={it.autoGst} onChange={(v) => setItem(it.id, { autoGst: v })} />
                  )}
                  {it.kind === "hotel_room" && nights > 0 && (
                    <button type="button" className="linklike" onClick={() => setItem(it.id, { qty: nights * Math.max(1, inv.trip.rooms || 1) })}>
                      Use {nights * Math.max(1, inv.trip.rooms || 1)} room-nights from stay
                    </button>
                  )}
                  {it.kind === "km_charge" && tripKm > 0 && (
                    <button type="button" className="linklike" onClick={() => setItem(it.id, { qty: tripKm })}>
                      Use {tripKm} km from trip sheet
                    </button>
                  )}
                  <span className="linetotal">{inr(t.lines[idx]?.total ?? 0)}</span>
                </div>
                <p className="hint linehint">{p.hint}</p>
              </div>
            );
          })}
        </div>
        <div className="addline">
          <span className="fieldlbl">Add a line</span>
          <div className="chips">
            {(KINDS_BY_BIZ[inv.bizType] ?? KINDS_BY_BIZ.other).map((k) => (
              <button key={k} type="button" className="chip" onClick={() => addItem(k)}>
                + {presetFor(k).label}
              </button>
            ))}
          </div>
        </div>
      </section>
      )}

      {show("payment") && (
      <section className="card">
        <h3>Payment</h3>
        <div className="grid grid-cols-2 gap-3">
          <Num label="Advance received (₹)" value={inv.advance} onChange={(n) => set("advance", n)} />
          <div className="flex flex-col justify-end gap-1">
            <Check label="Round off total" checked={inv.roundOff} onChange={(v) => set("roundOff", v)} />
            <Check label="Mark as paid (PAID stamp)" checked={!!inv.paid} onChange={(v) => set("paid", v)} />
          </div>
        </div>
        {hasOverseas && (
          <div className="mt-3 rounded-xl border border-[#d3dcec] bg-[#f7f9fd] p-3">
            <Check label="Collect TCS on overseas tour package" checked={inv.tcsEnabled} onChange={(v) => set("tcsEnabled", v)} />
            {inv.tcsEnabled && (
              <div className="grid grid-cols-2 gap-3 mt-2">
                <Num label="TCS rate %" value={inv.tcsRate} onChange={(n) => set("tcsRate", n)} />
                <div className="field"><span>TCS amount</span><div className="input readonly">{inr(t.tcs)}</div></div>
              </div>
            )}
            <p className="text-xs text-[#4b587a] mt-2">
              From 1 April 2026 TCS on overseas tour packages is 2% with no threshold (section 394, Income-tax Act 2025). It is worked out on the package amount including GST. A higher rate may apply when the buyer has no PAN.
            </p>
          </div>
        )}
        <Area label="Notes on invoice (optional)" className="mt-3" rows={2} value={inv.notes} onChange={(v) => set("notes", v)} placeholder="Inclusions, exclusions, cancellation terms for this booking" />
      </section>
      )}
    </div>
  );
}
