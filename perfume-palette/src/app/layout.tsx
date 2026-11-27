import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { Navbar } from "@/components/Navbar";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { Footer } from "@/components/Footer";
import { GlobalDrawers } from "@/components/GlobalDrawers";

export const metadata: Metadata = {
  title: "PERFUME PALETTE | BringX Presentation Prototype",
  description:
    "Design Demonstration by BringX. Bespoke olfactory creations and luxury fragrance e-commerce concept for Perfume Palette.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-surface text-on-surface antialiased min-h-screen flex flex-col">
        <StoreProvider>
          <Suspense fallback={<div className="h-20 bg-surface" />}>
            <Navbar />
          </Suspense>
          <main className="flex-1 w-full bg-surface">{children}</main>
          <Footer />
          <MobileBottomNav />
          <GlobalDrawers />
        </StoreProvider>
      </body>
    </html>
  );
}
