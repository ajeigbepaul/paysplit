import type { Metadata } from "next";
import {
  Arimo,
  DM_Sans,
  Inter,
  Manrope,
  Plus_Jakarta_Sans,
  Poppins,
  Public_Sans,
} from "next/font/google";
import localFont from "next/font/local";

import { Toaster } from "@/components/ui/toaster";

import { Providers } from "./providers";

import "./globals.css";

// Inter is the main family. The others are used only where Figma uses them
// (FIGMA-GAPS I-10). All are self-hosted by next/font: no requests to Google at runtime.
const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });
const dmSans = DM_Sans({ subsets: ["latin"], display: "swap", variable: "--ff-dm-sans" });
const manrope = Manrope({ subsets: ["latin"], display: "swap", variable: "--ff-manrope" });
const arimo = Arimo({ subsets: ["latin"], display: "swap", variable: "--ff-arimo" });
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--ff-jakarta",
});
const publicSans = Public_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--ff-public-sans",
});
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--ff-poppins",
});
// Switzer is from Fontshare (ITF Free Font License, src/assets/fonts/Switzer-LICENSE.txt).
const switzer = localFont({
  src: [
    { path: "../assets/fonts/Switzer-Regular.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/Switzer-Medium.woff2", weight: "500", style: "normal" },
  ],
  display: "swap",
  variable: "--ff-switzer",
});

const fontVariables = [inter, dmSans, manrope, arimo, jakarta, publicSans, poppins, switzer]
  .map((font) => font.variable)
  .join(" ");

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
    <html lang="en" className={`${fontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
        <Toaster />
      </body>
    </html>
  );
}
