import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { SearchOverlay } from "@/components/layout/SearchOverlay";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { ToastNotice } from "@/components/layout/ToastNotice";

export const metadata: Metadata = {
  title: {
    default: "SHRIVI — 925 Sterling Silver Jewellery | Shine Your Way.",
    template: "%s | SHRIVI",
  },
  description:
    "SHRIVI by Riddhi Jewellers — Premium 925 sterling silver jewellery with Hallmark Certificate included, Cash on Delivery, and Worldwide Delivery. Design Confirmation Preview.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-surface text-on-surface font-body min-h-screen flex flex-col antialiased pb-16 md:pb-0">
        <StoreProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <MobileBottomNav />
          <SearchOverlay />
          <CartDrawer />
          <ToastNotice />
        </StoreProvider>
      </body>
    </html>
  );
}
