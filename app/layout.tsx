import type { Metadata, Viewport } from "next";
import { DM_Sans, Sora } from "next/font/google";
import "./globals.css";
import { guardScript } from "@/lib/guard.ts";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm" });
const sora = Sora({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-sora" });

export const metadata: Metadata = {
  metadataBase: new URL("https://www.mksolutionsind.com"),
  alternates: { canonical: "/free-invoice-maker" },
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
    <html lang="en" className={`${dmSans.variable} ${sora.variable}`}>
      <body className="font-sans antialiased">
        {!process.env.PREVIEW_BUILD && <script dangerouslySetInnerHTML={{ __html: guardScript }} />}
        {children}
      </body>
    </html>
  );
}
