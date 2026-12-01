"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { STITCH_IMAGES } from "@/data/images";
import { useStore } from "@/context/StoreContext";

export default function RegisterPage() {
  const router = useRouter();
  const { register, isAuthenticated, authLoading } = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      router.replace("/account");
    }
  }, [authLoading, isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    setError("");
    const result = await register({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password,
    });
    setSubmitting(false);

    if (!result.success) {
      setError(result.error || "Unable to create account.");
      return;
    }

    router.push("/account");
  };

  return (
    <AuthShell
      image={STITCH_IMAGES.everydayElegance}
      imageAlt="SHRIVI 925 sterling silver layered necklaces"
      headline="Thoughtfully Crafted 925 Sterling Silver."
    >
      <span className="font-label text-label-sm uppercase text-primary tracking-widest mb-xs">
        Join SHRIVI
      </span>
      <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mb-sm">
        Create Account
      </h1>
      <p className="font-body text-body-sm text-on-surface-variant mb-lg">
        Create your SHRIVI account for exclusive member benefits and order tracking.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-md">
        <div>
          <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
            Full Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ananya Sharma"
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
            placeholder="you@example.com"
            className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
            Phone Number
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98XXX XXXXX"
            className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
            Password
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
          />
        </div>

        {error && <p className="font-body text-body-sm text-error">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="bg-primary text-on-primary hover:bg-primary-hover py-md px-xl rounded-sm font-label text-label-lg uppercase tracking-widest transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {submitting ? "Creating Account..." : "Create Account"}
        </button>

        <p className="font-body text-body-sm text-on-surface-variant text-center pt-sm">
          Already have an account?{" "}
          <Link href="/login" className="text-primary font-medium hover:underline">
            Sign In
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
