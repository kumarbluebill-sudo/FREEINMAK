"use client";
import { THEMES, THEME_KEYS } from "@/lib/themes.ts";
import type { ThemeKey } from "@/lib/types.ts";

export default function ThemePicker({ value, onChange }: { value: ThemeKey; onChange: (k: ThemeKey) => void }) {
  return (
    <section className="card">
      <div className="cardhead"><b>Invoice theme</b></div>
      <p className="hint">Pick the colours for your invoices. Your choice is kept for every new invoice.</p>
      <div className="themes">
        {THEME_KEYS.map((k) => {
          const t = THEMES[k];
          return (
            <button key={k} type="button" className="themeopt" aria-pressed={value === k} onClick={() => onChange(k)}>
              <span className="swatch" aria-hidden="true">
                <i style={{ background: t.primary }} />
                <i style={{ background: t.accent }} />
                <i style={{ background: t.tint }} />
              </span>
              {t.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
