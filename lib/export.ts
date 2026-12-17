"use client";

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

export function safeName(parts: (string | undefined)[], ext: string) {
  const base = parts.filter(Boolean).join(" ").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 60);
  return `${base || "invoice"}.${ext}`;
}

const A4_W = 794; // px at 96 dpi
const A4_H = 1123;

/** Draws the invoice sheet onto a canvas at its real size, whatever the preview scale. */
async function sheetCanvas(node: HTMLElement, pixelRatio: number): Promise<HTMLCanvasElement> {
  const { toCanvas, getFontEmbedCSS } = await import("html-to-image");
  let fontEmbedCSS = "";
  try { fontEmbedCSS = await getFontEmbedCSS(node); } catch { /* system fonts are used instead */ }
  return toCanvas(node, {
    pixelRatio,
    width: A4_W,
    height: Math.max(A4_H, node.offsetHeight),
    backgroundColor: "#ffffff",
    fontEmbedCSS,
    style: { transform: "none", margin: "0", boxShadow: "none" },
  });
}

/** A4 PDF file. A long invoice runs on to more pages. */
export async function makePdf(node: HTMLElement): Promise<Blob> {
  const [{ jsPDF }, canvas] = await Promise.all([import("jspdf"), sheetCanvas(node, 2)]);
  const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4", compress: true });
  const pagePx = Math.round((canvas.width * A4_H) / A4_W);
  const pages = Math.max(1, Math.ceil((canvas.height - 4) / pagePx));
  const slice = document.createElement("canvas");
  slice.width = canvas.width;
  slice.height = pagePx;
  const ctx = slice.getContext("2d");
  if (!ctx) throw new Error("This browser could not make the PDF.");
  for (let i = 0; i < pages; i++) {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, slice.width, slice.height);
    ctx.drawImage(canvas, 0, -i * pagePx);
    if (i > 0) pdf.addPage("a4", "p");
    pdf.addImage(slice.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, 210, 297, undefined, "FAST");
  }
  return pdf.output("blob");
}

export async function makeImage(node: HTMLElement, type: "image/png" | "image/jpeg"): Promise<Blob> {
  const canvas = await sheetCanvas(node, 2);
  return new Promise<Blob>((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("The image could not be made."))), type, 0.92),
  );
}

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
