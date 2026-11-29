"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { STITCH_IMAGES } from "@/data/images";
import { useStore } from "@/context/StoreContext";

export default function LoginPage() {
  const router = useRouter();
  const { signInDemo } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes("@") || password.length < 4) {
      setError("Please enter a valid email and password for this preview.");
      return;
    }
    setError("");
    signInDemo();
    router.push("/account");
  };

  return (
    <AuthShell
      image={STITCH_IMAGES.heroPortrait}
      imageAlt="SHRIVI 925 Sterling Silver"
      headline="Elegance That Speaks Without Words."
    >
      <span className="font-label text-label-sm uppercase text-primary tracking-widest mb-xs">
        Welcome Back · Demo Preview
      </span>
      <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mb-sm">
        Sign In to SHRIVI
      </h1>
      <p className="font-body text-body-sm text-on-surface-variant mb-lg">
        Access your wishlist, saved addresses, and order history preview.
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
          className="bg-primary text-on-primary hover:bg-primary-hover py-md px-xl rounded-sm font-label text-label-lg uppercase tracking-widest transition-colors"
        >
          Sign In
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
