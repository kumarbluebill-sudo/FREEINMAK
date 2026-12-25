"use client";
import { LAYOUTS, LAYOUT_KEYS, THEMES, THEME_KEYS } from "@/lib/themes.ts";
import type { LayoutKey, ThemeKey } from "@/lib/types.ts";

/** Small drawing of each page design, in the chosen colours. */
function Thumb({ k, p, a, t }: { k: LayoutKey; p: string; a: string; t: string }) {
  const g = "#dfe3ea";
  const ink = "#1f2937";
  const rows = (x: number, w: number, y0: number, zebra?: string) =>
    [0, 1, 2, 3].map((i) => <rect key={i} x={x} y={y0 + i * 7} width={w} height="3.4" rx="1.2" fill={zebra && i % 2 ? zebra : g} />);
  const tiles = (y: number, fill: string, stroke?: string) =>
    [10, 31, 52, 73].map((x) => <rect key={x} x={x} y={y} width="17" height="9" rx="2.2" fill={fill} stroke={stroke} strokeWidth={stroke ? 0.6 : 0} />);
  return (
    <svg viewBox="0 0 100 130" aria-hidden="true" className="thumbsvg">
      <rect width="100" height="130" fill={k === "cards" ? "#f1f4f8" : "#fff"} />
      {k === "fresh" && (<>
        <defs><linearGradient id="fg" x1="0" x2="1"><stop offset="0" stopColor={p} /><stop offset="1" stopColor={a} /></linearGradient></defs>
        <rect width="100" height="2.6" fill="url(#fg)" />
        <rect x="10" y="10" width="12" height="12" rx="3" fill={t} /><rect x="25" y="12" width="26" height="4" rx="1" fill={ink} /><rect x="25" y="18.5" width="18" height="2.4" rx="1" fill={g} />
        <rect x="66" y="10" width="14" height="2" rx="1" fill={a} /><rect x="60" y="14" width="30" height="6" rx="1.5" fill={p} />
        <rect x="10" y="28" width="80" height="10" rx="3" fill="#f3f5f8" /><rect x="64" y="28" width="26" height="10" rx="3" fill={p} />
        {tiles(44, t)}
        <rect x="10" y="59" width="80" height="1" fill={p} />{rows(10, 80, 63)}
        <rect x="60" y="96" width="30" height="7" rx="2" fill={p} />
      </>)}
      {k === "bold" && (<>
        <rect width="100" height="36" fill={p} /><circle cx="100" cy="0" r="34" fill="#fff" opacity=".12" />
        <rect x="9" y="9" width="15" height="14" rx="3" fill="#fff" /><rect x="27" y="12" width="24" height="4" rx="1" fill="#fff" opacity=".95" />
        <rect x="60" y="11" width="30" height="7" rx="1.5" fill="#fff" />
        <rect x="12" y="30" width="76" height="12" rx="3" fill="#fff" stroke={g} strokeWidth=".6" /><rect x="64" y="30" width="24" height="12" rx="3" fill={p} />
        {tiles(48, t)}
        <rect x="10" y="62" width="80" height="5" rx="2" fill={p} />{rows(10, 80, 70, "#f2f4f7")}
        <rect x="60" y="100" width="30" height="7" rx="2" fill={p} />
      </>)}
      {k === "cards" && (<>
        <rect x="7" y="7" width="86" height="20" rx="4" fill="#fff" stroke={g} strokeWidth=".6" />
        <rect x="11" y="11" width="11" height="11" rx="2.5" fill={t} /><rect x="25" y="13" width="24" height="4" rx="1" fill={ink} /><rect x="62" y="12" width="26" height="6" rx="1.5" fill={p} />
        <rect x="7" y="30" width="86" height="9" rx="4" fill="#fff" stroke={g} strokeWidth=".6" /><rect x="66" y="30" width="27" height="9" rx="4" fill={p} />
        <rect x="7" y="42" width="42" height="13" rx="4" fill="#fff" stroke={g} strokeWidth=".6" /><rect x="51" y="42" width="42" height="13" rx="4" fill="#fff" stroke={g} strokeWidth=".6" />
        {[7, 29, 51, 73].map((x) => <g key={x}><rect x={x} y="58" width="20" height="9" rx="2.5" fill="#fff" stroke={g} strokeWidth=".6" /><rect x={x} y="58" width="20" height="1.6" fill={a} /></g>)}
        <rect x="7" y="70" width="86" height="30" rx="4" fill="#fff" stroke={g} strokeWidth=".6" /><rect x="7" y="70" width="86" height="6" rx="3" fill={t} />{rows(11, 78, 79)}
        <rect x="55" y="104" width="38" height="12" rx="4" fill="#fff" stroke={g} strokeWidth=".6" /><rect x="58" y="108" width="32" height="5" rx="2" fill={p} />
      </>)}
      {k === "mono" && (<>
        <rect x="10" y="10" width="4" height="4" fill={a} /><rect x="16" y="10.5" width="16" height="2.4" rx="1" fill={ink} />
        <rect x="10" y="16" width="46" height="10" rx="1" fill="#111" />
        <rect x="68" y="11" width="22" height="3.6" rx="1" fill={ink} /><rect x="74" y="17" width="16" height="2.4" rx="1" fill={g} />
        <rect x="10" y="31" width="80" height=".7" fill="#111" />
        <rect x="10" y="35" width="14" height="2.4" fill={g} /><rect x="30" y="35" width="14" height="2.4" fill={g} /><rect x="68" y="34" width="22" height="5" rx="1" fill={a} />
        <rect x="10" y="42" width="80" height=".7" fill="#111" />
        {[10, 31, 52, 73].map((x) => <g key={x}><rect x={x} y="47" width=".9" height="9" fill="#111" /><rect x={x + 3} y="49" width="12" height="2.4" fill={g} /></g>)}
        <rect x="10" y="62" width="80" height=".7" fill="#111" />{rows(10, 80, 66)}
        <rect x="60" y="98" width="30" height="1.2" fill="#111" /><rect x="74" y="101" width="16" height="4" rx="1" fill={a} />
      </>)}
      {k === "wave" && (<>
        <ellipse cx="44" cy="-4" rx="78" ry="50" fill={p} /><ellipse cx="36" cy="-5" rx="78" ry="48" fill={t} />
        <rect x="10" y="10" width="12" height="12" rx="3" fill="#fff" /><rect x="25" y="12" width="24" height="4" rx="1" fill={ink} />
        <rect x="66" y="11" width="24" height="6" rx="1.5" fill={p} />
        {[10, 34, 58].map((x, i) => <rect key={x} x={x} y="30" width={i === 2 ? 32 : 21} height="7" rx="3.5" fill={i === 2 ? p : "#fff"} stroke={i === 2 ? undefined : g} strokeWidth=".6" />)}
        {tiles(50, t)}
        <rect x="10" y="64" width="80" height="5" rx="2.5" fill={t} />{rows(10, 80, 72)}
        <rect x="58" y="102" width="32" height="7" rx="3.5" fill={p} />
      </>)}
      {k === "compact" && (<>
        <rect x="6" y="6" width="88" height="18" rx="3" fill="#fff" stroke="#c6ced9" strokeWidth=".6" />
        <rect x="9" y="9" width="11" height="11" rx="2" fill={t} /><rect x="23" y="11" width="22" height="3.6" rx="1" fill={ink} /><rect x="66" y="11" width="24" height="5" rx="1" fill={p} />
        <rect x="6" y="24" width="88" height="7" fill="#fff" stroke="#c6ced9" strokeWidth=".6" /><rect x="70" y="24" width="24" height="7" fill={p} />
        <rect x="6" y="31" width="88" height="14" fill="#fff" stroke="#c6ced9" strokeWidth=".6" /><line x1="50" y1="31" x2="50" y2="45" stroke="#c6ced9" strokeWidth=".6" />
        <rect x="6" y="45" width="88" height="6" fill="#f3f5f8" stroke="#c6ced9" strokeWidth=".6" />
        <rect x="6" y="51" width="88" height="6" fill={t} stroke="#c6ced9" strokeWidth=".6" />
        <rect x="6" y="57" width="88" height="36" fill="#fff" stroke="#c6ced9" strokeWidth=".6" />
        {[16, 58, 74].map((x) => <line key={x} x1={x} y1="51" x2={x} y2="93" stroke="#c6ced9" strokeWidth=".5" />)}
        {[63, 69, 75, 81, 87].map((y) => <line key={y} x1="6" y1={y} x2="94" y2={y} stroke="#e1e6ed" strokeWidth=".5" />)}
        <rect x="6" y="93" width="88" height="16" fill="#fff" stroke="#c6ced9" strokeWidth=".6" /><rect x="60" y="99" width="30" height="6" fill={p} />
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
