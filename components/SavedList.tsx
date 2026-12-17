"use client";
import { calcInvoice, inr } from "@/lib/calc.ts";
import type { Business, Invoice } from "@/lib/types.ts";

export default function SavedList({ list, biz, onOpen, onDuplicate, onDelete }: {
  list: Invoice[];
  biz: Business;
  onOpen: (i: Invoice) => void;
  onDuplicate: (i: Invoice) => void;
  onDelete: (i: Invoice) => void;
}) {
  if (!list.length)
    return <p className="text-sm text-[#4b587a]">No saved invoices yet. Press Save on an invoice and it shows up here.</p>;
  const sorted = [...list].sort((a, b) => b.updatedAt - a.updatedAt);
  return (
    <div className="space-y-2">
      <p className="text-sm text-[#4b587a]">Saved only in this browser.</p>
      {sorted.map((inv) => {
        const t = calcInvoice(inv, biz.state);
        return (
          <div key={inv.id} className="card !p-3 flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[180px]">
              <div className="font-semibold">{inv.number} · {inv.customer.name || "No customer"}</div>
              <div className="text-xs text-[#4b587a]">{inv.date} · {inv.trip.destination || inv.trip.roomType || ""}</div>
            </div>
            <div className="font-semibold tabular-nums">{inr(t.grandTotal)}</div>
            <div className="flex gap-1">
              <button className="btn !min-h-9" onClick={() => onOpen(inv)}>Open</button>
              <button className="btn btn-ghost !min-h-9" onClick={() => onDuplicate(inv)}>Copy</button>
              <button className="btn btn-ghost !min-h-9 text-red-700" onClick={() => onDelete(inv)}>Delete</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
