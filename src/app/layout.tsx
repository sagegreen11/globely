import type { Metadata } from "next";
import { Cormorant_Garamond, Instrument_Serif, Karla, Caveat } from "next/font/google";
import "./globals.css";

const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-display" });
const editorial = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-editorial" });
const sans = Karla({ subsets: ["latin"], variable: "--font-sans" });
const hand = Caveat({ subsets: ["latin"], variable: "--font-hand" });

export const metadata: Metadata = {
  title: "Globe",
  description: "A shared travel journal for the trip and the pages after it.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${editorial.variable} ${sans.variable} ${hand.variable}`}>{children}</body>
    </html>
  );
}
