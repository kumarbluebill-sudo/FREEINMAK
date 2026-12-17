import { emptyAgency, newItinerary, sampleItinerary } from "./defaults.ts";
import type { Agency, Itinerary } from "./types.ts";

const K_AGENCY = "fim.itin.agency.v1";
const K_LIST = "fim.itin.list.v1";
const K_DRAFT = "fim.itin.draft.v1";
const K_COUNTER = "fim.itin.counter.v1";
const K_INVOICE_BIZ = "fim.business.v1"; // the invoice tool's saved business

function read<T>(k: string): T | null {
  try {
    const s = localStorage.getItem(k);
    return s ? (JSON.parse(s) as T) : null;
  } catch {
    return null;
  }
}

/** Returns false when the browser refused the write (storage full or blocked). */
function write(k: string, v: unknown): boolean {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}

export function loadAgency(): { agency: Agency; fresh: boolean } {
  const saved = read<Partial<Agency>>(K_AGENCY);
  if (saved) return { agency: { ...emptyAgency(), ...saved }, fresh: false };
  // First visit: borrow the details already typed into the invoice tool.
  const biz = read<Record<string, string>>(K_INVOICE_BIZ);
  const a = emptyAgency();
  if (biz) {
    for (const k of ["name", "tagline", "logo", "phone", "email", "website", "address", "gstin", "bankName", "accountName", "accountNo", "ifsc", "upi"] as const) {
      if (typeof biz[k] === "string") a[k] = biz[k];
    }
  }
  return { agency: a, fresh: true };
}

export const saveAgency = (a: Agency) => write(K_AGENCY, a);
export const loadList = () => read<Itinerary[]>(K_LIST) ?? [];
export const saveList = (l: Itinerary[]) => write(K_LIST, l);
export const saveDraft = (it: Itinerary) => write(K_DRAFT, it);

export function loadDraft(a: Agency): Itinerary {
  const d = read<Itinerary>(K_DRAFT);
  if (d) return { ...newItinerary(a), ...d };
  return sampleItinerary(a);
}

export function nextNumber(): number {
  const n = (read<number>(K_COUNTER) ?? 0) + 1;
  write(K_COUNTER, n);
  return n;
}
