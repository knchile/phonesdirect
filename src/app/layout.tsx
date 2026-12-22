import { GeistSans } from "geist/font/sans";
import type { Metadata, Viewport } from "next";
import { siteUrl } from "@/lib/env";
import "./globals.css";

export const metadata: Metadata = { metadataBase: new URL(siteUrl()), icons: { icon: "/icon.svg" } };
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en-ZM" className={GeistSans.variable} data-scroll-behavior="smooth"><body>{children}</body></html>;
}
