"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { makeDocx } from "@/lib/itin/docx.ts";
import { makeHtml, makeImage, makePdf, makeText, nameFor, saveBlob, shareFile } from "@/lib/itin/export.ts";
import { encodeShare } from "@/lib/itin/share.ts";
import { whatsappText } from "@/lib/itin/text.ts";
import type { Agency, Itinerary } from "@/lib/itin/types.ts";

type Fmt = "pdf" | "docx" | "png" | "html" | "link" | "text" | "print";

const OPTIONS: { key: Fmt; name: string; ext: string; use: string }[] = [
  { key: "pdf", name: "PDF", ext: "A4 pages", use: "The usual choice for email and WhatsApp." },
  { key: "docx", name: "Word", ext: ".docx", use: "Make more changes in Word or Google Docs." },
  { key: "png", name: "Image", ext: ".png", use: "All pages in one picture, easy to view in a chat." },
  { key: "html", name: "Web page", ext: ".html", use: "One file that opens in any browser, even offline." },
  { key: "link", name: "Share link", ext: "link", use: "A link the guest opens on the phone. Photos and bank details stay out." },
  { key: "text", name: "WhatsApp text", ext: "message", use: "The plan as a message you can paste in a chat." },
  { key: "print", name: "Print", ext: "printer", use: "Print on paper, or pick Save as PDF for sharp text." },
];

export default function DownloadSheet({ it, a, pagesRef, onClose, flash }: {
  it: Itinerary; a: Agency; pagesRef: RefObject<HTMLDivElement | null>; onClose: () => void; flash: (m: string) => void;
}) {
  const [busy, setBusy] = useState<Fmt | null>(null);
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [linkNote, setLinkNote] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const canShareFiles = typeof navigator !== "undefined" && "canShare" in navigator;

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [onClose]);

  const build = async (f: Fmt): Promise<{ blob: Blob; name: string } | null> => {
    const root = pagesRef.current;
    if (f === "pdf") {
      if (!root) throw new Error("Open the preview once, then try again.");
      return { blob: await makePdf(root), name: nameFor(it, "pdf") };
    }
    if (f === "png") {
      if (!root) throw new Error("Open the preview once, then try again.");
      return { blob: await makeImage(root), name: nameFor(it, "png") };
    }
    if (f === "docx") return { blob: await makeDocx(it, a), name: nameFor(it, "docx") };
    if (f === "html") return { blob: await makeHtml(it, a), name: nameFor(it, "html") };
    if (f === "text") return { blob: makeText(whatsappText(it, a)), name: nameFor(it, "txt") };
    return null;
  };

  const run = async (f: Fmt, mode: "download" | "share" = "download") => {
    setError("");
    if (f === "print") {
      onClose();
      const prev = document.title;
      document.title = nameFor(it, "pdf").replace(/\.pdf$/, "");
      setTimeout(() => {
        try { window.print(); } catch { flash("Printing is blocked here. Open the tool in its own tab."); }
        document.title = prev;
      }, 80);
      return;
    }
    if (f === "link") {
      setBusy(f);
      try {
        const { hash, droppedPhotos } = await encodeShare(it, a);
        const url = `${location.origin}/itinerary/view#${hash}`;
        setLink(url);
        setLinkNote(droppedPhotos ? "Photos are not in the link. Send the PDF when photos matter." : "");
        try { await navigator.clipboard.writeText(url); flash("Link copied"); } catch { /* the link is shown to copy by hand */ }
      } catch {
        setError("This browser cannot make a share link. Try Chrome, Edge, Safari or Firefox.");
      } finally {
        setBusy(null);
      }
      return;
    }
    setBusy(f);
    try {
      const out = await build(f);
      if (!out) return;
      if (mode === "share") {
        const r = await shareFile(out.blob, out.name, it.title || "Itinerary");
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
      await navigator.clipboard.writeText(whatsappText(it, a));
      flash("Message copied. Paste it in WhatsApp.");
    } catch {
      setError("This browser blocked copying. Use Download instead.");
    }
  };

  return (
    <div className="no-print mk-sheet-back" onClick={onClose}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dl-title"
        tabIndex={-1}
        className="mk-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3 mb-1">
          <h2 id="dl-title" className="mk-sheet-title mr-auto">Download or send</h2>
          <button className="mk-icon !w-9 !h-9" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <p className="text-[13px] text-[#6b6253] mb-4">Everything is made in your browser. Nothing is uploaded.</p>
        {error && <p className="mk-note mb-3" role="alert">{error}</p>}
        <ul className="mk-formats">
          {OPTIONS.map((o) => (
            <li key={o.key} className="mk-format">
              <div className="min-w-0">
                <div className="mk-format-name">{o.name} <span>{o.ext}</span></div>
                <p>{o.use}</p>
                {o.key === "link" && link && (
                  <div className="mt-2">
                    <input className="input !text-[13px]" readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Share link" />
                    {linkNote && <p className="mt-1">{linkNote}</p>}
                  </div>
                )}
              </div>
              <div className="mk-format-act">
                {o.key === "link" ? (
                  <>
                    <button className="btn !min-h-9" disabled={busy !== null} onClick={() => run("link")}>{busy === "link" ? "Making…" : link ? "Copy again" : "Copy link"}</button>
                    {link && <a className="btn btn-ghost !min-h-9" href={link} target="_blank" rel="noopener">Open</a>}
                  </>
                ) : o.key === "text" ? (
                  <>
                    <button className="btn !min-h-9" onClick={copyText}>Copy</button>
                    <a className="btn btn-ghost !min-h-9" href={`https://wa.me/?text=${encodeURIComponent(whatsappText(it, a))}`} target="_blank" rel="noopener">WhatsApp</a>
                  </>
                ) : (
                  <>
                    <button className={`btn !min-h-9 ${o.key === "pdf" ? "btn-dark" : ""}`} disabled={busy !== null} onClick={() => run(o.key)}>
                      {busy === o.key ? "Making…" : o.key === "print" ? "Print" : "Download"}
                    </button>
                    {canShareFiles && (o.key === "pdf" || o.key === "png") && (
                      <button className="btn btn-ghost !min-h-9" disabled={busy !== null} onClick={() => run(o.key, "share")}>Share</button>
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
