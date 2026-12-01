"use client";

import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

export function ProductGridSkeleton({
  count = 8,
  gridClassName = "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-4 lg:gap-5",
}: {
  count?: number;
  gridClassName?: string;
}) {
  return (
    <div className={gridClassName} aria-label="Loading jewellery products">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white border border-neutral-200/80 rounded-lg sm:rounded-xl overflow-hidden flex flex-col animate-pulse"
        >
          <div className="aspect-square sm:aspect-[4/5] bg-neutral-100" />
          <div className="p-2.5 sm:p-3.5 space-y-2">
            <div className="h-4 w-20 bg-neutral-100 rounded" />
            <div className="h-8 w-full bg-neutral-100 rounded" />
            <div className="h-5 w-24 bg-neutral-100 rounded" />
            <div className="h-8 w-full bg-neutral-200 rounded-md mt-2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CatalogErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="bg-white border border-rose-200 rounded-lg p-8 text-center flex flex-col items-center gap-3 my-4">
      <AlertCircle className="w-8 h-8 text-[#430F22]" strokeWidth={1.6} />
      <h3 className="font-headline text-lg font-bold text-[#430F22]">
        Unable to Load Live Collection
      </h3>
      <p className="text-xs sm:text-sm text-neutral-600 max-w-md">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#430F22] text-[#F8F5EF] rounded text-xs font-semibold uppercase tracking-wider hover:bg-[#350819] transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Try Again</span>
        </button>
      )}
    </div>
  );
}
