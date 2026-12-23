"use client";

/** Image helpers for the logo and the signature. Everything runs in the browser; nothing is uploaded. */

function readFile(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(new Error("This file could not be read."));
    r.readAsDataURL(file);
  });
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  try {
    await img.decode();
  } catch {
    throw new Error("This picture could not be opened. Try a JPG or PNG file.");
  }
  return img;
}

function canvasFor(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("This browser could not process the picture.");
  return { c, ctx };
}

/** Crops away transparent edges and leaves a little padding. Returns null when nothing is left. */
function trimTransparent(src: HTMLCanvasElement, pad = 6, alphaMin = 24): HTMLCanvasElement | null {
  const ctx = src.getContext("2d", { willReadFrequently: true });
  if (!ctx) return src;
  const { width: w, height: h } = src;
  const d = ctx.getImageData(0, 0, w, h).data;
  const rows = new Uint32Array(h);
  const cols = new Uint32Array(w);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > alphaMin) {
        rows[y]++;
        cols[x]++;
      }
    }
  }
  // Ignore stray specks: a row or column needs a few inked pixels to count.
  const need = 2;
  let top = 0, bottom = h - 1, left = 0, right = w - 1;
  while (top < h && rows[top] < need) top++;
  while (bottom > top && rows[bottom] < need) bottom--;
  while (left < w && cols[left] < need) left++;
  while (right > left && cols[right] < need) right--;
  if (top >= h || left >= w) return null;
  const cw = right - left + 1 + pad * 2;
  const ch = bottom - top + 1 + pad * 2;
  const { c, ctx: out } = canvasFor(cw, ch);
  out.drawImage(src, left, top, right - left + 1, bottom - top + 1, pad, pad, right - left + 1, bottom - top + 1);
  return c;
}

/** Scales the canvas down so it fits inside maxW x maxH. */
function fit(src: HTMLCanvasElement, maxW: number, maxH: number): HTMLCanvasElement {
  const k = Math.min(1, maxW / src.width, maxH / src.height);
  if (k >= 1) return src;
  const { c, ctx } = canvasFor(src.width * k, src.height * k);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

function hasTransparency(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const d = ctx.getImageData(0, 0, w, h).data;
  for (let i = 3; i < d.length; i += 16) if (d[i] < 250) return true;
  return false;
}

/**
 * Logo: any size of photo or file is scaled to a sharp but light picture.
 * Transparent logos stay transparent (PNG); others become a small JPG.
 */
export async function prepareLogo(file: File): Promise<string> {
  if (file.size > 15_000_000) throw new Error("Please use a logo under 15 MB.");
  const img = await loadImage(await readFile(file));
  const w0 = img.naturalWidth || 600, h0 = img.naturalHeight || 240;
  const k = Math.min(1, 900 / w0, 400 / h0);
  const { c, ctx } = canvasFor(w0 * k, h0 * k);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, c.width, c.height);
  if (hasTransparency(ctx, c.width, c.height)) {
    const trimmed = trimTransparent(c, 2, 8) ?? c;
    return trimmed.toDataURL("image/png");
  }
  return c.toDataURL("image/jpeg", 0.92);
}

export type Ink = "original" | "blue" | "black";
const INK: Record<Exclude<Ink, "original">, [number, number, number]> = { blue: [16, 42, 110], black: [17, 17, 17] };

/**
 * Signature from a phone photo or a scan: the paper is made transparent, the pen strokes kept,
 * and the picture cropped tight around the signature.
 * Works with uneven light by comparing each pixel with the brightness of the paper around it.
 */
export async function cleanSignature(src: string, ink: Ink = "blue", strength = 1): Promise<string> {
  const img = await loadImage(src);
  const w0 = img.naturalWidth || 800, h0 = img.naturalHeight || 300;
  const k = Math.min(1, 1400 / w0, 1000 / h0);
  const { c, ctx } = canvasFor(w0 * k, h0 * k);
  const w = c.width, h = c.height;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const id = ctx.getImageData(0, 0, w, h);
  const d = id.data;

  // Brightness of the paper: a heavily blurred small copy of the picture.
  const sw = Math.max(8, Math.round(w / 24)), sh = Math.max(8, Math.round(h / 24));
  const small = canvasFor(sw, sh);
  small.ctx.filter = "blur(2px)";
  small.ctx.drawImage(c, 0, 0, sw, sh);
  // A max filter on the small copy so dark strokes don't pull the paper level down.
  const sd = small.ctx.getImageData(0, 0, sw, sh).data;
  const lumSmall = new Float32Array(sw * sh);
  for (let i = 0; i < sw * sh; i++) lumSmall[i] = 0.299 * sd[i * 4] + 0.587 * sd[i * 4 + 1] + 0.114 * sd[i * 4 + 2];
  const bg = new Float32Array(sw * sh);
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      let m = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const yy = Math.min(sh - 1, Math.max(0, y + dy)), xx = Math.min(sw - 1, Math.max(0, x + dx));
          m = Math.max(m, lumSmall[yy * sw + xx]);
        }
      }
      bg[y * sw + x] = m;
    }
  }

  const edgeX = Math.round(w * 0.02), edgeY = Math.round(h * 0.02);
  const lo = 0.62 / strength, hi = 0.86;
  for (let y = 0; y < h; y++) {
    const by = Math.min(sh - 1, Math.floor((y / h) * sh));
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const paper = Math.max(60, bg[by * sw + Math.min(sw - 1, Math.floor((x / w) * sw))]);
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const r = lum / paper; // 1 = paper, lower = ink
      let a = r >= hi ? 0 : r <= lo ? 1 : (hi - r) / (hi - lo);
      if (x < edgeX || x >= w - edgeX || y < edgeY || y >= h - edgeY) a = 0; // photo edges, table, shadows
      if (ink !== "original") {
        const [cr, cg, cb] = INK[ink];
        d[i] = cr; d[i + 1] = cg; d[i + 2] = cb;
      }
      d[i + 3] = Math.round(a * 255);
    }
  }
  ctx.putImageData(id, 0, 0);
  const trimmed = trimTransparent(c, 8, 40);
  if (!trimmed) throw new Error("No signature found in this picture. Sign with a dark pen on white paper and try again.");
  return fit(trimmed, 700, 240).toDataURL("image/png");
}

/** For an already clean picture (a transparent PNG or a drawn signature): crop and scale only. */
export async function trimSignature(src: string): Promise<string> {
  const img = await loadImage(src);
  const { c, ctx } = canvasFor(img.naturalWidth || 600, img.naturalHeight || 200);
  ctx.drawImage(img, 0, 0);
  const trimmed = trimTransparent(c, 8, 24);
  if (!trimmed) throw new Error("The signature is empty.");
  return fit(trimmed, 700, 240).toDataURL("image/png");
}

export { readFile };
