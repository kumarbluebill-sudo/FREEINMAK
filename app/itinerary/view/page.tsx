import type { Metadata } from "next";
import ShareView from "@/components/itin/ShareView";

export const metadata: Metadata = {
  title: "Your travel itinerary",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ShareView />;
}
