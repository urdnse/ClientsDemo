"use client";

import React from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";

export default function OtpVerificationPage() {
  return (
    <AuthShell>
      <span className="font-label text-label-sm uppercase text-primary tracking-widest mb-xs block">
        Verification Unavailable
      </span>
      <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mb-sm">
        OTP Verification Not Active
      </h1>
      <p className="font-body text-body-sm text-on-surface-variant mb-lg">
        Self-service email and SMS OTP verification is not enabled yet. Please return to Account Recovery or contact SHRIVI Care for verified assistance.
      </p>

      <div className="flex flex-col gap-sm">
        <Link
          href="/forgot-password"
          className="bg-primary text-on-primary hover:bg-primary-hover py-md px-xl rounded-sm font-label text-label-md uppercase tracking-widest text-center"
        >
          Go to Account Recovery
        </Link>
        <Link
          href="/login"
          className="text-center font-body text-body-sm text-primary hover:underline pt-xs"
        >
          Back to Sign In
        </Link>
      </div>
    </AuthShell>
  );
}
