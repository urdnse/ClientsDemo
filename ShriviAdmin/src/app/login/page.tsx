"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("director@shrivi.bringx.bond");
  const [password, setPassword] = useState("••••••••••••");
  const [remember, setRemember] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg("");

    setTimeout(() => {
      setIsLoading(false);
      router.push("/dashboard");
    }, 600);
  };

  return (
    <div className="bg-background font-body-md text-on-surface antialiased min-h-screen flex flex-col justify-center items-center relative overflow-hidden px-4 py-12 selection:bg-primary-container selection:text-surface-dim">
      {/* Ambient Atmospheric Velvet & Champagne Glows */}
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-secondary-container/20 blur-[120px] pointer-events-none"></div>
      <div className="absolute -bottom-40 -right-40 w-[30rem] h-[30rem] rounded-full bg-primary/10 blur-[140px] pointer-events-none"></div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[45rem] h-[45rem] rounded-full bg-surface-container-lowest/60 blur-[100px] pointer-events-none"></div>

      {/* Decorative Fine Jewelry Watermark / Geometry Background */}
      <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none select-none">
        <svg
          className="w-[850px] h-[850px] text-primary"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 400 400"
        >
          <circle cx="200" cy="200" r="190" strokeDasharray="4 8" strokeWidth="0.75"></circle>
          <circle cx="200" cy="200" r="140" strokeWidth="0.5"></circle>
          <polygon points="200,30 347,115 347,285 200,370 53,285 53,115" strokeWidth="0.75"></polygon>
          <polygon points="200,60 321,130 321,270 200,340 79,270 79,130" strokeWidth="0.5"></polygon>
          <line strokeWidth="0.5" x1="200" x2="200" y1="10" y2="390"></line>
          <line strokeWidth="0.5" x1="10" x2="390" y1="200" y2="200"></line>
        </svg>
      </div>

      {/* Main Floating Glassmorphism Vault Card */}
      <div className="relative w-full max-w-[490px] rounded-xl bg-surface-container-lowest/80 backdrop-blur-2xl shadow-2xl p-8 sm:p-10 flex flex-col items-center border border-surface-container-high/60">
        {/* Top Specular Highlight Inset */}
        <div className="absolute inset-x-8 top-0 h-[1px] bg-gradient-to-r from-transparent via-primary/40 to-transparent"></div>
        <div className="absolute inset-0 rounded-xl bg-gradient-to-b from-primary/5 via-transparent to-secondary-container/10 pointer-events-none"></div>

        {/* Atelier Header & Brand Crest */}
        <div className="flex flex-col items-center text-center relative z-10 w-full mb-8">
          {/* Brand Crest Hexagon */}
          <div className="relative mb-5 flex items-center justify-center">
            <div className="w-16 h-16 rounded-xl bg-surface-container-high/90 shadow-xl flex items-center justify-center text-primary relative group border border-primary/20">
              <div className="absolute inset-0 rounded-xl bg-gradient-to-tr from-secondary-container/40 via-transparent to-primary/20"></div>
              <svg
                className="w-8 h-8 relative z-10 drop-shadow-[0_2px_8px_rgba(228,194,132,0.4)]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.25"
                viewBox="0 0 24 24"
              >
                <path d="M12 2L2 7l10 5 10-5-10-5z" strokeLinecap="round" strokeLinejoin="round"></path>
                <path d="M2 17l10 5 10-5" strokeLinecap="round" strokeLinejoin="round"></path>
                <path d="M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round"></path>
                <circle cx="12" cy="12" fill="currentColor" r="1.5"></circle>
              </svg>
            </div>
          </div>

          {/* Maison Moniker & Subtitles */}
          <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-wide uppercase font-bold">
            SHRIVI
          </h1>
          <p className="font-label-md text-label-md text-primary tracking-[0.25em] uppercase mt-1 font-semibold">
            By Riddhi Jewellers
          </p>
          <div className="flex items-center gap-2 mt-3">
            <span className="w-4 h-[1px] bg-outline-variant/60"></span>
            <span className="font-body-sm text-body-sm text-on-surface-variant font-medium">
              Fine 925 Sterling Silver Atelier
            </span>
            <span className="w-4 h-[1px] bg-outline-variant/60"></span>
          </div>

          {/* Protocol Security Pill */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-high/60 backdrop-blur-md mt-4 shadow-sm border border-surface-container-highest/60">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
            <span className="font-tabular-data text-[10px] uppercase tracking-wider text-tertiary-fixed font-semibold">
              Vault Security Protocol • 256-Bit Encrypted
            </span>
          </div>
        </div>

        {/* Credentials Authentication Form */}
        <form onSubmit={handleLogin} className="w-full flex flex-col gap-5 relative z-10">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-error-container/40 border border-error text-error text-xs">
              {errorMsg}
            </div>
          )}

          {/* Director ID Field */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-on-surface uppercase tracking-wider flex items-center justify-between">
              <span>Director Key / Email</span>
              <span className="text-[10px] text-primary/70 font-tabular-data">Maison Clearance Level 1</span>
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-3 text-[18px] text-outline">
                badge
              </span>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-lg bg-surface-container-low border border-outline-variant/40 focus:border-primary focus:ring-1 focus:ring-primary pl-10 pr-4 py-2.5 text-on-surface text-body-md font-body-md placeholder:text-outline/50 transition-all shadow-inner outline-none"
                placeholder="director@shrivi.bringx.bond"
              />
            </div>
          </div>

          {/* Master Passkey Field */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="font-label-md text-label-md text-on-surface uppercase tracking-wider">
                Vault Passkey
              </label>
              <button
                type="button"
                onClick={() => alert("Demo Mode: Click 'Enter Private Atelier Vault' to log in instantly.")}
                className="font-label-md text-[11px] text-primary hover:underline"
              >
                Forgot key?
              </button>
            </div>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-3 text-[18px] text-outline">
                key
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-lg bg-surface-container-low border border-outline-variant/40 focus:border-primary focus:ring-1 focus:ring-primary pl-10 pr-4 py-2.5 text-on-surface text-body-md font-body-md placeholder:text-outline/50 transition-all shadow-inner outline-none"
                placeholder="••••••••••••"
              />
            </div>
          </div>

          {/* Remember Device Checkbox */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="w-4 h-4 rounded bg-surface-container-high border-outline-variant/60 text-primary accent-primary cursor-pointer"
              />
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                Remember this trusted terminal
              </span>
            </label>
          </div>

          {/* Submit Luxury Action Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-3 px-6 rounded-lg bg-secondary-container hover:bg-secondary-container/90 text-primary-fixed font-title-md text-title-md tracking-wide shadow-xl shadow-secondary-container/40 flex items-center justify-center gap-2 transition-all active:scale-[0.99] border border-primary/20 group"
          >
            {isLoading ? (
              <span className="inline-flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></span>
                <span>Authenticating Credentials...</span>
              </span>
            ) : (
              <>
                <span className="material-symbols-outlined text-[20px] text-primary group-hover:rotate-12 transition-transform">
                  lock_open
                </span>
                <span>Enter Private Atelier Vault</span>
              </>
            )}
          </button>
        </form>

        {/* Footnote & Live Boutique Link */}
        <div className="mt-8 pt-6 border-t border-surface-container-high/60 w-full flex items-center justify-between text-xs text-on-surface-variant">
          <a
            href="https://shrivi.bringx.bond"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-primary transition-colors flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[14px]">storefront</span>
            <span>Return to Boutique</span>
          </a>
          <span className="text-outline font-tabular-data text-[10px]">v1.0 • Atelier Noir</span>
        </div>
      </div>
    </div>
  );
}
