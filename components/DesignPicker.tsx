"use client";
import { LAYOUTS, LAYOUT_KEYS, THEMES, THEME_KEYS } from "@/lib/themes.ts";
import type { LayoutKey, ThemeKey } from "@/lib/types.ts";

/** Small drawing of each page design, in the chosen colours. */
function Thumb({ k, p, a, t }: { k: LayoutKey; p: string; a: string; t: string }) {
  const g = "#d7dce4";
  const rows = [70, 78, 86, 94].map((y) => <rect key={y} x="10" y={y} width="80" height="4" rx="1" fill={k === "stripe" && y % 16 === 6 ? t : g} />);
  return (
    <svg viewBox="0 0 100 130" aria-hidden="true" className="thumbsvg">
      <rect width="100" height="130" fill="#fff" />
      {k === "classic" && (<>
        <rect x="10" y="10" width="14" height="14" rx="3" fill={a} /><rect x="28" y="12" width="28" height="5" rx="1" fill={p} /><rect x="28" y="20" width="20" height="3" rx="1" fill={g} />
        <rect x="64" y="11" width="26" height="6" rx="1" fill={p} /><rect x="72" y="20" width="18" height="3" rx="1" fill={g} />
        <rect x="10" y="30" width="80" height="1.6" fill={p} />
        <rect x="10" y="38" width="30" height="3" fill={g} /><rect x="56" y="38" width="30" height="3" fill={g} />
        <rect x="10" y="60" width="80" height="6" fill={t} />
      </>)}
      {k === "modern" && (<>
        <rect width="100" height="32" fill={p} /><rect x="9" y="8" width="18" height="16" rx="3" fill="#fff" />
        <rect x="31" y="11" width="26" height="5" rx="1" fill="#fff" opacity=".9" /><rect x="64" y="12" width="26" height="6" rx="1" fill="#fff" />
        <rect x="10" y="38" width="38" height="16" rx="3" fill={t} /><rect x="52" y="38" width="38" height="16" rx="3" fill={t} />
        <rect x="10" y="60" width="80" height="6" fill={p} />
      </>)}
      {k === "minimal" && (<>
        <rect x="10" y="12" width="34" height="6" rx="1" fill={p} /><rect x="66" y="13" width="24" height="3" rx="1" fill={a} />
        <rect x="10" y="30" width="80" height=".8" fill={g} />
        <rect x="10" y="38" width="30" height="3" fill={g} /><rect x="56" y="38" width="30" height="3" fill={g} />
        <rect x="10" y="64" width="80" height="1.2" fill={p} />
      </>)}
      {k === "boxed" && (<>
        <rect x="6" y="6" width="88" height="9" fill={t} stroke="#555" strokeWidth=".8" /><rect x="34" y="9" width="32" height="3" fill={p} />
        <rect x="6" y="15" width="88" height="20" fill="none" stroke="#555" strokeWidth=".8" /><line x1="60" y1="15" x2="60" y2="35" stroke="#555" strokeWidth=".8" />
        <rect x="6" y="35" width="88" height="20" fill="none" stroke="#555" strokeWidth=".8" /><line x1="50" y1="35" x2="50" y2="55" stroke="#555" strokeWidth=".8" />
        <rect x="6" y="55" width="88" height="44" fill="none" stroke="#555" strokeWidth=".8" />
        {[20, 62, 76].map((x) => <line key={x} x1={x} y1="55" x2={x} y2="99" stroke="#555" strokeWidth=".6" />)}
        <line x1="6" y1="62" x2="94" y2="62" stroke="#555" strokeWidth=".6" />
      </>)}
      {k === "elegant" && (<>
        <circle cx="50" cy="14" r="7" fill={a} /><rect x="30" y="25" width="40" height="5" rx="1" fill={p} />
        <rect x="10" y="36" width="80" height=".8" fill={a} /><rect x="38" y="39" width="24" height="3" fill={p} /><rect x="10" y="45" width="80" height=".8" fill={a} />
        <rect x="10" y="60" width="80" height=".8" fill={p} /><rect x="10" y="66" width="80" height=".8" fill={p} />
      </>)}
      {k === "stripe" && (<>
        <rect width="9" height="130" fill={p} />
        <rect x="16" y="11" width="28" height="5" rx="1" fill={p} /><rect x="64" y="11" width="26" height="6" rx="1" fill={a} />
        <rect x="16" y="30" width="74" height="1.6" fill={a} />
        <rect x="16" y="38" width="28" height="3" fill={g} /><rect x="58" y="38" width="28" height="3" fill={g} />
        <rect x="16" y="60" width="74" height="6" fill={p} />
      </>)}
      {k !== "boxed" && rows}
      <rect x="58" y="108" width="32" height="7" fill={k === "minimal" || k === "elegant" ? t : k === "stripe" ? a : p} />
    </svg>
  );
}

export default function DesignPicker({ layout, theme, onLayout, onTheme }: {
  layout: LayoutKey; theme: ThemeKey; onLayout: (k: LayoutKey) => void; onTheme: (k: ThemeKey) => void;
}) {
  const th = THEMES[theme] ?? THEMES.navy;
  return (
    <>
      <section className="card">
        <div className="cardhead"><b>Invoice design</b><span className="pill">{LAYOUT_KEYS.length} designs</span></div>
        <p className="hint">Pick how the page is laid out. Every design works with every colour and every download.</p>
        <div className="layouts">
          {LAYOUT_KEYS.map((k) => (
            <button key={k} type="button" className="layoutopt" aria-pressed={layout === k} onClick={() => onLayout(k)}>
              <Thumb k={k} p={th.primary} a={th.accent} t={th.tint} />
              <span className="lo-txt"><b>{LAYOUTS[k].label}</b><small>{LAYOUTS[k].about}</small></span>
            </button>
          ))}
        </div>
      </section>
      <section className="card">
        <div className="cardhead"><b>Colours</b><span className="pill">{THEME_KEYS.length} themes</span></div>
        <p className="hint">Your choice is kept for every new invoice.</p>
        <div className="themes">
          {THEME_KEYS.map((k) => {
            const t = THEMES[k];
            return (
              <button key={k} type="button" className="themeopt" aria-pressed={theme === k} onClick={() => onTheme(k)}>
                <span className="swatch" aria-hidden="true">
                  <i style={{ background: t.primary }} />
                  <i style={{ background: t.accent }} />
                  <i style={{ background: t.tint }} />
                </span>
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}
