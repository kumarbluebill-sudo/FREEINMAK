import type { Metadata } from "next";
import ItineraryApp from "@/components/itin/ItineraryApp";

export const metadata: Metadata = {
  title: "Free Travel Itinerary Maker with Your Agency Branding | PDF, Word, Image, Link",
  description:
    "Make a branded day-wise travel itinerary with hotels, transfers, inclusions and package price. Download it as PDF, Word, PNG image or web page, or send a share link and WhatsApp text. Free, no sign-up.",
  keywords: [
    "free itinerary maker",
    "travel itinerary maker for travel agents",
    "tour itinerary PDF",
    "itinerary format for tour operators",
    "holiday package itinerary template",
  ],
};

export default function Page() {
  return <ItineraryApp />;
}
