export type BizType = "agency" | "tour" | "hotel" | "resort" | "cab" | "other";
export type ThemeKey =
  | "navy" | "teal" | "charcoal" | "bold" | "emerald" | "royal"
  | "maroon" | "saffron" | "purple" | "sky" | "rose" | "black" | "terracotta";
/** Invoice page design (the arrangement of the page, not its colours). */
export type LayoutKey = "fresh" | "bold" | "cards" | "mono" | "wave" | "compact";
export type DocType = "tax" | "proforma" | "bos";

export type ItemKind =
  | "tour_domestic"
  | "tour_international"
  | "hotel_room"
  | "flight"
  | "rail"
  | "bus"
  | "cab"
  | "visa"
  | "insurance"
  | "service_fee"
  | "food"
  | "extra_bed"
  | "laundry"
  | "km_charge"
  | "driver_bata"
  | "toll_parking"
  | "waiting"
  | "service"
  | "goods"
  | "other";

export interface Business {
  name: string;
  tagline: string;
  logo: string; // data URL
  address: string;
  state: string; // GST state code
  gstin: string;
  pan: string;
  phone: string;
  email: string;
  website: string;
  licence: string; // IATA / IATO / Ministry of Tourism approval etc.
  bankName: string;
  accountName: string;
  accountNo: string;
  ifsc: string;
  upi: string;
  terms: string;
  signatory: string;
  invoicePrefix: string;
  nextNumber: number;
  bizType: BizType;
  theme: ThemeKey; // invoice colours
  layout: LayoutKey; // invoice page design
  signature: string; // data URL (transparent PNG)
}

export interface Customer {
  name: string;
  company: string;
  address: string;
  state: string;
  gstin: string;
  pan: string;
  phone: string;
  email: string;
}

export interface Trip {
  bookingRef: string;
  destination: string;
  startDate: string;
  endDate: string;
  adults: number;
  children: number;
  infants: number;
  passengers: string; // one name per line
  // hotel stay
  checkIn: string;
  checkOut: string;
  roomType: string;
  roomNos: string;
  rooms: number;
  plan: string; // EP / CP / MAP / AP
  // cab trip sheet
  pickup?: string;
  drop?: string;
  tripType?: string; // one way / round trip / local
  vehicleNo?: string;
  vehicleType?: string;
  driver?: string;
  startKm?: number;
  endKm?: number;
}

export interface Item {
  id: string;
  kind: ItemKind;
  description: string;
  sac: string;
  qty: number;
  unit: string;
  rate: number;
  discount: number; // flat amount on the line
  gstRate: number;
  autoGst: boolean; // hotel rooms: pick 5% or 18% from the tariff
  passThrough: boolean; // collected on behalf of the customer (pure agent); no GST
}

export interface Invoice {
  id: string;
  docType: DocType;
  bizType: BizType;
  number: string;
  date: string;
  dueDate: string;
  placeOfSupply: string;
  customer: Customer;
  trip: Trip;
  items: Item[];
  tcsEnabled: boolean;
  tcsRate: number;
  advance: number;
  roundOff: boolean;
  notes: string;
  paid?: boolean; // shows a PAID stamp
  updatedAt: number;
}
