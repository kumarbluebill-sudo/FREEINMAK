import type { ThemeKey } from "./types.ts";

export interface Theme {
  label: string;
  primary: string; // cover band, headings
  accent: string; // day numbers, rules
  tint: string; // soft panels
  onPrimary: string;
}

export const THEMES: Record<ThemeKey, Theme> = {
  gold: { label: "MK gold", primary: "#1a150e", accent: "#b48a32", tint: "#f7f1e4", onPrimary: "#f6e7c1" },
  navy: { label: "Navy", primary: "#14284a", accent: "#c09a45", tint: "#eef2f8", onPrimary: "#ffffff" },
  teal: { label: "Ocean teal", primary: "#0e4a57", accent: "#d68f2f", tint: "#eaf4f4", onPrimary: "#ffffff" },
  emerald: { label: "Emerald", primary: "#123f2b", accent: "#bd9440", tint: "#ecf4ee", onPrimary: "#f3ead2" },
  charcoal: { label: "Charcoal", primary: "#2b2b2b", accent: "#7d7d7d", tint: "#f3f3f1", onPrimary: "#ffffff" },
};

export const themeVars = (k: ThemeKey): Record<string, string> => {
  const t = THEMES[k] ?? THEMES.gold;
  return { "--it-primary": t.primary, "--it-accent": t.accent, "--it-tint": t.tint, "--it-on-primary": t.onPrimary };
};
