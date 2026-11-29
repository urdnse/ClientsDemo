"use client";

import React, { useState } from "react";
import { MessageCircle, Instagram, Mail } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export default function ContactPage() {
  const { showToast } = useStore();
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
    showToast("Thank you. Your message has been sent.");
  };

  return (
    <div className="shrivi-container py-xl md:py-2xl">
      <div className="border-b border-outline pb-lg mb-xl">
        <span className="font-label text-label-md uppercase text-primary tracking-widest block mb-xs">
          Customer Care
        </span>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
          Contact SHRIVI
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl">
        <div className="lg:col-span-5 flex flex-col gap-lg">
          <div className="bg-surface-container border border-outline rounded-sm p-lg flex flex-col gap-md">
            <h2 className="font-headline text-headline-sm text-on-surface">
              SHRIVI by Riddhi Jewellers
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Have a question about 925 sterling silver sizing, gifting, or an
              order? Reach out to our team.
            </p>
            <div className="flex flex-col gap-sm pt-xs font-body text-body-sm">
              <div className="flex items-center gap-sm">
                <MessageCircle className="w-4 h-4 text-primary" />
                <span>WhatsApp: +91 9315369925</span>
              </div>
              <div className="flex items-center gap-sm">
                <Instagram className="w-4 h-4 text-primary" />
                <span>Instagram: @shrivi.jeweller</span>
              </div>
              <div className="flex items-center gap-sm">
                <Mail className="w-4 h-4 text-primary" />
                <span>Email: care@shrivi.com</span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-surface-container border border-outline rounded-sm p-lg md:p-xl">
          <form onSubmit={handleSubmit} className="flex flex-col gap-md">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
              <div>
                <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
                Subject
              </label>
              <input
                type="text"
                required
                className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
                Message
              </label>
              <textarea
                rows={4}
                required
                className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="bg-primary text-on-primary hover:bg-primary-hover px-xl py-md rounded-sm font-label text-label-lg uppercase tracking-widest self-start"
            >
              {sent ? "Message Sent" : "Send Message"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
