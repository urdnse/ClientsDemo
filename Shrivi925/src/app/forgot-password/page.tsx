"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, MessageCircle } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");

  const cleanEmail = email.trim();
  const supportSubject = encodeURIComponent("SHRIVI Account Password Recovery");
  const supportBody = encodeURIComponent(
    `Hello SHRIVI Care Team,\n\nI need assistance recovering access to my account${
      cleanEmail ? ` (${cleanEmail})` : ""
    }.\n\nThank you.`
  );

  return (
    <AuthShell>
      <span className="font-label text-label-sm uppercase text-primary tracking-widest mb-xs block">
        Account Recovery
      </span>
      <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mb-sm">
        Password Assistance
      </h1>
      <p className="font-body text-body-sm text-on-surface-variant mb-md">
        Automated email/OTP password reset is not enabled on the storefront yet. For verified account recovery, please contact SHRIVI Customer Care directly from your registered email or WhatsApp.
      </p>

      <div className="flex flex-col gap-md">
        <div>
          <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
            Registered Email (Optional Pre-fill)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
          />
        </div>

        <a
          href={`https://wa.me/919315369925?text=${supportBody}`}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-primary text-on-primary hover:bg-primary-hover py-md px-xl rounded-sm font-label text-label-md uppercase tracking-widest inline-flex items-center justify-center gap-xs"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Request Help on WhatsApp</span>
        </a>

        <a
          href={`mailto:care@shrivi.com?subject=${supportSubject}&body=${supportBody}`}
          className="border border-primary text-primary hover:bg-primary hover:text-on-primary py-md px-xl rounded-sm font-label text-label-md uppercase tracking-widest inline-flex items-center justify-center gap-xs"
        >
          <Mail className="w-4 h-4" />
          <span>Email care@shrivi.com</span>
        </a>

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
