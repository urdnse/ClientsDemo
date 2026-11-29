"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { useStore } from "@/context/StoreContext";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { showToast } = useStore();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6 || password !== confirm) {
      setError("Passwords must match and be at least 6 characters.");
      return;
    }
    setError("");
    showToast("Password updated (Preview)");
    router.push("/login");
  };

  return (
    <AuthShell>
      <span className="font-label text-label-sm uppercase text-primary tracking-widest mb-xs block">
        Account Security · Preview
      </span>
      <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mb-sm">
        Reset Password
      </h1>
      <p className="font-body text-body-sm text-on-surface-variant mb-lg">
        Choose a new password for your SHRIVI preview account.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-md">
        <div>
          <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
            New Password
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
            Confirm Password
          </label>
          <input
            type="password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
          />
        </div>
        {error && <p className="font-body text-body-sm text-error">{error}</p>}
        <button
          type="submit"
          className="bg-primary text-on-primary hover:bg-primary-hover py-md px-xl rounded-sm font-label text-label-lg uppercase tracking-widest"
        >
          Update Password
        </button>
      </form>
    </AuthShell>
  );
}
