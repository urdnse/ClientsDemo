import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { Navbar } from "@/components/Navbar";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { Footer } from "@/components/Footer";
import { GlobalDrawers } from "@/components/GlobalDrawers";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";

export const metadata: Metadata = {
  metadataBase: new URL("https://decantshop.bringx.bond"),
  title: "DECANT SHOP | Authentic Perfume Decants — Hyderabad • Pan-India",
  description:
    "Design Demonstration for Decant Shop (@decantshop.in). Explore sample perfume decants in 3ml, 5ml, 10ml, and 20ml retail formats with pan-India shipping from Hyderabad.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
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
      <body className="bg-[#131314] text-[#F5F1E9] antialiased min-h-screen flex flex-col">
        <StoreProvider>
          <Suspense fallback={<div className="h-20 bg-[#131314]" />}>
            <Navbar />
          </Suspense>
          <main className="flex-1 w-full bg-[#131314]">{children}</main>
          <Footer />
          <MobileBottomNav />
          <FloatingWhatsApp />
          <GlobalDrawers />
        </StoreProvider>
      </body>
    </html>
  );
}
