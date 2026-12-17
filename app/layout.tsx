import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const grotesk = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-grotesk" });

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
    <html lang="en" className={`${inter.variable} ${grotesk.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
