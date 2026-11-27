"use client";

import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { buildGeneralEnquiryUrl } from "@/lib/whatsapp";

export function FloatingWhatsApp() {
  const pathname = usePathname();

  // Avoid covering checkout form actions
  if (pathname === "/checkout") {
    return null;
  }

  return (
    <a
      href={buildGeneralEnquiryUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Enquire on WhatsApp"
      className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-30 flex items-center gap-2 bg-[#1C1B1C]/95 hover:bg-[#25D366] text-[#F5F1E9] hover:text-[#131314] border border-[#C9A66B]/60 hover:border-[#25D366] px-3.5 py-2.5 rounded-full shadow-2xl backdrop-blur-md transition-all duration-200 group"
    >
      <MessageCircle className="w-5 h-5 text-[#25D366] group-hover:text-[#131314] transition-colors" />
      <span className="hidden sm:inline text-xs font-semibold uppercase tracking-wider">
        WhatsApp
      </span>
    </a>
  );
}
