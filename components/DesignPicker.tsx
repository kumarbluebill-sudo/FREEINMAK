"use client";
import { LAYOUTS, LAYOUT_KEYS, THEMES, THEME_KEYS } from "@/lib/themes.ts";
import type { LayoutKey, ThemeKey } from "@/lib/types.ts";

/** Small drawing of each page design, in the chosen colours. */
function Thumb({ k, p, t }: { k: LayoutKey; p: string; a: string; t: string }) {
  const g = "#dfe3ea";
  const ink = "#1f2937";
  const b = "#c9cfd8";
  const rows = (y0: number) => [0, 1, 2, 3].map((i) => <rect key={i} x="9" y={y0 + i * 6.5} width="82" height="3" rx="1" fill={g} />);
  return (
    <svg viewBox="0 0 100 130" aria-hidden="true" className="thumbsvg">
      <rect width="100" height="130" fill="#fff" />
      {k === "classic" && (<>
        <rect width="100" height="2.4" fill={p} />
        <rect x="9" y="8" width="11" height="11" rx="2" fill={t} /><rect x="23" y="9" width="26" height="4" rx="1" fill={ink} /><rect x="23" y="15" width="20" height="2.4" rx="1" fill={g} />
        <rect x="64" y="9" width="27" height="5" rx="1" fill={p} /><rect x="72" y="16" width="19" height="2.4" rx="1" fill={g} />
        <rect x="9" y="25" width="82" height="9" fill="#fff" stroke={b} strokeWidth=".6" />
        {[29.5, 50, 70.5].map((x) => <line key={x} x1={x} y1="25" x2={x} y2="34" stroke={b} strokeWidth=".6" />)}
        <rect x="9" y="34" width="82" height="18" fill="#fff" stroke={b} strokeWidth=".6" /><line x1="50" y1="34" x2="50" y2="52" stroke={b} strokeWidth=".6" />
        <rect x="9" y="57" width="82" height="5" fill={p} />{rows(65)}
        <rect x="60" y="93" width="31" height="6" fill={t} /><rect x="60" y="93" width="31" height="1.2" fill={p} />
      </>)}
      {k === "executive" && (<>
        <rect x="9" y="9" width="10" height="10" rx="2" fill={t} /><rect x="22" y="12" width="24" height="4" rx="1" fill={ink} /><rect x="74" y="11" width="17" height="5" rx="1" fill={g} />
        <rect x="9" y="27" width="40" height="8" rx="1" fill={ink} />
        <rect x="9" y="39" width="20" height="5" rx="1" fill={p} /><rect x="31" y="40" width="22" height="3" rx="1" fill={g} />
        <rect x="9" y="49" width="82" height=".6" fill={g} />
        {[9, 38, 67].map((x) => <g key={x}><rect x={x} y="53" width="12" height="2.4" fill={g} /><rect x={x} y="57" width="22" height="3" fill={ink} opacity=".6" /></g>)}
        <rect x="9" y="68" width="82" height=".8" fill={ink} />{rows(72)}
        <rect x="60" y="102" width="31" height="1.2" fill={ink} /><rect x="76" y="105" width="15" height="4" rx="1" fill={p} />
      </>)}
      {k === "brand" && (<>
        <rect width="100" height="26" fill={p} />
        <rect x="9" y="7" width="12" height="12" rx="2.5" fill="#fff" /><rect x="24" y="9" width="26" height="4" rx="1" fill="#fff" />
        <rect x="64" y="9" width="27" height="5" rx="1" fill="#fff" />
        <rect y="26" width="100" height="10" fill={t} /><rect x="70" y="28.5" width="21" height="5" rx="1" fill={p} />
        <rect x="9" y="41" width="34" height="3" fill={g} /><rect x="56" y="41" width="34" height="3" fill={g} />
        <rect x="9" y="58" width="82" height="5" rx="2" fill={t} />{rows(66)}
        <rect x="60" y="96" width="31" height="6" rx="2" fill={p} />
        <rect y="126" width="100" height="4" fill={p} />
      </>)}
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
