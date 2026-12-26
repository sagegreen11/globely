import type { Metadata } from "next";
import { Bagel_Fat_One, Gloria_Hallelujah, Mali, Modak, Quicksand } from "next/font/google";
import "./globals.css";
import "./redesign.css";

const display = Modak({ subsets: ["latin"], weight: "400", variable: "--font-display" });
const decorative = Bagel_Fat_One({ subsets: ["latin"], weight: "400", variable: "--font-decorative" });
const hand = Gloria_Hallelujah({ subsets: ["latin"], weight: "400", variable: "--font-hand" });
const note = Mali({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-note" });
const sans = Quicksand({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Globe",
  description: "A shared travel journal for the trip and the pages after it.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${decorative.variable} ${hand.variable} ${note.variable} ${sans.variable}`} style={{ ["--font-editorial" as string]: "var(--font-decorative)" }}>
      <body>{children}</body>
    </html>
  );
}
