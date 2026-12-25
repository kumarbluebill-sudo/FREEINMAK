import type { LayoutKey, ThemeKey } from "./types.ts";

export interface Theme {
  label: string;
  primary: string; // title, rules, total bar
  accent: string; // small labels
  tint: string; // table header fill
  onPrimary: string; // text on the total bar
}

/** Invoice colour themes. The first six match the MK Itinerary Maker's document themes. */
export const THEMES: Record<ThemeKey, Theme> = {
  navy: { label: "Corporate Navy", primary: "#10294a", accent: "#2b6cb0", tint: "#edf2f8", onPrimary: "#ffffff" },
  teal: { label: "Ocean Teal", primary: "#0d5560", accent: "#1b8a8f", tint: "#e6f2f2", onPrimary: "#ffffff" },
  charcoal: { label: "Charcoal Minimal", primary: "#2a2f36", accent: "#5d6b7a", tint: "#f0f1f3", onPrimary: "#ffffff" },
  bold: { label: "Modern Bold", primary: "#1b2430", accent: "#c8372d", tint: "#f0f2f4", onPrimary: "#ffffff" },
  emerald: { label: "Emerald Executive", primary: "#154734", accent: "#3f7d62", tint: "#eaf2ee", onPrimary: "#ffffff" },
  royal: { label: "Royal Gold", primary: "#1a1a2e", accent: "#b8893b", tint: "#f5efe3", onPrimary: "#f3dfa8" },
  maroon: { label: "Heritage Maroon", primary: "#5e1726", accent: "#b04a5a", tint: "#f7ecee", onPrimary: "#ffffff" },
  saffron: { label: "Saffron Sunrise", primary: "#7c2d0a", accent: "#e0761f", tint: "#fdf0e4", onPrimary: "#ffffff" },
  purple: { label: "Royal Purple", primary: "#35195c", accent: "#7b52ab", tint: "#f1ecf8", onPrimary: "#ffffff" },
  sky: { label: "Sky Blue", primary: "#0b4a7a", accent: "#1f8ad1", tint: "#e8f3fb", onPrimary: "#ffffff" },
  rose: { label: "Rose Blush", primary: "#5a1d3c", accent: "#c4527f", tint: "#fbeef4", onPrimary: "#ffffff" },
  black: { label: "Classic Black", primary: "#111111", accent: "#555555", tint: "#f1f1f1", onPrimary: "#ffffff" },
  terracotta: { label: "Terracotta", primary: "#6e2f1d", accent: "#c0633f", tint: "#f8ede7", onPrimary: "#ffffff" },
};

export const THEME_KEYS = Object.keys(THEMES) as ThemeKey[];

export interface Layout { label: string; about: string }

/** Invoice page designs. Every layout works with every colour theme and every download. */
export const LAYOUTS: Record<LayoutKey, Layout> = {
  fresh: { label: "Fresh", about: "Clean white page, colour bar, amount due up top" },
  bold: { label: "Bold header", about: "Full colour header with a floating summary card" },
  cards: { label: "Soft cards", about: "Every part in its own rounded card" },
  mono: { label: "Mono", about: "Big type, hairlines, black and white with one accent" },
  wave: { label: "Wave", about: "Soft colour top with a curved edge, airy and modern" },
  compact: { label: "Compact GST", about: "Neat grid that fits long bills on one page" },
};

export const LAYOUT_KEYS = Object.keys(LAYOUTS) as LayoutKey[];

/** Older saved choices keep working: each old design maps to its closest new one. */
const LEGACY: Record<string, LayoutKey> = { classic: "fresh", modern: "bold", minimal: "mono", boxed: "compact", elegant: "cards", stripe: "wave" };
export const layoutOf = (k: string | undefined): LayoutKey => (k && k in LAYOUTS ? (k as LayoutKey) : LEGACY[k ?? ""] ?? "fresh");

export function themeVars(k: ThemeKey | undefined): Record<string, string> {
  const t = THEMES[k as ThemeKey] ?? THEMES.navy;
  return { "--inv-primary": t.primary, "--inv-accent": t.accent, "--inv-tint": t.tint, "--inv-on-primary": t.onPrimary };
}
