"use client";

import React, { useState } from "react";

export default function StoreSettingsPage() {
  const [storeName, setStoreName] = useState("SHRIVI by Riddhi Jewellers");
  const [legalEntity, setLegalEntity] = useState("Riddhi Jewellers Private Limited");
  const [gstin, setGstin] = useState("27AABCR1290K1ZX");
  const [address, setAddress] = useState("Flagship Showroom, Zaveri Bazaar, Mumbai 400002");
  const [email, setEmail] = useState("support@shrivi.bringx.bond");
  const [phone, setPhone] = useState("+91 98201 44821");
  const [freeShippingMin, setFreeShippingMin] = useState("1499");
  const [standardDeliveryFee, setStandardDeliveryFee] = useState("99");
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      alert("Store settings saved successfully!");
    }, 500);
  };

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] rounded-full bg-secondary-container/20 blur-[130px] pointer-events-none"></div>

      {/* Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md border-b border-surface-container-high/60 pb-5">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="font-tabular-data text-[11px] text-primary tracking-wider uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Configuration
            </span>
            <span className="text-outline text-xs">•</span>
            <span className="text-xs text-on-surface-variant">Store Settings</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight font-bold">
            Store Settings
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Manage your store information, tax & GST registration, shipping rules, and security.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-secondary-container hover:bg-secondary text-primary-fixed text-xs font-bold transition-all shadow-md border border-primary/20 shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">save</span>
          <span>{isSaving ? "Saving..." : "Save Settings"}</span>
        </button>
      </div>

      {/* Form Content Grid */}
      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* General Store Profile */}
        <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
          <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">storefront</span>
            <span>Store Profile & Legal Information</span>
          </h2>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs uppercase font-semibold text-outline">Store Display Name</label>
            <input
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-semibold"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs uppercase font-semibold text-outline">Legal Entity Name</label>
            <input
              type="text"
              value={legalEntity}
              onChange={(e) => setLegalEntity(e.target.value)}
              className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs uppercase font-semibold text-outline">GSTIN Registration</label>
            <input
              type="text"
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
              className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data font-bold text-primary"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs uppercase font-semibold text-outline">Flagship Store Address</label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Support Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Support Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data"
              />
            </div>
          </div>
        </div>

        {/* Shipping & Security */}
        <div className="flex flex-col gap-6">
          {/* Shipping Policy */}
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">local_shipping</span>
              <span>Delivery & Shipping Policy</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Free Delivery Threshold (₹)</label>
                <input
                  type="number"
                  value={freeShippingMin}
                  onChange={(e) => setFreeShippingMin(e.target.value)}
                  className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data font-bold"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Standard Shipping Fee (₹)</label>
                <input
                  type="number"
                  value={standardDeliveryFee}
                  onChange={(e) => setStandardDeliveryFee(e.target.value)}
                  className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data"
                />
              </div>
            </div>

            <div className="p-3 rounded-lg bg-surface-container flex items-center justify-between text-xs">
              <div className="flex flex-col">
                <span className="font-semibold text-on-surface">Signature Keepsake Box Included</span>
                <span className="text-outline">Sent with every verified jewelry order</span>
              </div>
              <span className="text-emerald-400 font-bold uppercase text-[10px]">Active</span>
            </div>
          </div>

          {/* Security & Access */}
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">shield</span>
              <span>Security & Access Control</span>
            </h2>

            <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container">
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-on-surface">Session Security Protocol</span>
                <span className="text-xs text-outline">Encrypted HTTPS & secure token sessions</span>
              </div>
              <span className="text-emerald-400 font-bold text-xs uppercase">Active</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container">
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-on-surface">Admin Password</span>
                <span className="text-xs text-outline">Last updated 14 days ago</span>
              </div>
              <button
                type="button"
                onClick={() => alert("Password reset link sent to registered director email.")}
                className="px-3 py-1.5 rounded bg-surface-container-high text-xs text-primary font-semibold hover:bg-surface-bright"
              >
                Change Password
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
