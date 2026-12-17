import type { Agency, Day, Hotel, Itinerary, PriceLine, Transfer } from "./types.ts";

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const emptyAgency = (): Agency => ({
  name: "",
  tagline: "",
  logo: "",
  phone: "",
  whatsapp: "",
  email: "",
  website: "",
  address: "",
  gstin: "",
  bankName: "",
  accountName: "",
  accountNo: "",
  ifsc: "",
  upi: "",
  inclusions: [
    "Accommodation on twin sharing in the hotels listed",
    "Daily breakfast at the hotel",
    "All transfers and sightseeing by private AC vehicle",
    "Driver allowance, toll, parking and fuel",
  ].join("\n"),
  exclusions: [
    "Air or rail fare unless listed",
    "Entry tickets, camera fees and activity charges",
    "Lunch, dinner and personal expenses",
    "Anything not listed under inclusions",
  ].join("\n"),
  paymentTerms: "50% advance to confirm the booking. Balance 15 days before the travel date.",
  cancellation: [
    "30 days or more before travel: 10% of the package cost",
    "15 to 29 days before travel: 50% of the package cost",
    "Less than 15 days before travel: no refund",
  ].join("\n"),
  terms: [
    "Hotels and rates are subject to availability at the time of booking.",
    "Check-in from 2 PM and check-out by 11 AM, as per hotel policy.",
    "Sightseeing may change because of weather, traffic or local rules.",
  ].join("\n"),
});

export const newDay = (title = "", overnight = ""): Day => ({
  id: uid(), title, overnight, details: "", breakfast: true, lunch: false, dinner: false, photo: "",
});

export const newHotel = (): Hotel => ({ id: uid(), city: "", name: "", category: "", roomType: "", mealPlan: "CP", nights: 1 });

export const newTransfer = (): Transfer => ({ id: uid(), mode: "cab", from: "", to: "", date: "", details: "" });

export const newPrice = (): PriceLine => ({ id: uid(), label: "", unit: "per_adult", qty: 1, rate: 0 });

export function newItinerary(a: Agency, number = 1): Itinerary {
  return {
    id: uid(),
    ref: `TRIP-${String(number).padStart(4, "0")}`,
    title: "",
    destination: "",
    guestName: "",
    guestPhone: "",
    startDate: today(),
    adults: 2,
    children: 0,
    infants: 0,
    rooms: 1,
    coverPhoto: "",
    intro: "",
    days: [newDay("Arrival", ""), newDay("", ""), newDay("Departure", "")],
    hotels: [newHotel()],
    transfers: [],
    currency: "INR",
    prices: [{ ...newPrice(), label: "Package cost", qty: 2 }],
    discount: 0,
    taxLabel: "GST",
    taxRate: 5,
    showPrices: true,
    showPerPerson: true,
    validUntil: "",
    inclusions: a.inclusions,
    exclusions: a.exclusions,
    paymentTerms: a.paymentTerms,
    cancellation: a.cancellation,
    terms: a.terms,
    notes: "",
    theme: "gold",
    updatedAt: Date.now(),
  };
}

/** A filled example so a first-time user sees what the output looks like. */
export function sampleItinerary(a: Agency): Itinerary {
  const base = newItinerary(a, 1);
  const d = (title: string, overnight: string, details: string, b = true, l = false, dn = false) => ({
    ...newDay(title, overnight), details, breakfast: b, lunch: l, dinner: dn,
  });
  return {
    ...base,
    ref: "SAMPLE",
    title: "Kerala backwaters and hills",
    destination: "Kerala",
    guestName: "Mr. Arun and family",
    adults: 2,
    children: 1,
    rooms: 1,
    intro: "A relaxed six-day loop through tea country, spice gardens and the backwaters, with a night on a private houseboat.",
    days: [
      d("Arrive in Cochin", "Cochin",
        "Our driver meets you at Cochin airport or railway station. Afternoon walk through Fort Kochi: the Chinese fishing nets, St. Francis Church and Jew Town. Evening Kathakali show (optional).", false),
      d("Cochin to Munnar", "Munnar",
        "Drive up into the Western Ghats, stopping at Cheeyappara and Valara waterfalls. Check in and spend the evening at leisure among the tea gardens."),
      d("Munnar sightseeing", "Munnar",
        "Visit Eravikulam National Park for the Nilgiri tahr, then the Tea Museum, Mattupetty Dam and Echo Point."),
      d("Munnar to Thekkady", "Thekkady",
        "Drive to Thekkady through cardamom estates. Spice plantation walk in the afternoon and an optional elephant ride or Kalaripayattu show."),
      d("Thekkady to Alleppey houseboat", "Alleppey",
        "Board a private houseboat by noon and cruise the backwaters past paddy fields and village life. Lunch, evening tea and dinner on board.", true, true, true),
      d("Depart from Cochin", "",
        "Check out after breakfast and drive to Cochin airport or railway station for your journey home."),
    ],
    hotels: [
      { id: "h1", city: "Cochin", name: "Fort House Hotel", category: "3 star", roomType: "Deluxe", mealPlan: "CP", nights: 1 },
      { id: "h2", city: "Munnar", name: "Tea Valley Resort", category: "4 star", roomType: "Valley view", mealPlan: "CP", nights: 2 },
      { id: "h3", city: "Thekkady", name: "Spice Village Stay", category: "3 star", roomType: "Cottage", mealPlan: "CP", nights: 1 },
      { id: "h4", city: "Alleppey", name: "Premium houseboat", category: "Private", roomType: "AC bedroom", mealPlan: "AP", nights: 1 },
    ],
    transfers: [
      { id: "t1", mode: "cab", from: "Cochin airport", to: "Cochin airport", date: "", details: "Private Innova Crysta for all 6 days, with driver" },
    ],
    prices: [
      { id: "p1", label: "Package cost", unit: "per_adult", qty: 2, rate: 18500 },
      { id: "p2", label: "Package cost (child with extra bed)", unit: "per_child", qty: 1, rate: 9500 },
    ],
    discount: 1000,
  };
}
