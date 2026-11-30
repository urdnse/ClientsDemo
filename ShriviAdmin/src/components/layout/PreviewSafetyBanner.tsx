"use client";

import React, { useState } from "react";

export default function PreviewSafetyBanner() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="w-full bg-surface-container-high/95 border-b border-primary/20 px-4 py-1.5 flex items-center justify-between text-[11px] font-tabular-data text-primary-fixed tracking-wide">
      <div className="flex items-center gap-2 truncate">
        <span className="w-2 h-2 rounded-full bg-primary animate-pulse shrink-0"></span>
        <span className="uppercase font-semibold tracking-wider text-primary shrink-0">Preview Environment</span>
        <span className="text-outline hidden sm:inline">|</span>
        <span className="text-on-surface-variant truncate hidden sm:inline">
          Demo Store Data Active • Safe Sandbox (No live charges or real customer data altered)
        </span>
      </div>
      <button
        onClick={() => setDismissed(true)}
        className="text-outline hover:text-on-surface px-1.5 py-0.5 rounded transition-colors text-xs shrink-0"
        title="Dismiss preview notice"
      >
        ✕
      </button>
    </div>
  );
}
