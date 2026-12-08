"use client";

import React from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      <span className="font-label text-label-sm uppercase text-primary tracking-widest mb-xs block">
        Account Security
      </span>
      <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mb-sm">
        Self-Service Reset Unavailable
      </h1>
      <p className="font-body text-body-sm text-on-surface-variant mb-lg">
        Online password reset tokens are not yet enabled. Please sign in with your existing password or contact SHRIVI Care on WhatsApp (+91 93153 69925) or care@shrivi.com.
      </p>

      <div className="flex flex-col gap-sm">
        <Link
          href="/forgot-password"
          className="bg-primary text-on-primary hover:bg-primary-hover py-md px-xl rounded-sm font-label text-label-md uppercase tracking-widest text-center"
        >
          Contact Customer Support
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
