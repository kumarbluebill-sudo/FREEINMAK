import type { BizType, Item, ItemKind } from "./types.ts";

/**
 * Default SAC codes and GST rates. These are starting points only:
 * every value stays editable on the invoice, and the business should
 * confirm rates with its tax adviser.
 */
export interface Preset {
  kind: ItemKind;
  label: string;
  sac: string;
  unit: string;
  gstRate: number;
  passThrough: boolean;
  autoGst?: boolean;
  hint: string;
}

export const PRESETS: Preset[] = [
  {
    kind: "tour_domestic",
    label: "Tour package (India)",
    sac: "998552",
    unit: "pax",
    gstRate: 5,
    passThrough: false,
    hint: "Tour operator service: 5% on the gross package without ITC, or 18% with full ITC.",
  },
  {
    kind: "tour_international",
    label: "Tour package (overseas)",
    sac: "998552",
    unit: "pax",
    gstRate: 5,
    passThrough: false,
    hint: "Overseas package: TCS applies on sale to a resident buyer (2% from 1 April 2026).",
  },
  {
    kind: "hotel_room",
    label: "Hotel room tariff",
    sac: "996311",
    unit: "room-night",
    gstRate: 5,
    passThrough: false,
    autoGst: true,
    hint: "Up to ₹7,500 per room per day: 5% without ITC. Above ₹7,500: 18%.",
  },
  {
    kind: "flight",
    label: "Air ticket (fare)",
    sac: "996425",
    unit: "pax",
    gstRate: 0,
    passThrough: true,
    hint: "Fare collected for the airline as pure agent. Airline's own GST is part of the fare.",
  },
  {
    kind: "rail",
    label: "Train ticket (fare)",
    sac: "996421",
    unit: "pax",
    gstRate: 0,
    passThrough: true,
    hint: "Fare collected for the railway as pure agent.",
  },
  {
    kind: "bus",
    label: "Bus ticket (fare)",
    sac: "996422",
    unit: "pax",
    gstRate: 0,
    passThrough: true,
    hint: "Fare collected for the bus operator as pure agent.",
  },
  {
    kind: "cab",
    label: "Cab / trip fare",
    sac: "996601",
    unit: "trip",
    gstRate: 5,
    passThrough: false,
    hint: "Passenger transport by motor vehicle: 5% without ITC, or 18% with ITC.",
  },
  {
    kind: "visa",
    label: "Visa fee",
    sac: "",
    unit: "pax",
    gstRate: 0,
    passThrough: true,
    hint: "Embassy or VFS fee collected on behalf of the customer.",
  },
  {
    kind: "insurance",
    label: "Travel insurance premium",
    sac: "",
    unit: "pax",
    gstRate: 0,
    passThrough: true,
    hint: "Premium collected for the insurer. Check the insurer's GST treatment.",
  },
  {
    kind: "service_fee",
    label: "Service / booking fee",
    sac: "998551",
    unit: "nos",
    gstRate: 18,
    passThrough: false,
    hint: "Your own fee or commission for booking: 18%.",
  },
  {
    kind: "food",
    label: "Food & beverage",
    sac: "996331",
    unit: "nos",
    gstRate: 5,
    passThrough: false,
    hint: "Restaurant service: 5% without ITC. Hotels with rooms above ₹7,500 charge 18%.",
  },
  {
    kind: "extra_bed",
    label: "Extra bed",
    sac: "996311",
    unit: "night",
    gstRate: 5,
    passThrough: false,
    hint: "Part of accommodation; follows the room's rate.",
  },
  {
    kind: "laundry",
    label: "Laundry",
    sac: "999712",
    unit: "nos",
    gstRate: 18,
    passThrough: false,
    hint: "Laundry service: 18%.",
  },
  {
    kind: "km_charge",
    label: "Kilometre charge",
    sac: "996601",
    unit: "km",
    gstRate: 5,
    passThrough: false,
    hint: "Charge per km. Passenger transport by cab: 5% without ITC, or 18% with ITC.",
  },
  {
    kind: "driver_bata",
    label: "Driver bata",
    sac: "996601",
    unit: "day",
    gstRate: 5,
    passThrough: false,
    hint: "Driver allowance is part of the cab service, so it takes the trip's GST rate.",
  },
  {
    kind: "toll_parking",
    label: "Toll and parking",
    sac: "",
    unit: "nos",
    gstRate: 0,
    passThrough: true,
    hint: "Paid on the customer's behalf at actuals, so no GST. Keep the receipts.",
  },
  {
    kind: "waiting",
    label: "Waiting / night charge",
    sac: "996601",
    unit: "hr",
    gstRate: 5,
    passThrough: false,
    hint: "Part of the cab service, so it takes the trip's GST rate.",
  },
  {
    kind: "service",
    label: "Service charge",
    sac: "",
    unit: "nos",
    gstRate: 18,
    passThrough: false,
    hint: "Any service you provide. Add its SAC code and the GST rate that applies.",
  },
  {
    kind: "goods",
    label: "Product / goods",
    sac: "",
    unit: "nos",
    gstRate: 18,
    passThrough: false,
    hint: "Goods you sell. Put the HSN code in the HSN / SAC box and pick its GST rate.",
  },
  {
    kind: "other",
    label: "Other charge",
    sac: "",
    unit: "nos",
    gstRate: 18,
    passThrough: false,
    hint: "Set the SAC and rate that apply.",
  },
];

