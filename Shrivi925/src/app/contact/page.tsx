"use client";

import React, { useState } from "react";
import { MessageCircle, Instagram, Mail } from "lucide-react";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const validateFields = (): boolean => {
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      setFormError("Please complete your name, email, subject, and message first.");
      return false;
    }
    setFormError(null);
    return true;
  };

  const formattedBody = `Name: ${name.trim()}\nEmail: ${email.trim()}\nSubject: ${subject.trim()}\n\n${message.trim()}`;

  const handleOpenWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateFields()) return;
    const url = `https://wa.me/919315369925?text=${encodeURIComponent(formattedBody)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleOpenEmail = () => {
    if (!validateFields()) return;
    const mailto = `mailto:care@shrivi.com?subject=${encodeURIComponent(
      `[SHRIVI Inquiry] ${subject.trim()}`
    )}&body=${encodeURIComponent(formattedBody)}`;
    window.location.href = mailto;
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
              order? Reach out directly to our concierge team.
            </p>
            <div className="flex flex-col gap-sm pt-xs font-body text-body-sm">
              <a
                href="https://wa.me/919315369925"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-sm hover:text-primary transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-primary shrink-0" />
                <span>WhatsApp: +91 93153 69925</span>
              </a>
              <div className="flex items-center gap-sm">
                <Instagram className="w-4 h-4 text-primary shrink-0" />
                <span>Instagram: @shrivi.jeweller</span>
              </div>
              <a
                href="mailto:care@shrivi.com"
                className="flex items-center gap-sm hover:text-primary transition-colors"
              >
                <Mail className="w-4 h-4 text-primary shrink-0" />
                <span>Email: care@shrivi.com</span>
              </a>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-surface-container border border-outline rounded-sm p-lg md:p-xl">
          <form onSubmit={handleOpenWhatsApp} className="flex flex-col gap-md">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
              <div>
                <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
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
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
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
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
              />
            </div>

            {formError && (
              <p className="font-body text-body-sm text-error">{formError}</p>
            )}

            <p className="font-body text-xs text-on-surface-variant">
              This composer launches WhatsApp or your email app directly with your inquiry pre-filled—nothing is submitted to an unmonitored form queue.
            </p>

            <div className="flex flex-wrap gap-sm">
              <button
                type="submit"
                className="bg-primary text-on-primary hover:bg-primary-hover px-xl py-md rounded-sm font-label text-label-md uppercase tracking-widest inline-flex items-center gap-xs"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send via WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={handleOpenEmail}
                className="border border-primary text-primary hover:bg-primary hover:text-on-primary px-xl py-md rounded-sm font-label text-label-md uppercase tracking-widest inline-flex items-center gap-xs"
              >
                <Mail className="w-4 h-4" />
                <span>Send via Email</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
