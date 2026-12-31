import type { Metadata } from "next";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";
import { Providers } from "@/components/Providers";

export const metadata: Metadata = {
  title: "Kalantra — Evidence-First Atlas of Indian & World History",
  description:
    "Explore all known Indian and Ancient Bharat history through sourced evidence, causal connections, and side-by-side community perspectives.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-serif antialiased bg-parchment text-ink selection:bg-oxblood/15">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
