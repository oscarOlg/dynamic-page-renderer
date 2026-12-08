import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { BRAND_COLOR } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dynamic Page Renderer",
  description: "A page rendered from a mock headless CMS response.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: BRAND_COLOR,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" id="top">
      <body className="bg-surface font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
