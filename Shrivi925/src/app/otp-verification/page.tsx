"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { useStore } from "@/context/StoreContext";

export default function OtpVerificationPage() {
  const router = useRouter();
  const { showToast } = useStore();
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);

  const handleChange = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    showToast("Code verified (Preview)");
    router.push("/reset-password");
  };

  return (
    <AuthShell>
      <span className="font-label text-label-sm uppercase text-primary tracking-widest mb-xs block">
        Verification · Preview
      </span>
      <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mb-sm">
        Verify Your Code
      </h1>
      <p className="font-body text-body-sm text-on-surface-variant mb-lg">
        Enter any 6-digit demonstration code to continue to Reset Password.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-lg">
        <div className="grid grid-cols-6 gap-sm">
          {digits.map((d, idx) => (
            <input
              key={idx}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={d}
              onChange={(e) => handleChange(idx, e.target.value)}
              aria-label={`OTP digit ${idx + 1}`}
              className="aspect-square text-center font-title text-title-lg bg-surface border border-outline rounded-sm focus:border-primary focus:outline-none"
            />
          ))}
        </div>

        <button
          type="submit"
          className="bg-primary text-on-primary hover:bg-primary-hover py-md px-xl rounded-sm font-label text-label-lg uppercase tracking-widest"
        >
          Verify &amp; Continue
        </button>

        <button
          type="button"
          onClick={() => showToast("Demo OTP resent (Preview)")}
          className="font-body text-body-sm text-primary hover:underline"
        >
          Resend Code
        </button>
      </form>
    </AuthShell>
  );
}
