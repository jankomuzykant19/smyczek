import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Old_Standard_TT } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const tekst = Atkinson_Hyperlegible_Next({ subsets: ["latin", "latin-ext"], variable: "--tekst", display: "swap" });
const tytul = Old_Standard_TT({ subsets: ["latin", "latin-ext"], weight: "700", variable: "--tytul", display: "swap" });

export const metadata: Metadata = {
  title: "Smyczek",
  description: "Nauka gry na skrzypcach krok po kroku",
  appleWebApp: { capable: true, title: "Smyczek", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#eef2ef", viewportFit: "cover", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pl" className={`${tekst.variable} ${tytul.variable}`}>
      <body>{children}</body>
    </html>
  );
}
