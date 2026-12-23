"use client";
import { useRef, useState } from "react";
import { prepareLogo } from "@/lib/image.ts";
import { BIZ_LABEL } from "@/lib/presets.ts";
import { isValidGstin, stateFromGstin } from "@/lib/states.ts";
import type { BizType, Business } from "@/lib/types.ts";
import { Area, Num, Select, StateSelect, Text } from "./ui";
import SignatureCard from "./SignatureCard";

export default function BusinessForm({ biz, onChange }: { biz: Business; onChange: (b: Business) => void }) {
  const [logoErr, setLogoErr] = useState("");
  const [logoBusy, setLogoBusy] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Business>(k: K, v: Business[K]) => onChange({ ...biz, [k]: v });

  const onLogo = async (file?: File) => {
    setLogoErr("");
    if (!file) return;
    setLogoBusy(true);
    try {
      set("logo", await prepareLogo(file));
    } catch (e) {
      setLogoErr((e as Error).message);
    } finally {
      setLogoBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-[#4b587a]">
        Saved only in this browser. Fill it once and every new invoice picks it up.
      </p>
      <section className="card">
        <h3>Your business</h3>
        <div className="grid grid-cols-2 gap-3">
          <Text label="Business name" className="col-span-2" value={biz.name} onChange={(v) => set("name", v)} />
          <Text label="Tagline (optional)" className="col-span-2" value={biz.tagline} onChange={(v) => set("tagline", v)} />
          <div className="col-span-2 logorow">
            <div className={`logobox${biz.logo ? "" : " empty"}`}>
              {logoBusy ? <span className="hint">Loading…</span> : biz.logo ? <img src={biz.logo} alt="Your logo" /> : <span className="hint">Your logo</span>}
            </div>
            <div className="logoside">
              <span className="fieldlbl">Logo</span>
              <div className="btnrow">
                <button type="button" onClick={() => logoRef.current?.click()}>{biz.logo ? "Change logo" : "Upload logo"}</button>
                {biz.logo && <button type="button" className="ghost danger" onClick={() => set("logo", "")}>Remove</button>}
              </div>
              <span className="hint">PNG with a clear background looks best. Any size works.</span>
              {logoErr && <span className="msg err">{logoErr}</span>}
            </div>
            <input ref={logoRef} className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" tabIndex={-1} onChange={(e) => { onLogo(e.target.files?.[0]); e.target.value = ""; }} />
          </div>
          <Select
            label="Business type"
            className="col-span-2"
            value={biz.bizType}
            onChange={(v) => set("bizType", v as BizType)}
            options={(Object.keys(BIZ_LABEL) as BizType[]).map((k) => ({ value: k, label: BIZ_LABEL[k] }))}
          />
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
          <Text label="Signatory name and title" className="col-span-2" placeholder="Ravi Kumar, Proprietor" value={biz.signatory} onChange={(v) => set("signatory", v)} />
          <Area label="Terms and conditions" className="col-span-2" rows={4} value={biz.terms} onChange={(v) => set("terms", v)} />
        </div>
      </section>
      <SignatureCard value={biz.signature} onChange={(v) => set("signature", v)} />
    </div>
  );
}
