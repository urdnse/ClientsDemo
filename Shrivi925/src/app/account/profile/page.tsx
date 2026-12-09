"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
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
        {user?.avatar && (
          <div className="flex items-center gap-md pb-lg mb-lg border-b border-outline">
            <img
              src={user.avatar}
              alt={user.name || "Customer Avatar"}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover border border-[#C6A66B]"
            />
            <div>
              <p className="font-title text-title-md text-on-surface">{user.name}</p>
              <span className="inline-flex items-center gap-1 text-[11px] font-label uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-sm mt-xs">
                <CheckCircle2 className="w-3 h-3" />
                {user.authProvider === "GOOGLE" ? "Google Account Verified" : "Verified Account"}
              </span>
            </div>
          </div>
        )}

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
              Mobile Number (Optional in Profile)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98XXXXXXXX"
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
