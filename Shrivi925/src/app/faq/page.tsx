"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { FAQ_GROUPS } from "@/data/faq";

export default function FaqPage() {
  const [openKey, setOpenKey] = useState<string | null>("0-0");

  return (
    <div className="max-w-4xl mx-auto px-md md:px-2xl py-xl md:py-2xl">
      <div className="border-b border-outline pb-lg mb-xl">
        <span className="font-label text-label-md uppercase text-primary tracking-widest block mb-xs">
          Help Centre
        </span>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
          Frequently Asked Questions
        </h1>
      </div>

      <div className="flex flex-col gap-xl">
        {FAQ_GROUPS.map((group, gIdx) => (
          <section key={group.title}>
            <h2 className="font-headline text-headline-sm text-primary mb-md">
              {group.title}
            </h2>
            <div className="bg-surface-container border border-outline rounded-sm divide-y divide-outline">
              {group.items.map((item, iIdx) => {
                const key = `${gIdx}-${iIdx}`;
                const isOpen = openKey === key;
                return (
                  <div key={item.question} className="px-lg">
                    <button
                      type="button"
                      onClick={() => setOpenKey(isOpen ? null : key)}
                      className="w-full py-md flex items-center justify-between text-left gap-md"
                    >
                      <span className="font-title text-title-md text-on-surface">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-primary shrink-0 transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-md font-body text-body-sm text-on-surface-variant">
                        {item.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
