"use client";

import React, { useState } from "react";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/context/StoreContext";
import type { CustomerAddress } from "@/types";

const EMPTY_FORM = {
  type: "home" as "home" | "work",
  street: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
  isDefault: false,
};

export default function SavedAddressesPage() {
  const {
    addresses,
    addressesLoading,
    addAddress,
    updateAddress,
    removeAddress,
    setDefaultAddress,
  } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const openCreateForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setShowForm((s) => !s || Boolean(editingId));
  };

  const openEditForm = (addr: CustomerAddress) => {
    setEditingId(addr.id);
    setForm({
      type: addr.type,
      street: addr.street,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      country: addr.country || "India",
      isDefault: addr.isDefault,
    });
    setError("");
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    const result = editingId
      ? await updateAddress(editingId, form)
      : await addAddress(form);

    setSubmitting(false);
    if (!result.success) {
      setError(result.error || "Unable to save address.");
      return;
    }

    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  return (
    <AccountShell
      title="Saved Addresses"
      subtitle="Manage your saved delivery addresses."
    >
      <div className="flex flex-col gap-lg">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-xs bg-primary text-on-primary hover:bg-primary-hover px-lg py-sm rounded-sm font-label text-label-md uppercase tracking-widest"
          >
            <Plus className="w-4 h-4" />
            {showForm ? "Cancel" : "Add New Address"}
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="bg-surface-container border border-outline rounded-sm p-lg grid grid-cols-1 sm:grid-cols-2 gap-md"
          >
            <div>
              <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
                Address Type
              </label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm({ ...form, type: e.target.value === "work" ? "work" : "home" })
                }
                className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-sm"
              >
                <option value="home">Home</option>
                <option value="work">Work</option>
              </select>
            </div>
            <div>
              <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
                Country
              </label>
              <input
                type="text"
                required
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-sm"
              />
            </div>
            <input
              type="text"
              required
              placeholder="House / Street / Landmark"
              value={form.street}
              onChange={(e) => setForm({ ...form, street: e.target.value })}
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
              maxLength={6}
              placeholder="6-Digit PIN Code"
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value })}
              className="bg-surface border border-outline rounded-sm px-md py-sm text-body-sm"
            />
            <label className="flex items-center gap-xs text-body-sm text-on-surface">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                className="accent-primary"
              />
              Set as default delivery address
            </label>

            {error && (
              <p className="sm:col-span-2 font-body text-body-sm text-error">{error}</p>
            )}

            <div className="sm:col-span-2 flex justify-end gap-sm">
              <button
                type="submit"
                disabled={submitting}
                className="bg-primary text-on-primary px-xl py-sm rounded-sm font-label text-label-md uppercase tracking-widest disabled:opacity-60"
              >
                {submitting
                  ? "Saving..."
                  : editingId
                  ? "Update Address"
                  : "Save Address"}
              </button>
            </div>
          </form>
        )}

        {addressesLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-40 bg-surface-container border border-outline rounded-sm animate-pulse"
              />
            ))}
          </div>
        ) : addresses.length === 0 ? (
          <div className="bg-surface-container border border-outline rounded-sm p-xl text-center">
            <MapPin className="w-8 h-8 text-muted-grey mx-auto mb-sm" />
            <p className="font-title text-title-md text-on-surface">
              No saved delivery addresses yet
            </p>
            <p className="font-body text-body-sm text-on-surface-variant mt-xs">
              Add an address for faster checkout on your SHRIVI orders.
            </p>
          </div>
        ) : (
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
                    <div className="flex items-center gap-xs">
                      <button
                        type="button"
                        onClick={() => openEditForm(addr)}
                        className="text-muted-grey hover:text-primary p-xs"
                        aria-label="Edit address"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeAddress(addr.id)}
                        className="text-muted-grey hover:text-error p-xs"
                        aria-label="Delete address"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="font-title text-title-md text-on-surface">
                    {addr.recipient}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant mt-xs">
                    {addr.street}
                    <br />
                    {addr.city}, {addr.state} {addr.pincode}
                    <br />
                    {addr.country}
                    {addr.phone ? (
                      <>
                        <br />
                        {addr.phone}
                      </>
                    ) : null}
                  </p>
                </div>
                {!addr.isDefault && (
                  <button
                    type="button"
                    onClick={() => void setDefaultAddress(addr.id)}
                    className="self-start font-label text-label-sm uppercase text-primary hover:underline"
                  >
                    Set as Default
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </AccountShell>
  );
}
