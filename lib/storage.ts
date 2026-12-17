import { STARTER_ITEMS, newItem, uid } from "./presets.ts";
import type { BizType, Business, Customer, Invoice, Trip } from "./types.ts";

const K_BIZ = "fim.business.v1";
const K_INV = "fim.invoices.v1";
const K_DRAFT = "fim.draft.v1";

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
});

export const emptyCustomer = (): Customer => ({
  name: "", company: "", address: "", state: "", gstin: "", pan: "", phone: "", email: "",
});

export const emptyTrip = (): Trip => ({
  bookingRef: "", destination: "", startDate: "", endDate: "",
  adults: 1, children: 0, infants: 0, passengers: "",
  checkIn: "", checkOut: "", roomType: "", roomNos: "", rooms: 1, plan: "",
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

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...(fallback as object), ...JSON.parse(raw) } as T : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: the app still works for this session */
  }
}

export const loadBusiness = (): Business => ({ ...emptyBusiness(), ...read<Partial<Business>>(K_BIZ, {}) });
export const saveBusiness = (b: Business) => write(K_BIZ, b);

export function loadInvoices(): Invoice[] {
  try {
    const raw = localStorage.getItem(K_INV);
    return raw ? (JSON.parse(raw) as Invoice[]) : [];
  } catch {
    return [];
  }
}
export const saveInvoices = (list: Invoice[]) => write(K_INV, list);

export function loadDraft(): Invoice | null {
  try {
    const raw = localStorage.getItem(K_DRAFT);
    return raw ? (JSON.parse(raw) as Invoice) : null;
  } catch {
    return null;
  }
}
export const saveDraft = (inv: Invoice) => write(K_DRAFT, inv);
