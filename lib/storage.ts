import { layoutOf } from "./themes.ts";
import { STARTER_ITEMS, newItem, uid } from "./presets.ts";
import type { BizType, Business, Customer, Invoice, Trip } from "./types.ts";

const B_BIZ = "fim.business.v1";
const B_INV = "fim.invoices.v1";
const B_DRAFT = "fim.draft.v1";

// Each signed-in account keeps its own data in this browser. Data saved before sign-in
// (the old keys without an account id) is picked up the first time an account opens.
let owner = "";
export const setStorageOwner = (id: string) => { owner = id; };
const key = (base: string) => (owner ? `${base}:${owner}` : base);
function rawGet(base: string): string | null {
  try {
    return localStorage.getItem(key(base)) ?? (owner ? localStorage.getItem(base) : null);
  } catch {
    return null;
  }
}

export const emptyBusiness = (): Business => ({
  name: "",
  tagline: "",
  logo: "",
  address: "",
  state: "33",
  gstin: "",
  pan: "",
  phone: "",
  email: "",
  website: "",
  licence: "",
  bankName: "",
  accountName: "",
  accountNo: "",
  ifsc: "",
  upi: "",
  terms:
    "1. Payment due as per the date shown.\n2. Cancellation and refund as per our booking policy.\n3. Hotel and transport are subject to availability at the time of confirmation.",
  signatory: "",
  invoicePrefix: "INV-",
  nextNumber: 1,
  bizType: "tour",
  theme: "navy",
  layout: "classic",
  signature: "",
});

export const emptyCustomer = (): Customer => ({
  name: "", company: "", address: "", state: "", gstin: "", pan: "", phone: "", email: "",
});

export const emptyTrip = (): Trip => ({
  bookingRef: "", destination: "", startDate: "", endDate: "",
  adults: 1, children: 0, infants: 0, passengers: "",
  checkIn: "", checkOut: "", roomType: "", roomNos: "", rooms: 1, plan: "",
  pickup: "", drop: "", tripType: "", vehicleNo: "", vehicleType: "", driver: "", startKm: 0, endKm: 0,
});

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function newInvoice(biz: Business, bizType: BizType = biz.bizType): Invoice {
  return {
    id: uid(),
    docType: biz.gstin ? "tax" : "bos",
    bizType,
    number: `${biz.invoicePrefix}${String(biz.nextNumber).padStart(4, "0")}`,
    date: today(),
    dueDate: "",
    placeOfSupply: biz.state,
    customer: { ...emptyCustomer(), state: biz.state },
    trip: emptyTrip(),
    items: STARTER_ITEMS[bizType].map(newItem),
    tcsEnabled: false,
    tcsRate: 2,
    advance: 0,
    roundOff: true,
    notes: "",
    updatedAt: Date.now(),
  };
}

function read<T>(base: string, fallback: T): T {
  try {
    const raw = rawGet(base);
    return raw ? { ...(fallback as object), ...JSON.parse(raw) } as T : fallback;
  } catch {
    return fallback;
  }
}

function write(base: string, value: unknown) {
  try {
    localStorage.setItem(key(base), JSON.stringify(value));
  } catch {
    /* storage full or blocked: the app still works for this session */
  }
}

export const loadBusiness = (): Business => {
  const b: Business = { ...emptyBusiness(), ...read<Partial<Business>>(B_BIZ, {}) };
  return { ...b, layout: layoutOf(b.layout) };
};
export const saveBusiness = (b: Business) => write(B_BIZ, b);

export function loadInvoices(): Invoice[] {
  try {
    const raw = rawGet(B_INV);
    return raw ? (JSON.parse(raw) as Invoice[]) : [];
  } catch {
    return [];
  }
}
export const saveInvoices = (list: Invoice[]) => write(B_INV, list);

export function loadDraft(): Invoice | null {
  try {
    const raw = rawGet(B_DRAFT);
    return raw ? (JSON.parse(raw) as Invoice) : null;
  } catch {
    return null;
  }
}
export const saveDraft = (inv: Invoice) => write(B_DRAFT, inv);
