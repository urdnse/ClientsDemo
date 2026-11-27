export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        className="w-8 h-8 sm:w-9 sm:h-9 flex-shrink-0"
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="2" fill="#1C1B1C" stroke="#33302B" />
        <rect x="15.5" y="6.5" width="9" height="5" stroke="#C9A66B" strokeWidth="1.5" />
        <rect x="17.5" y="11.5" width="5" height="2.5" fill="#C9A66B" />
        <rect x="12" y="14" width="16" height="20" rx="1.5" stroke="#E6C184" strokeWidth="1.5" />
        <line x1="12" y1="22" x2="28" y2="22" stroke="#C9A66B" strokeOpacity="0.55" />
        <circle cx="20" cy="27.5" r="1.5" fill="#E6C184" />
      </svg>
      <div className="flex flex-col">
        <span className="font-editorial text-base sm:text-xl tracking-[0.14em] text-[#E6C184] leading-none font-medium">
          DECANT SHOP
        </span>
        {!compact && (
          <span className="hidden sm:block text-[9px] tracking-[0.26em] text-[#B8B0A2] uppercase mt-1">
            HYDERABAD • PAN-INDIA
          </span>
        )}
      </div>
    </div>
  );
}
