"use client";

import React, { useState } from "react";
import { MOCK_COUPONS, CouponItem } from "@/data/mockAdminData";

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<CouponItem[]>(MOCK_COUPONS);
  const [showModal, setShowModal] = useState(false);
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [discountVal, setDiscountVal] = useState("20");
  const [minOrder, setMinOrder] = useState("1999");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) return;

    const newCoupon: CouponItem = {
      id: "coup-" + (coupons.length + 1),
      code: code.toUpperCase().trim(),
      title: title || "Exclusive Atelier Privilege",
      discountType: "Percentage",
      discountValue: Number(discountVal),
      minOrderValue: Number(minOrder),
      usageCount: 0,
      usageLimit: 500,
      expiresAt: "31 Jan 2027",
      status: "Active",
      categoryScope: "Sitewide",
    };

    setCoupons([newCoupon, ...coupons]);
    setShowModal(false);
    setCode("");
    setTitle("");
    alert(`Coupon ${newCoupon.code} created and live!`);
  };

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Editorial Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-space-xs max-w-2xl">
          <div className="flex items-center gap-space-xs">
            <span className="font-tabular-data text-[11px] text-primary tracking-widest uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Promotional Campaigns & Privileges • SHRIVI 925
            </span>
            <span className="inline-block w-1 h-1 rounded-full bg-primary"></span>
            <span className="font-label-md text-label-md text-outline">Discount Rules</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight">
            Coupons & Curated Offers
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Manage promotional discount codes, festive privilege campaigns, and VIP bespoke discount codes.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="relative group flex items-center gap-space-xs px-space-lg py-2.5 rounded-lg bg-secondary-container hover:bg-secondary text-on-secondary transition-all shadow-lg overflow-hidden border border-primary/20 shrink-0"
        >
          <span className="material-symbols-outlined text-[20px] text-primary">add</span>
          <span className="font-label-lg text-label-lg text-white font-semibold">Create Coupon</span>
        </button>
      </div>

      {/* Featured Campaign Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {coupons.map((c) => (
          <div
            key={c.id}
            className="p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between hover:border-primary/40 transition-all"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xl font-bold font-tabular-data text-primary px-3 py-1 rounded-lg bg-surface-container border border-primary/30 tracking-wider">
                  {c.code}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    c.status === "Active"
                      ? "bg-emerald-950 text-emerald-300"
                      : "bg-surface-container-high text-outline"
                  }`}
                >
                  {c.status}
                </span>
              </div>

              <div>
                <h3 className="font-title-md text-sm font-semibold text-on-surface">{c.title}</h3>
                <p className="text-xs text-outline mt-1">{c.categoryScope}</p>
              </div>

              <div className="p-3 rounded-lg bg-surface-container flex justify-between items-center text-xs">
                <div>
                  <span className="text-outline uppercase text-[10px] block">Privilege</span>
                  <span className="font-bold font-tabular-data text-primary text-sm">
                    {c.discountType === "Percentage" ? `${c.discountValue}% OFF` : `₹${c.discountValue} FLAT OFF`}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-outline uppercase text-[10px] block">Min Order</span>
                  <span className="font-bold font-tabular-data text-on-surface text-sm">
                    ₹{c.minOrderValue.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-surface-container-high/40 mt-3 flex items-center justify-between text-xs text-outline font-tabular-data">
              <span>{c.usageCount} / {c.usageLimit} Redemptions</span>
              <span>Expires: {c.expiresAt}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-xl bg-surface-container-lowest border border-surface-container-high p-6 shadow-2xl flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between pb-2 border-b border-surface-container-high">
              <h3 className="font-title-lg text-title-lg text-on-surface">Generate Privilege Code</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-outline hover:text-on-surface"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Privilege Code</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. FESTIVE2026"
                className="bg-surface-container-low text-on-surface text-sm p-2.5 rounded border border-surface-container-high outline-none focus:border-primary uppercase font-tabular-data"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Campaign Name</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Royal Wedding Connoisseur Discount"
                className="bg-surface-container-low text-on-surface text-sm p-2.5 rounded border border-surface-container-high outline-none focus:border-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Discount %</label>
                <input
                  type="number"
                  value={discountVal}
                  onChange={(e) => setDiscountVal(e.target.value)}
                  className="bg-surface-container-low text-on-surface text-sm p-2.5 rounded border border-surface-container-high outline-none focus:border-primary font-tabular-data"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Min Order (₹)</label>
                <input
                  type="number"
                  value={minOrder}
                  onChange={(e) => setMinOrder(e.target.value)}
                  className="bg-surface-container-low text-on-surface text-sm p-2.5 rounded border border-surface-container-high outline-none focus:border-primary font-tabular-data"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-lg bg-surface-container text-xs text-on-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-secondary-container text-xs text-primary-fixed font-semibold"
              >
                Create Coupon
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
