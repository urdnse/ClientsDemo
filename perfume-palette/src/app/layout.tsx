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
    "Design Demonstration by BringX. Sample fragrance catalogue and e-commerce storefront concept for Perfume Palette.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#FAF8F3] text-[#202020] antialiased min-h-screen flex flex-col">
        <StoreProvider>
          <Suspense fallback={<div className="h-20 bg-white" />}>
            <Navbar />
          </Suspense>
          <main className="flex-1 w-full bg-[#FAF8F3]">{children}</main>
          <Footer />
          <MobileBottomNav />
          <GlobalDrawers />
        </StoreProvider>
      </body>
    </html>
  );
}
