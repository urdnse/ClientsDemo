"use client";

import React, { useEffect, useState } from "react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/context/StoreContext";

function splitName(fullName?: string): [string, string] {
  if (!fullName) return ["", ""];
  const parts = fullName.trim().split(/\s+/);
  const first = parts[0] || "";
  const last = parts.slice(1).join(" ");
  return [first, last];
}

export default function MyProfilePage() {
  const { user, updateProfile } = useStore();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    const [first, last] = splitName(user.name);
    setFirstName(first);
    setLastName(last);
    setPhone(user.phone || "");
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");
    if (fullName.length < 2) {
      setError("Please enter a valid name.");
      return;
    }

    setSaving(true);
    setError("");
    const result = await updateProfile({ name: fullName, phone: phone.trim() });
    setSaving(false);

    if (!result.success) {
      setError(result.error || "Unable to update profile.");
    }
  };

  return (
    <AccountShell title="My Profile" subtitle="Manage your personal information and contact preferences.">
      <div className="bg-surface-container border border-outline rounded-sm p-lg md:p-xl">
        <form onSubmit={handleSave} className="flex flex-col gap-md max-w-xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
            <div>
              <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
                First Name
              </label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
                Last Name
              </label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
              Email Address
            </label>
            <input
              type="email"
              readOnly
              value={user?.email || ""}
              className="w-full bg-surface-container-low text-on-surface-variant border border-outline rounded-sm px-md py-sm text-body-md cursor-not-allowed"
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
              className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
            />
          </div>

          {error && <p className="font-body text-body-sm text-error">{error}</p>}

          <div className="pt-sm">
            <button
              type="submit"
              disabled={saving}
              className="bg-primary text-on-primary hover:bg-primary-hover px-xl py-md rounded-sm font-label text-label-md uppercase tracking-widest disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </AccountShell>
  );
}
