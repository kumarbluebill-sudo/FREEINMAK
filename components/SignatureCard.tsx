"use client";
import { useEffect, useRef, useState } from "react";
import { cleanSignature, readFile, trimSignature, type Ink } from "@/lib/image.ts";

/** Signature for the invoice: take a photo, upload a picture, or draw it with a finger. */
export default function SignatureCard({ value, onChange }: { value: string; onChange: (dataUrl: string) => void }) {
  const [raw, setRaw] = useState(""); // the photo as taken, kept so the clean-up can be redone
  const [ink, setInk] = useState<Ink>("blue");
  const [strength, setStrength] = useState(1);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [drawing, setDrawing] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const process = async (src: string, i: Ink, s: number, clean: boolean) => {
    setBusy(true);
    setErr("");
    try {
      onChange(clean ? await cleanSignature(src, i, s) : await trimSignature(src));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (file?: File) => {
    if (!file) return;
    if (file.size > 20_000_000) { setErr("Please use a picture under 20 MB."); return; }
    try {
      const src = await readFile(file);
      setRaw(src);
      await process(src, ink, strength, true);
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const redo = (i: Ink, s: number) => {
    setInk(i);
    setStrength(s);
    if (raw) process(raw, i, s, true);
  };

  return (
    <section className="card">
      <div className="cardhead"><b>Signature</b>{value && <span className="pill ok">On invoices</span>}</div>
      <p className="hint">Sign on white paper with a dark pen and take a photo. The paper is removed so only your signature shows on the invoice.</p>
      <div className="sigbox" aria-live="polite">
        {busy ? <span className="hint">Cleaning the picture…</span> : value ? <img src={value} alt="Your signature" /> : <span className="hint">No signature yet</span>}
      </div>
      {err && <p className="msg err" role="alert">{err}</p>}
      <div className="btnrow">
        <button type="button" onClick={() => cameraRef.current?.click()}>Take photo</button>
        <button type="button" onClick={() => fileRef.current?.click()}>Upload picture</button>
        <button type="button" onClick={() => setDrawing(true)}>Draw</button>
        {value && <button type="button" className="ghost danger" onClick={() => { onChange(""); setRaw(""); }}>Remove</button>}
      </div>
      <input ref={cameraRef} className="sr-only" type="file" accept="image/*" capture="environment" tabIndex={-1} onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
      <input ref={fileRef} className="sr-only" type="file" accept="image/*" tabIndex={-1} onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
      {raw && (
        <div className="sigopts">
          <div className="seg" role="group" aria-label="Ink colour">
            {(["blue", "black", "original"] as Ink[]).map((k) => (
              <button key={k} type="button" aria-pressed={ink === k} onClick={() => redo(k, strength)}>
                {k === "blue" ? "Blue ink" : k === "black" ? "Black ink" : "As photo"}
              </button>
            ))}
          </div>
          <div className="seg" role="group" aria-label="Line thickness">
            <button type="button" aria-pressed={strength < 1} onClick={() => redo(ink, 0.85)}>Thinner</button>
            <button type="button" aria-pressed={strength === 1} onClick={() => redo(ink, 1)}>Normal</button>
            <button type="button" aria-pressed={strength > 1} onClick={() => redo(ink, 1.2)}>Bolder</button>
          </div>
        </div>
      )}
      {drawing && <DrawPad onCancel={() => setDrawing(false)} onDone={(src) => { setDrawing(false); setRaw(""); process(src, ink, 1, false); }} />}
    </section>
  );
}

function DrawPad({ onCancel, onDone }: { onCancel: () => void; onDone: (src: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [empty, setEmpty] = useState(true);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ratio = Math.min(3, window.devicePixelRatio || 1);
    const r = c.getBoundingClientRect();
    c.width = Math.round(r.width * ratio);
    c.height = Math.round(r.height * ratio);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.scale(ratio, ratio);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = "#102a6e";
  }, []);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = pos(e);
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!last.current) return;
    const ctx = e.currentTarget.getContext("2d");
    if (!ctx) return;
    const p = pos(e);
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
    setEmpty(false);
  };
  const up = () => { last.current = null; };
  const clear = () => {
    const c = ref.current;
    c?.getContext("2d")?.clearRect(0, 0, c.width, c.height);
    setEmpty(true);
  };

  return (
    <div className="drawpad">
      <canvas ref={ref} className="padcanvas" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label="Draw your signature here" />
      <div className="btnrow">
        <button type="button" className="ghost" onClick={clear}>Clear</button>
        <button type="button" className="ghost" onClick={onCancel}>Cancel</button>
        <button type="button" className="primary" disabled={empty} onClick={() => ref.current && onDone(ref.current.toDataURL("image/png"))}>Use signature</button>
      </div>
    </div>
  );
}