export const presetFor = (kind: ItemKind) =>
  PRESETS.find((p) => p.kind === kind) ?? PRESETS[PRESETS.length - 1];

export const HOTEL_RATE_LIMIT = 7500;

/** GST rate for hotel accommodation based on the per-unit per-day tariff. */
export const hotelGstRate = (tariffPerDay: number) =>
  tariffPerDay <= HOTEL_RATE_LIMIT ? 5 : 18;

let counter = 0;
export const uid = () =>
  Date.now().toString(36) + (counter++).toString(36) + Math.random().toString(36).slice(2, 6);

export function newItem(kind: ItemKind): Item {
  const p = presetFor(kind);
  return {
    id: uid(),
    kind,
    description: p.label,
    sac: p.sac,
    qty: 1,
    unit: p.unit,
    rate: 0,
    discount: 0,
    gstRate: p.gstRate,
    autoGst: !!p.autoGst,
    passThrough: p.passThrough,
  };
}

/** Hotels and resorts invoice a stay (check-in, check-out, rooms); the rest invoice a trip or job. */
export const isStay = (b: BizType) => b === "hotel" || b === "resort";

/** Which line types to offer first for each kind of business. */
export const KINDS_BY_BIZ: Record<BizType, ItemKind[]> = {
  agency: ["flight", "rail", "bus", "hotel_room", "visa", "insurance", "service_fee", "tour_domestic", "tour_international", "cab", "other"],
  tour: ["tour_domestic", "tour_international", "hotel_room", "cab", "flight", "visa", "insurance", "service_fee", "other"],
  hotel: ["hotel_room", "extra_bed", "food", "laundry", "cab", "other"],
  resort: ["hotel_room", "extra_bed", "food", "tour_domestic", "cab", "laundry", "other"],
  cab: ["cab", "km_charge", "driver_bata", "toll_parking", "waiting", "other"],
  other: ["service", "goods", "service_fee", "cab", "hotel_room", "other"],
};

export const STARTER_ITEMS: Record<BizType, ItemKind[]> = {
  agency: ["flight", "service_fee"],
  tour: ["tour_domestic"],
  hotel: ["hotel_room"],
  resort: ["hotel_room"],
  cab: ["cab", "toll_parking"],
  other: ["service"],
};

export const BIZ_LABEL: Record<BizType, string> = {
  agency: "Travel agency",
  tour: "Tour operator",
  hotel: "Hotel",
  resort: "Resort",
  cab: "Cab / taxi owner",
  other: "Others",
};
