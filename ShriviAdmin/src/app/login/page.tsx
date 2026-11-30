"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@shrivi.bringx.bond");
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
    }, 400);
  };

  return (
    <div className="bg-background font-body-md text-on-surface antialiased min-h-screen flex flex-col justify-center items-center relative overflow-hidden px-4 py-8 sm:py-12 selection:bg-primary-container selection:text-surface-dim">
      {/* Background Ambience */}
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-secondary-container/20 blur-[120px] pointer-events-none"></div>
      <div className="absolute -bottom-40 -right-40 w-[30rem] h-[30rem] rounded-full bg-primary/10 blur-[140px] pointer-events-none"></div>

      {/* Main Glassmorphism Card */}
      <div className="relative w-full max-w-[440px] rounded-xl bg-surface-container-lowest/90 backdrop-blur-2xl shadow-2xl p-6 sm:p-9 flex flex-col items-center border border-surface-container-high/60">
        <div className="absolute inset-x-8 top-0 h-[1px] bg-gradient-to-r from-transparent via-primary/40 to-transparent"></div>

        {/* Brand Header */}
        <div className="flex flex-col items-center text-center relative z-10 w-full mb-6">
          {/* Brand Icon Hexagon */}
          <div className="w-14 h-14 rounded-xl bg-surface-container-high shadow-lg flex items-center justify-center text-primary mb-4 border border-primary/20">
            <span className="material-symbols-outlined text-[30px]">diamond</span>
          </div>

          <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-wide uppercase font-bold">
            SHRIVI
          </h1>
          <p className="font-label-md text-label-md text-primary tracking-[0.2em] uppercase mt-0.5 font-semibold">
            By Riddhi Jewellers
          </p>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-high/60 mt-3 border border-surface-container-highest">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="font-tabular-data text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold">
              Admin Portal • Secure Access
            </span>
          </div>
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleLogin} className="w-full flex flex-col gap-4 relative z-10">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-error-container/40 border border-error text-error text-xs">
              {errorMsg}
            </div>
          )}

          {/* Email */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs uppercase font-semibold text-outline">
              Email Address
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-3 text-[18px] text-outline">
                mail
              </span>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-lg bg-surface-container-low border border-outline-variant/40 focus:border-primary focus:ring-1 focus:ring-primary pl-10 pr-4 py-2.5 text-on-surface text-sm outline-none"
                placeholder="admin@shrivi.bringx.bond"
              />
            </div>
          </div>

          {/* Password */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs uppercase font-semibold text-outline">
                Password
              </label>
              <button
                type="button"
                onClick={() => alert("Demo Mode: Click 'Sign In to Admin' to enter dashboard.")}
                className="text-xs text-primary hover:underline font-semibold"
              >
                Forgot?
              </button>
            </div>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-3 text-[18px] text-outline">
                lock
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-lg bg-surface-container-low border border-outline-variant/40 focus:border-primary focus:ring-1 focus:ring-primary pl-10 pr-4 py-2.5 text-on-surface text-sm outline-none"
              />
            </div>
          </div>

          {/* Remember me */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="remember-me"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="accent-primary rounded"
            />
            <label htmlFor="remember-me" className="text-xs text-on-surface-variant cursor-pointer">
              Remember this device
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-lg bg-secondary-container hover:bg-secondary text-primary-fixed text-sm font-bold shadow-lg transition-all flex items-center justify-center gap-2 border border-primary/20"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin"></span>
                <span>Authenticating...</span>
              </span>
            ) : (
              <>
                <span className="material-symbols-outlined text-[18px]">lock_open</span>
                <span>Sign In to Admin</span>
              </>
            )}
          </button>
        </form>

        {/* Footer Link */}
        <div className="mt-6 pt-4 border-t border-surface-container-high/60 w-full flex items-center justify-between text-xs text-outline">
          <Link
            href="https://shrivi.bringx.bond"
            className="hover:text-primary transition-colors flex items-center gap-1 font-semibold"
          >
            <span className="material-symbols-outlined text-[16px]">storefront</span>
            <span>Return to Store</span>
          </Link>
          <span className="font-tabular-data text-[11px]">v1.0 • Admin</span>
        </div>
      </div>
    </div>
  );
}
