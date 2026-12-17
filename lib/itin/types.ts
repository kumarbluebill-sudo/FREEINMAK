export type ThemeKey = "gold" | "navy" | "teal" | "emerald" | "charcoal";
export type MealPlan = "EP" | "CP" | "MAP" | "AP" | "AI" | "";
export type TransportMode = "flight" | "train" | "cab" | "bus" | "ferry" | "other";
export type PriceUnit = "per_adult" | "per_child" | "per_person" | "per_room" | "per_vehicle" | "lump_sum";

export interface Agency {
  name: string;
  tagline: string;
  logo: string; // data URL
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  address: string;
  gstin: string;
  bankName: string;
  accountName: string;
  accountNo: string;
  ifsc: string;
  upi: string;
  // Defaults copied into every new itinerary.
  inclusions: string;
  exclusions: string;
  paymentTerms: string;
  cancellation: string;
  terms: string;
}

export interface Day {
  id: string;
  title: string;
  overnight: string; // town where the guest stays that night
  details: string;
  breakfast: boolean;
  lunch: boolean;
  dinner: boolean;
  photo: string; // data URL
}

export interface Hotel {
  id: string;
  city: string;
  name: string;
  category: string; // e.g. 4 star, houseboat
  roomType: string;
  mealPlan: MealPlan;
  nights: number;
}

export interface Transfer {
  id: string;
  mode: TransportMode;
  from: string;
  to: string;
  date: string;
  details: string;
}

export interface PriceLine {
  id: string;
  label: string;
  unit: PriceUnit;
  qty: number;
  rate: number;
}

export interface Itinerary {
  id: string;
  ref: string; // quote number
  title: string;
  destination: string;
  guestName: string;
  guestPhone: string;
  startDate: string;
  adults: number;
  children: number;
  infants: number;
  rooms: number;
  coverPhoto: string;
  intro: string;
  days: Day[];
  hotels: Hotel[];
  transfers: Transfer[];
  currency: string;
  prices: PriceLine[];
  discount: number;
  taxLabel: string;
  taxRate: number;
  showPrices: boolean;
  showPerPerson: boolean;
  validUntil: string;
  inclusions: string;
  exclusions: string;
  paymentTerms: string;
  cancellation: string;
  terms: string;
  notes: string;
  theme: ThemeKey;
  updatedAt: number;
}
