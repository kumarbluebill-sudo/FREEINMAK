"use client";
import { useEffect, useRef, useState } from "react";
import { makePdf, nameFor, saveBlob } from "@/lib/itin/export.ts";
import { decodeShare, type SharePayload } from "@/lib/itin/share.ts";
import { DocStyles, Flow, Pages } from "./Doc";

export default function ShareView() {
  const [data, setData] = useState<SharePayload | null | "bad">(null);
  const [busy, setBusy] = useState(false);
  const pagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const read = () => decodeShare(location.hash.slice(1)).then((p) => setData(p ?? "bad"));
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  if (data === null) return <div className="mk-app grid place-items-center min-h-screen text-[#6b6253]">Opening the itinerary…</div>;
  if (data === "bad")
    return (
      <div className="mk-app grid place-items-center min-h-screen p-6 text-center">
        <div>
          <h1 className="font-display text-2xl mb-2">This link is incomplete</h1>
          <p className="text-[#6b6253] mb-4">Ask your travel agent to send the link again, or to send the PDF.</p>
          <a className="btn btn-dark" href="/itinerary">Make your own itinerary</a>
        </div>
      </div>
    );

  const { it, a } = data;
  const pdf = async () => {
    if (!pagesRef.current) return;
    setBusy(true);
    try {
      saveBlob(await makePdf(pagesRef.current), nameFor(it, "pdf"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mk-share">
      <DocStyles />
      <div className="no-print mk-share-bar">
        <span className="mr-auto truncate">{a.name ? `From ${a.name}` : "Your itinerary"}</span>
        <button className="btn btn-dark !min-h-9" disabled={busy} onClick={pdf}>{busy ? "Making PDF…" : "Download PDF"}</button>
      </div>
      <Flow it={it} a={a} />
      {/* Off-screen A4 pages, used only to make the PDF. */}
      <div aria-hidden="true" style={{ position: "absolute", left: -30000, top: 0 }}>
        <Pages it={it} a={a} pagesRef={pagesRef} />
      </div>
      <p className="no-print mk-share-made">
        Made with the free itinerary maker by <a href="/itinerary">MK Solutions</a>.
      </p>
    </div>
  );
}
