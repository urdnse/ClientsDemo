"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/context/StoreContext";

export default function SavedAddressesPage() {
  const { addresses, addAddress, removeAddress, setDefaultAddress } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    label: "Home",
    recipient: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
    phone: "",
    isDefault: false,
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    addAddress(form);
    setShowForm(false);
    setForm({
      label: "Home",
      recipient: "",
      line1: "",
      line2: "",
      city: "",
      state: "",
      postalCode: "",
      country: "India",
      phone: "",
      isDefault: false,
    });
  };

  return (
    <AccountShell
      title="Saved Addresses"
      subtitle="Manage delivery addresses for checkout preview."
    >
      <div className="flex flex-col gap-lg">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-xs bg-primary text-on-primary hover:bg-primary-hover px-lg py-sm rounded-sm font-label text-label-md uppercase tracking-widest"
          >
            <Plus className="w-4 h-4" />
            {showForm ? "Cancel" : "Add New Address"}
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleAdd}
            className="bg-surface-container border border-outline rounded-sm p-lg grid grid-cols-1 sm:grid-cols-2 gap-md"
          >
            <input
              type="text"
              required
              placeholder="Label (e.g., Home, Work)"
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              className="bg-surface border border-outline rounded-sm px-md py-sm text-body-sm"
            />
            <input
              type="text"
              required
              placeholder="Recipient Name"
              value={form.recipient}
              onChange={(e) => setForm({ ...form, recipient: e.target.value })}
              className="bg-surface border border-outline rounded-sm px-md py-sm text-body-sm"
            />
            <input
              type="text"
              required
              placeholder="Address Line 1"
              value={form.line1}
              onChange={(e) => setForm({ ...form, line1: e.target.value })}
              className="sm:col-span-2 bg-surface border border-outline rounded-sm px-md py-sm text-body-sm"
            />
            <input
              type="text"
              placeholder="Address Line 2"
              value={form.line2}
              onChange={(e) => setForm({ ...form, line2: e.target.value })}
              className="sm:col-span-2 bg-surface border border-outline rounded-sm px-md py-sm text-body-sm"
            />
            <input
              type="text"
              required
              placeholder="City"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="bg-surface border border-outline rounded-sm px-md py-sm text-body-sm"
            />
            <input
              type="text"
              required
              placeholder="State"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="bg-surface border border-outline rounded-sm px-md py-sm text-body-sm"
            />
            <input
              type="text"
              required
              placeholder="PIN Code"
              value={form.postalCode}
              onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
              className="bg-surface border border-outline rounded-sm px-md py-sm text-body-sm"
            />
            <input
              type="tel"
              required
              placeholder="Phone Number"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="bg-surface border border-outline rounded-sm px-md py-sm text-body-sm"
            />
            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                className="bg-primary text-on-primary px-xl py-sm rounded-sm font-label text-label-md uppercase tracking-widest"
              >
                Save Address (Preview)
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
          {addresses.map((addr) => (
            <article
              key={addr.id}
              className={`bg-surface-container border rounded-sm p-lg flex flex-col justify-between gap-md ${
                addr.isDefault ? "border-primary" : "border-outline"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-sm">
                  <span className="font-label text-label-sm uppercase text-primary bg-surface-container-low px-sm py-xs rounded-sm">
                    {addr.label} {addr.isDefault ? "· Default" : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeAddress(addr.id)}
                    className="text-muted-grey hover:text-error p-xs"
                    aria-label="Delete address"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="font-title text-title-md text-on-surface">
                  {addr.recipient}
                </p>
                <p className="font-body text-body-sm text-on-surface-variant mt-xs">
                  {addr.line1}
                  {addr.line2 ? `, ${addr.line2}` : ""}
                  <br />
                  {addr.city}, {addr.state} {addr.postalCode}
                  <br />
                  {addr.phone}
                </p>
              </div>
              {!addr.isDefault && (
                <button
                  type="button"
                  onClick={() => setDefaultAddress(addr.id)}
                  className="self-start font-label text-label-sm uppercase text-primary hover:underline"
                >
                  Set as Default
                </button>
              )}
            </article>
          ))}
        </div>
      </div>
    </AccountShell>
  );
}
