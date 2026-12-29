import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Providers } from "@/components/providers";
import { siteDescription, siteName, siteUrl } from "@/lib/site";
import "./globals.css";

const heros = localFont({
  variable: "--font-heros",
  src: [
    { path: "./fonts/texgyreheros-regular.woff2", weight: "400" },
    { path: "./fonts/texgyreheros-bold.woff2", weight: "700" },
  ],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${siteName} | Nail studio and press-on nails`, template: `%s | ${siteName}` },
  description: siteDescription,
  applicationName: siteName,
  openGraph: { siteName, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${heros.variable} h-full scroll-smooth antialiased`} data-scroll-behavior="smooth">
      <body className="min-h-full font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
