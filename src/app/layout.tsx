import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Local Event & Vendor Logistics Coordinator | Warring Digital Solutions",
    template: "%s | Event Logistics Coordinator",
  },
  description:
    "Coordinate multi-vendor event schedules, arrival windows, interactive venue floorplans, and zero-login vendor checklists in real time. Built by Warring Digital Solutions.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://events.warringdigitalsolutions.com"
  ),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#145ef5",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased flex flex-col">
        {children}
      </body>
    </html>
  );
}
