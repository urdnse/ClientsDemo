"use client";

import React, { useEffect } from "react";
import { Loader2, MapPin, Navigation, X } from "lucide-react";

interface LocationPermissionModalProps {
  open: boolean;
  locating: boolean;
  onUseCurrentLocation: () => void;
  onEnterManually: () => void;
}

export function LocationPermissionModal({
  open,
  locating,
  onUseCurrentLocation,
  onEnterManually,
}: LocationPermissionModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !locating) {
        onEnterManually();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, locating, onEnterManually]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-md bg-[#430F22]/45 backdrop-blur-[2px] transition-opacity duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shrivi-location-modal-title"
      aria-describedby="shrivi-location-modal-desc"
    >
      <div className="relative w-full max-w-md bg-[#F8F5EF] border border-[#C6A66B]/60 rounded-sm shadow-xl p-lg md:p-xl text-on-surface">
        <button
          type="button"
          onClick={onEnterManually}
          disabled={locating}
          aria-label="Close location prompt"
          className="absolute right-md top-md p-1 text-on-surface-variant hover:text-[#430F22] rounded-sm transition-colors disabled:opacity-50"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-full bg-[#430F22]/10 border border-[#C6A66B]/60 flex items-center justify-center mb-md">
            <MapPin className="w-6 h-6 text-[#430F22]" />
          </div>

          <span className="font-label text-[10px] uppercase tracking-[0.2em] text-[#C6A66B] font-semibold mb-xs">
            SHRIVI Smart Delivery
          </span>

          <h3
            id="shrivi-location-modal-title"
            className="font-headline text-headline-sm md:text-headline-md text-[#430F22]"
          >
            Find your delivery address faster
          </h3>

          <p
            id="shrivi-location-modal-desc"
            className="font-body text-body-sm text-on-surface-variant mt-sm leading-relaxed"
          >
            Allow SHRIVI to access your device location to suggest your delivery address automatically. You can also enter your address manually.
          </p>

          <div className="w-full flex flex-col gap-sm mt-lg">
            <button
              type="button"
              onClick={onUseCurrentLocation}
              disabled={locating}
              className="w-full bg-[#430F22] text-[#F8F5EF] hover:bg-[#5A1830] py-md px-lg rounded-sm font-label text-label-md uppercase tracking-widest transition-colors shadow-sm disabled:opacity-70 flex items-center justify-center gap-xs"
            >
              {locating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Navigation className="w-4 h-4 text-[#C6A66B]" />
              )}
              <span>{locating ? "Detecting Location..." : "Use My Current Location"}</span>
            </button>

            <button
              type="button"
              onClick={onEnterManually}
              disabled={locating}
              className="w-full border border-[#C6A66B] bg-white/70 text-[#430F22] hover:bg-white py-sm px-lg rounded-sm font-label text-label-sm uppercase tracking-wider transition-colors disabled:opacity-50"
            >
              Enter Address Manually
            </button>
          </div>

          <p className="font-body text-[11px] text-on-surface-variant mt-md">
            Your location is used only to fill delivery fields and is never stored without your confirmation.
          </p>
        </div>
      </div>
    </div>
  );
}
