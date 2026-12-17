import type { ThemeKey } from "./types.ts";

export interface Theme {
  label: string;
  primary: string; // title, rules, total bar
  accent: string; // small labels
  tint: string; // table header fill
  onPrimary: string; // text on the total bar
}

/** Invoice colour themes, the same palettes as the MK Itinerary Maker's document themes. */
export const THEMES: Record<ThemeKey, Theme> = {
  navy: { label: "Corporate Navy", primary: "#10294a", accent: "#2b6cb0", tint: "#edf2f8", onPrimary: "#ffffff" },
  teal: { label: "Ocean Teal", primary: "#0d5560", accent: "#1b8a8f", tint: "#e6f2f2", onPrimary: "#ffffff" },
  charcoal: { label: "Charcoal Minimal", primary: "#2a2f36", accent: "#5d6b7a", tint: "#f0f1f3", onPrimary: "#ffffff" },
  bold: { label: "Modern Bold", primary: "#1b2430", accent: "#c8372d", tint: "#f0f2f4", onPrimary: "#ffffff" },
  emerald: { label: "Emerald Executive", primary: "#154734", accent: "#3f7d62", tint: "#eaf2ee", onPrimary: "#ffffff" },
  royal: { label: "Royal Gold", primary: "#1a1a2e", accent: "#b8893b", tint: "#f5efe3", onPrimary: "#f3dfa8" },
};

export const THEME_KEYS = Object.keys(THEMES) as ThemeKey[];

export function themeVars(k: ThemeKey | undefined): Record<string, string> {
  const t = THEMES[k as ThemeKey] ?? THEMES.navy;
  return { "--inv-primary": t.primary, "--inv-accent": t.accent, "--inv-tint": t.tint, "--inv-on-primary": t.onPrimary };
}
