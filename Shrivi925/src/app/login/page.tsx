"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { STITCH_IMAGES } from "@/data/images";
import { useStore } from "@/context/StoreContext";

function sanitizeRedirect(raw: string | null): string {
  if (!raw) return "/account";
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return "/account";
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = sanitizeRedirect(searchParams?.get("redirect") ?? null);
  const { login, isAuthenticated, authLoading } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      router.replace(redirectTarget);
    }
  }, [authLoading, isAuthenticated, redirectTarget, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes("@") || !password) {
      setError("Please enter a valid email address and password.");
      return;
    }

    setSubmitting(true);
    setError("");
    const result = await login(email.trim(), password);
    setSubmitting(false);

    if (!result.success) {
      setError(result.error || "Invalid email or password.");
      return;
    }

    router.push(redirectTarget);
  };

  return (
    <AuthShell
      image={STITCH_IMAGES.heroPortrait}
      imageAlt="SHRIVI 925 Sterling Silver"
      headline="Elegance That Speaks Without Words."
    >
      <span className="font-label text-label-sm uppercase text-primary tracking-widest mb-xs">
        Welcome Back
      </span>
      <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mb-sm">
        Sign In to SHRIVI
      </h1>
      <p className="font-body text-body-sm text-on-surface-variant mb-lg">
        Access your wishlist, saved addresses, and order history.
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
            placeholder="you@example.com"
            className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-xs">
            <label className="font-label text-label-sm uppercase text-on-surface-variant">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="font-body text-body-sm text-primary hover:underline"
            >
              Forgot Password?
            </Link>
          </div>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
          />
        </div>

        {error && <p className="font-body text-body-sm text-error">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="bg-primary text-on-primary hover:bg-primary-hover py-md px-xl rounded-sm font-label text-label-lg uppercase tracking-widest transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {submitting ? "Signing In..." : "Sign In"}
        </button>

        <p className="font-body text-body-sm text-on-surface-variant text-center pt-sm">
          New to SHRIVI?{" "}
          <Link href="/register" className="text-primary font-medium hover:underline">
            Create Account
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="shrivi-container py-2xl text-center text-body-sm text-on-surface-variant">
          Loading sign-in...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
