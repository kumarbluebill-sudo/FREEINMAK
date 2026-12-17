"use client";
import { useState } from "react";
import { BIZ_LABEL } from "@/lib/presets.ts";
import { isValidGstin, stateFromGstin } from "@/lib/states.ts";
import type { BizType, Business } from "@/lib/types.ts";
import { Area, Num, Select, StateSelect, Text } from "./ui";

export default function BusinessForm({ biz, onChange }: { biz: Business; onChange: (b: Business) => void }) {
  const [logoErr, setLogoErr] = useState("");
  const set = <K extends keyof Business>(k: K, v: Business[K]) => onChange({ ...biz, [k]: v });

  const onLogo = (file?: File) => {
    setLogoErr("");
    if (!file) return;
    if (file.size > 400_000) {
      setLogoErr("Please use a logo under 400 KB.");
      return;
    }
    const r = new FileReader();
    r.onload = () => set("logo", String(r.result));
    r.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-[#6b6253]">
        Saved only in this browser. Fill it once and every new invoice picks it up.
      </p>
      <section className="card">
        <h3>Your business</h3>
        <div className="grid grid-cols-2 gap-3">
          <Text label="Business name" className="col-span-2" value={biz.name} onChange={(v) => set("name", v)} />
          <Text label="Tagline (optional)" className="col-span-2" value={biz.tagline} onChange={(v) => set("tagline", v)} />
          <Select
            label="Default business type"
            value={biz.bizType}
            onChange={(v) => set("bizType", v as BizType)}
            options={(Object.keys(BIZ_LABEL) as BizType[]).map((k) => ({ value: k, label: BIZ_LABEL[k] }))}
          />
          <label className="field">
            <span>Logo</span>
            <input className="input" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => onLogo(e.target.files?.[0])} />
            {logoErr && <span className="text-red-700">{logoErr}</span>}
            {biz.logo && (
              <span className="flex items-center gap-2 mt-1">
                <img src={biz.logo} alt="" className="h-10 w-auto" />
                <button type="button" className="underline" onClick={() => set("logo", "")}>Remove</button>
              </span>
            )}
          </label>
          <Area label="Address" className="col-span-2" rows={2} value={biz.address} onChange={(v) => set("address", v)} />
          <div>
            <Text
              label="GSTIN"
              value={biz.gstin}
              onChange={(v) => {
                const g = v.toUpperCase();
                const sc = stateFromGstin(g);
                onChange({ ...biz, gstin: g, state: sc || biz.state, pan: biz.pan || (isValidGstin(g) ? g.slice(2, 12) : "") });
              }}
            />
            {biz.gstin && !isValidGstin(biz.gstin) && <p className="text-xs text-red-700 mt-1">This GSTIN doesn&apos;t look right.</p>}
          </div>
          <Text label="PAN" value={biz.pan} onChange={(v) => set("pan", v.toUpperCase())} />
          <StateSelect label="State" value={biz.state} onChange={(v) => set("state", v)} />
          <Text label="Phone" type="tel" value={biz.phone} onChange={(v) => set("phone", v)} />
          <Text label="Email" type="email" value={biz.email} onChange={(v) => set("email", v)} />
          <Text label="Website" value={biz.website} onChange={(v) => set("website", v)} />
          <Text label="Licence / approvals" className="col-span-2" placeholder="IATA 14-3 xxxx · Ministry of Tourism approved · IATO member" value={biz.licence} onChange={(v) => set("licence", v)} />
        </div>
      </section>

      <section className="card">
        <h3>Payment details</h3>
        <div className="grid grid-cols-2 gap-3">
          <Text label="Account name" value={biz.accountName} onChange={(v) => set("accountName", v)} />
          <Text label="Bank" value={biz.bankName} onChange={(v) => set("bankName", v)} />
          <Text label="Account no." value={biz.accountNo} onChange={(v) => set("accountNo", v)} />
          <Text label="IFSC" value={biz.ifsc} onChange={(v) => set("ifsc", v.toUpperCase())} />
          <Text label="UPI ID (adds a pay QR)" className="col-span-2" placeholder="yourname@okbank" value={biz.upi} onChange={(v) => set("upi", v.trim())} />
        </div>
      </section>

      <section className="card">
        <h3>Invoice settings</h3>
        <div className="grid grid-cols-2 gap-3">
          <Text label="Number prefix" value={biz.invoicePrefix} onChange={(v) => set("invoicePrefix", v)} />
          <Num label="Next number" value={biz.nextNumber} onChange={(n) => set("nextNumber", Math.max(1, Math.floor(n)))} step="1" min={1} />
          <Text label="Signatory name" className="col-span-2" value={biz.signatory} onChange={(v) => set("signatory", v)} />
          <Area label="Terms and conditions" className="col-span-2" rows={4} value={biz.terms} onChange={(v) => set("terms", v)} />
        </div>
      </section>
    </div>
  );
}
