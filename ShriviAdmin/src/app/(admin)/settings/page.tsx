"use client";

import React, { useState } from "react";
import { MOCK_STORE_SETTINGS } from "@/data/mockAdminData";

export default function StoreSettingsPage() {
  const [activeTab, setActiveTab] = useState("atelier");
  const [atelierName, setAtelierName] = useState(MOCK_STORE_SETTINGS.atelierName);
  const [legalEntity, setLegalEntity] = useState(MOCK_STORE_SETTINGS.brandLegalEntity);
  const [gstin, setGstin] = useState(MOCK_STORE_SETTINGS.gstin);
  const [bisLicense, setBisLicense] = useState(MOCK_STORE_SETTINGS.bisLicenseNumber);
  const [address, setAddress] = useState(MOCK_STORE_SETTINGS.showroomAddress);
  const [email, setEmail] = useState(MOCK_STORE_SETTINGS.supportEmail);
  const [phone, setPhone] = useState(MOCK_STORE_SETTINGS.supportPhone);
  const [threshold, setThreshold] = useState(MOCK_STORE_SETTINGS.deliveryThresholdFree.toString());
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      alert("Atelier settings saved successfully!");
    }, 500);
  };

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Editorial Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md border-b border-surface-container-high/60 pb-6">
        <div className="flex flex-col gap-space-xs max-w-2xl">
          <div className="flex items-center gap-space-xs">
            <span className="font-tabular-data text-[11px] text-primary tracking-widest uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Maison Preferences & Configuration • SHRIVI 925
            </span>
            <span className="inline-block w-1 h-1 rounded-full bg-primary"></span>
            <span className="font-label-md text-label-md text-outline">Atelier Node</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight">
            Store Architecture & Atelier Settings
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Manage boutique identity, BIS hallmarking license credentials, delivery threshold limits, and team access credentials.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={isSaving}
          className="relative group flex items-center gap-space-xs px-space-lg py-2.5 rounded-lg bg-secondary-container hover:bg-secondary text-on-secondary transition-all shadow-lg overflow-hidden border border-primary/20 shrink-0"
        >
          <span className="material-symbols-outlined text-[20px] text-primary">save</span>
          <span className="font-label-lg text-label-lg text-white font-semibold">
            {isSaving ? "Saving..." : "Save Configuration"}
          </span>
        </button>
      </div>

      {/* Settings Navigation Tabs */}
      <div className="flex border-b border-surface-container-high/60 gap-4 overflow-x-auto">
        {[
          { id: "atelier", label: "Maison Profile", icon: "storefront" },
          { id: "hallmark", label: "BIS Hallmarking & Metals", icon: "verified" },
          { id: "logistics", label: "Packaging & Logistics", icon: "local_shipping" },
          { id: "security", label: "Security & Vault Access", icon: "shield" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`pb-3 px-2 flex items-center gap-2 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? "border-primary text-primary"
                : "border-transparent text-outline hover:text-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      <div className="max-w-4xl flex flex-col gap-6">
        {activeTab === "atelier" && (
          <div className="p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-5">
            <h2 className="font-title-lg text-title-lg text-on-surface">Maison & Legal Entity Information</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Boutique Display Name</label>
                <input
                  type="text"
                  value={atelierName}
                  onChange={(e) => setAtelierName(e.target.value)}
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">GSTIN Number</label>
                <input
                  type="text"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value)}
                  className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Corporate Registration (CIN)</label>
                <input
                  type="text"
                  value={MOCK_STORE_SETTINGS.registrationNumber}
                  disabled
                  className="bg-surface-container-high text-outline text-sm p-2.5 rounded-lg border border-surface-container-high outline-none font-tabular-data cursor-not-allowed"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Flagship Showroom & Atelier Address</label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Concierge Support Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Atelier Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === "hallmark" && (
          <div className="p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-5">
            <h2 className="font-title-lg text-title-lg text-on-surface">BIS Hallmarking & Precious Metals Policy</h2>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">BIS Silver Certification License</label>
              <input
                type="text"
                value={bisLicense}
                onChange={(e) => setBisLicense(e.target.value)}
                className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data font-semibold text-primary"
              />
            </div>

            <div className="p-4 rounded-lg bg-surface-container flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-on-surface">Precious Metals GST (3%)</span>
                <span className="text-xs text-outline">Automated tax breakdown on all sterling silver & gold plated pieces</span>
              </div>
              <span className="text-emerald-400 font-bold text-xs uppercase">Mandatory Active</span>
            </div>

            <div className="p-4 rounded-lg bg-surface-container flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-on-surface">Authenticity Card Inclusion</span>
                <span className="text-xs text-outline">Include signed certificate of authenticity and 6-month plating warranty card</span>
              </div>
              <input type="checkbox" defaultChecked className="w-5 h-5 accent-primary cursor-pointer" />
            </div>
          </div>
        )}

        {activeTab === "logistics" && (
          <div className="p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-5">
            <h2 className="font-title-lg text-title-lg text-on-surface">White Glove Packaging & Delivery Rules</h2>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">
                Complimentary Express Shipping Threshold (₹)
              </label>
              <input
                type="number"
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data"
              />
              <span className="text-[11px] text-outline">Orders above this value receive complimentary Blue Dart Luxury Air shipping.</span>
            </div>

            <div className="p-4 rounded-lg bg-surface-container flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-on-surface">Signature Velvet Keepsake Box</span>
                <span className="text-xs text-outline">All orders shipped in custom SHRIVI burgundy velvet presentation boxes</span>
              </div>
              <input type="checkbox" defaultChecked className="w-5 h-5 accent-primary cursor-pointer" />
            </div>
          </div>
        )}

        {activeTab === "security" && (
          <div className="p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-5">
            <h2 className="font-title-lg text-title-lg text-on-surface">Security & Atelier Access Control</h2>

            <div className="p-4 rounded-lg bg-surface-container flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-on-surface">256-Bit Atelier Encryption Protocol</span>
                <span className="text-xs text-outline">End-to-end encrypted session keys and secure token signing</span>
              </div>
              <span className="text-emerald-400 font-bold text-xs uppercase">Active</span>
            </div>

            <div className="p-4 rounded-lg bg-surface-container flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-on-surface">Master Passkey Rotation</span>
                <span className="text-xs text-outline">Last rotated on 15 Nov 2026 by Store Director</span>
              </div>
              <button
                type="button"
                onClick={() => alert("Demo Mode: Passkey rotation simulated.")}
                className="px-3 py-1.5 rounded bg-surface-container-high text-xs text-primary font-semibold"
              >
                Rotate Key
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
