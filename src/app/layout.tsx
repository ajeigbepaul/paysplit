import type { Metadata } from "next";
import { Inter } from "next/font/google";

import { Toaster } from "@/components/ui/toaster";

import { Providers } from "./providers";

import "./globals.css";

// Inter is the only family (FIGMA-GAPS I-10). Variable font, self-hosted by next/font.
const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: {
    default: "PaySplit",
    template: "%s · PaySplit",
  },
  description:
    "Automate your salary partitions: split every pay cycle into wallets and beneficiaries.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
        <Toaster />
      </body>
    </html>
  );
}
