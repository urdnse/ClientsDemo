"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { useStore } from "@/context/StoreContext";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { showToast } = useStore();
  const [email, setEmail] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    showToast("Demo OTP code sent (Preview)");
    router.push("/otp-verification");
  };

  return (
    <AuthShell>
      <span className="font-label text-label-sm uppercase text-primary tracking-widest mb-xs block">
        Account Recovery · Preview
      </span>
      <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mb-sm">
        Forgot Password?
      </h1>
      <p className="font-body text-body-sm text-on-surface-variant mb-lg">
        Enter your registered email address to preview the OTP verification flow.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-md">
        <div>
          <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
            Email Address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ananya.sharma@example.com"
            className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="bg-primary text-on-primary hover:bg-primary-hover py-md px-xl rounded-sm font-label text-label-lg uppercase tracking-widest"
        >
          Send Verification Code
        </button>
        <Link
          href="/login"
          className="text-center font-body text-body-sm text-primary hover:underline pt-xs"
        >
          Back to Sign In
        </Link>
      </form>
    </AuthShell>
  );
}
