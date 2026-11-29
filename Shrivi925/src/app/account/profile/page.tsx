"use client";

import React, { useState } from "react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/context/StoreContext";

export default function MyProfilePage() {
  const { demoUser, showToast } = useStore();
  const [firstName, setFirstName] = useState(demoUser.firstName);
  const [lastName, setLastName] = useState(demoUser.lastName);
  const [email, setEmail] = useState(demoUser.email);
  const [phone, setPhone] = useState(demoUser.phone);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    showToast("Profile updated successfully");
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
                required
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
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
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
              className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
            />
          </div>

          <div className="pt-sm">
            <button
              type="submit"
              className="bg-primary text-on-primary hover:bg-primary-hover px-xl py-md rounded-sm font-label text-label-md uppercase tracking-widest"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </AccountShell>
  );
}
