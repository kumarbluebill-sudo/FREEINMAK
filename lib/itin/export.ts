"use client";
import type { Agency, Itinerary } from "./types.ts";
import { DOC_CSS, PAGE_H, PAGE_W } from "./docCss.ts";
import { fileName } from "./calc.ts";

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const pageNodes = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>(".it-page"));

async function fontCss(root: HTMLElement) {
  const { getFontEmbedCSS } = await import("html-to-image");
  try {
    return await getFontEmbedCSS(root);
  } catch {
    return "";
  }
}

const capOpts = (fontEmbedCSS: string, pixelRatio: number) => ({
  pixelRatio,
  width: PAGE_W,
  height: PAGE_H,
  backgroundColor: "#ffffff",
  cacheBust: false,
  fontEmbedCSS,
  // The page sits inside a scaled preview; draw it at its real size.
  style: { transform: "none", margin: "0" },
});

export async function makePdf(root: HTMLElement): Promise<Blob> {
  const [{ toJpeg }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
  const pages = pageNodes(root);
  const fonts = await fontCss(root);
  const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4", compress: true });
  for (let i = 0; i < pages.length; i++) {
    const img = await toJpeg(pages[i], { ...capOpts(fonts, 2), quality: 0.9 });
    if (i > 0) pdf.addPage("a4", "p");
    pdf.addImage(img, "JPEG", 0, 0, 210, 297, undefined, "FAST");
  }
  return pdf.output("blob");
}

/** All pages stacked into one tall image, sized to stay inside phone canvas limits. */
export async function makeImage(root: HTMLElement): Promise<Blob> {
  const { toCanvas } = await import("html-to-image");
  const pages = pageNodes(root);
  const fonts = await fontCss(root);
  const ratio = Math.max(0.8, Math.min(1.6, Math.sqrt(15_000_000 / (PAGE_W * PAGE_H * pages.length)), 30_000 / (PAGE_H * pages.length)));
  const gap = Math.round(16 * ratio);
  const out = document.createElement("canvas");
  out.width = Math.round(PAGE_W * ratio);
  out.height = Math.round(PAGE_H * ratio) * pages.length + gap * (pages.length - 1);
  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("This browser could not draw the image.");
  ctx.fillStyle = "#ece6da";
  ctx.fillRect(0, 0, out.width, out.height);
  for (let i = 0; i < pages.length; i++) {
    const c = await toCanvas(pages[i], capOpts(fonts, ratio));
    ctx.drawImage(c, 0, i * (Math.round(PAGE_H * ratio) + gap), out.width, Math.round(PAGE_H * ratio));
  }
  return await new Promise<Blob>((res, rej) => out.toBlob((b) => (b ? res(b) : rej(new Error("The image could not be made."))), "image/png"));
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);

/** A single self-contained web page (styles and photos inside) that opens in any browser. */
export async function makeHtml(it: Itinerary, a: Agency): Promise<Blob> {
  const [{ renderToStaticMarkup }, { Flow }, React] = await Promise.all([
    import("react-dom/server"),
    import("@/components/itin/Doc"),
    import("react"),
  ]);
  const body = renderToStaticMarkup(React.createElement(Flow, { it, a }));
  const title = esc([it.title || it.destination || "Itinerary", a.name].filter(Boolean).join(" | "));
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;1,9..144,500&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap" rel="stylesheet">
<style>body{margin:0;background:#efe9dd}${DOC_CSS}</style></head>
<body>${body}</body></html>`;
  return new Blob([html], { type: "text/html;charset=utf-8" });
}

export function makeText(text: string): Blob {
  return new Blob([text], { type: "text/plain;charset=utf-8" });
}

export const nameFor = (it: Itinerary, ext: string) => fileName(it, ext);

/** On phones, hands a file to the share sheet (WhatsApp, Gmail and so on). */
export async function shareFile(blob: Blob, name: string, title: string): Promise<"shared" | "unsupported" | "cancelled"> {
  const file = new File([blob], name, { type: blob.type });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (!nav.share || !nav.canShare?.({ files: [file] })) return "unsupported";
  try {
    await nav.share({ files: [file], title });
    return "shared";
  } catch {
    return "cancelled";
  }
}
