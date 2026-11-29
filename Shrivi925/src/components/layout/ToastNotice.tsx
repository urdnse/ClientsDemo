"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function ToastNotice() {
  const { toastMessage } = useStore();

  return (
    <AnimatePresence>
      {toastMessage && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.2 }}
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-lg right-md md:right-lg z-50 bg-deep-burgundy text-on-primary px-md py-sm rounded-sm border border-secondary/40 flex items-center gap-sm font-body text-body-sm"
        >
          <Check className="w-4 h-4 text-secondary shrink-0" />
          <span>{toastMessage}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
