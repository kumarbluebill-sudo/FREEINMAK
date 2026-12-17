import type { Agency, Itinerary } from "./types.ts";

export interface SharePayload {
  v: 1;
  it: Itinerary;
  a: Agency;
}

const isData = (s: string) => s.startsWith("data:");
const b64url = (bytes: Uint8Array) => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const unb64url = (s: string) => {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
};

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const body = new Response(bytes as BodyInit).body;
  if (!body) throw new Error("Streams are not supported here.");
  const res = new Response(body.pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}

/**
 * Packs the itinerary into the part of a link after "#", so nothing is stored on a server.
 * Photos stay out to keep the link short; a small logo is kept.
 */
export async function encodeShare(it: Itinerary, a: Agency): Promise<{ hash: string; droppedPhotos: boolean }> {
  let dropped = !!it.coverPhoto || it.days.some((d) => d.photo);
  const slim: SharePayload = {
    v: 1,
    it: { ...it, coverPhoto: "", days: it.days.map((d) => ({ ...d, photo: "" })) },
    a: {
      ...a,
      logo: a.logo && (!isData(a.logo) || a.logo.length < 24_000) ? a.logo : "",
      // Bank details travel only in the documents, never in a link.
      accountNo: "", ifsc: "", bankName: "", accountName: "", upi: "",
      inclusions: "", exclusions: "", paymentTerms: "", cancellation: "", terms: "",
    },
  };
  if (a.logo && !slim.a.logo) dropped = true;
  const json = new TextEncoder().encode(JSON.stringify(slim));
  const packed = await pipe(json, new CompressionStream("deflate-raw"));
  return { hash: `d=${b64url(packed)}`, droppedPhotos: dropped };
}

export async function decodeShare(hash: string): Promise<SharePayload | null> {
  const m = /(?:^|[#&])d=([A-Za-z0-9_-]+)/.exec(hash);
  if (!m) return null;
  try {
    const bytes = await pipe(unb64url(m[1]), new DecompressionStream("deflate-raw"));
    const p = JSON.parse(new TextDecoder().decode(bytes)) as SharePayload;
    return p && p.v === 1 && p.it && p.a ? p : null;
  } catch {
    return null;
  }
}
