"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { makeImage, makePdf, safeName, saveBlob, shareFile } from "@/lib/export.ts";
import { makeDocx } from "@/lib/invoiceDocx.ts";
import { invoiceCsv, whatsappText } from "@/lib/invoiceText.ts";
import type { Business, Invoice } from "@/lib/types.ts";

type Fmt = "pdf" | "print" | "docx" | "png" | "jpg" | "csv" | "text";

const OPTIONS: { key: Fmt; name: string; ext: string; use: string }[] = [
  { key: "pdf", name: "PDF", ext: "A4", use: "The usual choice for email and WhatsApp." },
  { key: "print", name: "Print or Save as PDF", ext: "sharp text", use: "Opens your print window. Pick Save as PDF for text you can select." },
  { key: "docx", name: "Word", ext: ".docx", use: "Make more changes in Word or Google Docs." },
  { key: "png", name: "Image", ext: ".png", use: "A sharp picture of the invoice for chats and status." },
  { key: "jpg", name: "Image, small file", ext: ".jpg", use: "Smaller picture that sends quickly on slow networks." },
  { key: "csv", name: "Excel sheet", ext: ".csv", use: "Line items and GST totals for your accountant or Tally entry." },
  { key: "text", name: "WhatsApp message", ext: "text", use: "Invoice summary with the amount due and how to pay." },
];

export default function DownloadSheet({ inv, biz, sheetRef, onClose, flash }: {
  inv: Invoice; biz: Business; sheetRef: RefObject<HTMLDivElement | null>; onClose: () => void; flash: (m: string) => void;
}) {
  const [busy, setBusy] = useState<Fmt | null>(null);
  const [error, setError] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);
  const canShare = typeof navigator !== "undefined" && "canShare" in navigator;
  const base = [inv.number, inv.customer.name];

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    boxRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); prev?.focus?.(); };
  }, [onClose]);

  const node = () => {
    const n = sheetRef.current?.querySelector<HTMLElement>(".sheet");
    if (!n) throw new Error("The invoice preview is not ready yet. Try again in a moment.");
    return n;
  };

  const build = async (f: Fmt): Promise<{ blob: Blob; name: string }> => {
    if (f === "pdf") return { blob: await makePdf(node()), name: safeName(base, "pdf") };
    if (f === "png") return { blob: await makeImage(node(), "image/png"), name: safeName(base, "png") };
    if (f === "jpg") return { blob: await makeImage(node(), "image/jpeg"), name: safeName(base, "jpg") };
    if (f === "docx") return { blob: await makeDocx(inv, biz), name: safeName(base, "docx") };
    if (f === "csv") return { blob: new Blob([invoiceCsv(inv, biz)], { type: "text/csv;charset=utf-8" }), name: safeName(base, "csv") };
    return { blob: new Blob([whatsappText(inv, biz)], { type: "text/plain;charset=utf-8" }), name: safeName(base, "txt") };
  };

  const run = async (f: Fmt, mode: "download" | "share" = "download") => {
    setError("");
    if (f === "print") {
      onClose();
      const prev = document.title;
      document.title = safeName(base, "pdf").replace(/\.pdf$/, "");
      setTimeout(() => {
        try { window.print(); } catch { flash("Printing is blocked here. Open the tool in its own tab."); }
        document.title = prev;
      }, 80);
      return;
    }
    setBusy(f);
    try {
      const out = await build(f);
      if (mode === "share") {
        const r = await shareFile(out.blob, out.name, `Invoice ${inv.number}`);
        if (r === "unsupported") { saveBlob(out.blob, out.name); flash("Saved to your downloads"); }
      } else {
        saveBlob(out.blob, out.name);
        flash(`${OPTIONS.find((o) => o.key === f)?.name} downloaded`);
      }
    } catch (e) {
      setError((e as Error).message || "That download did not work. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(whatsappText(inv, biz));
      flash("Message copied. Paste it in WhatsApp.");
    } catch {
      setError("This browser blocked copying. Use Download instead.");
    }
  };

  return (
    <div className="no-print guide" onClick={onClose}>
      <div ref={boxRef} role="dialog" aria-modal="true" aria-labelledby="dl-title" tabIndex={-1} className="guidebox" onClick={(e) => e.stopPropagation()}>
        <div className="row between">
          <h2 id="dl-title">Download or send</h2>
          <button type="button" className="ghost x" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <p className="hint">Everything is made in your browser. Nothing is uploaded.</p>
        {error && <p className="msg err" role="alert">{error}</p>}
        <ul className="formats">
          {OPTIONS.map((o) => (
            <li key={o.key} className="format">
              <div className="format-txt">
                <b>{o.name} <small>{o.ext}</small></b>
                <span>{o.use}</span>
              </div>
              <div className="row">
                {o.key === "text" ? (
                  <>
                    <button type="button" onClick={copyText}>Copy</button>
                    <a className="btn ghost" href={`https://wa.me/?text=${encodeURIComponent(whatsappText(inv, biz))}`} target="_blank" rel="noopener">WhatsApp</a>
                  </>
                ) : (
                  <>
                    <button type="button" className={o.key === "pdf" ? "primary" : ""} disabled={busy !== null} onClick={() => run(o.key)}>
                      {busy === o.key ? "Making…" : o.key === "print" ? "Print" : "Download"}
                    </button>
                    {canShare && (o.key === "pdf" || o.key === "png" || o.key === "jpg") && (
                      <button type="button" className="ghost" disabled={busy !== null} onClick={() => run(o.key, "share")}>Share</button>
                    )}
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
