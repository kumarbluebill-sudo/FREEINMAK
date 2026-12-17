import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
const fraunces = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-fraunces" });

export const metadata: Metadata = {
  title: "Free Travel Invoice Maker for Travel Agents, Tour Operators and Hotels",
  description:
    "Make GST invoices for tour packages, hotel stays, flights and transfers in minutes. Free for Indian travel agencies, tour operators and hotels. Per-pax pricing, CGST/SGST/IGST, TCS on overseas packages, PDF download.",
  keywords: [
    "travel invoice maker",
    "tour operator invoice format",
    "hotel GST invoice",
    "travel agency bill format",
    "GST invoice for tour package",
    "TCS overseas tour package",
  ],
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${fraunces.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
