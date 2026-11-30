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
      title: title || "Promotional Discount",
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
    alert(`Coupon code ${newCoupon.code} created!`);
  };

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] rounded-full bg-secondary-container/20 blur-[130px] pointer-events-none"></div>

      {/* Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="font-tabular-data text-[11px] text-primary tracking-wider uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Discounts & Promotions
            </span>
            <span className="text-outline text-xs">•</span>
            <span className="text-xs text-on-surface-variant">Marketing</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight font-bold">
            Coupons & Offers
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Create and manage promotional discount codes and minimum cart requirements.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-secondary-container hover:bg-secondary text-primary-fixed text-xs font-bold transition-all shadow-md border border-primary/20 shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          <span>Create Coupon</span>
        </button>
      </div>

      {/* Coupons Table Container */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden flex flex-col">
        <div className="p-space-md border-b border-surface-container-high/60 flex items-center justify-between">
          <h2 className="font-title-lg text-title-lg text-on-surface font-bold">
            Active & Expired Vouchers
          </h2>
          <span className="text-xs text-outline font-tabular-data">
            {coupons.filter((c) => c.status === "Active").length} active codes
          </span>
        </div>

        {/* Responsive Table Wrapper */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                <th className="py-space-sm px-space-md">Coupon Code</th>
                <th className="py-space-sm px-space-md">Offer Title</th>
                <th className="py-space-sm px-space-md">Discount</th>
                <th className="py-space-sm px-space-md text-right">Min Order</th>
                <th className="py-space-sm px-space-md text-center">Usage</th>
                <th className="py-space-sm px-space-md">Expiry Date</th>
                <th className="py-space-sm px-space-md text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40">
              {coupons.map((c) => (
                <tr key={c.id} className="hover:bg-surface-container/60 transition-colors">
                  <td className="py-space-md px-space-md">
                    <span className="px-2.5 py-1 rounded bg-surface-container border border-primary/30 font-tabular-data font-bold text-xs text-primary">
                      {c.code}
                    </span>
                  </td>
                  <td className="py-space-md px-space-md font-medium text-xs text-on-surface">
                    {c.title}
                  </td>
                  <td className="py-space-md px-space-md font-tabular-data text-xs font-bold text-emerald-400">
                    {c.discountType === "Percentage" ? `${c.discountValue}% OFF` : `₹${c.discountValue} FLAT`}
                  </td>
                  <td className="py-space-md px-space-md text-right font-tabular-data text-xs text-on-surface">
                    ₹{c.minOrderValue.toLocaleString("en-IN")}
                  </td>
                  <td className="py-space-md px-space-md text-center font-tabular-data text-xs text-outline">
                    {c.usageCount} / {c.usageLimit}
                  </td>
                  <td className="py-space-md px-space-md text-xs text-outline font-tabular-data">
                    {c.expiresAt}
                  </td>
                  <td className="py-space-md px-space-md text-right">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        c.status === "Active"
                          ? "bg-emerald-950/80 text-emerald-300"
                          : "bg-surface-container text-outline"
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Coupon Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-xl bg-surface-container-lowest border border-surface-container-high p-6 shadow-2xl flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between pb-2 border-b border-surface-container-high">
              <h3 className="font-title-lg text-title-lg text-on-surface font-bold">Create Coupon</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-outline hover:text-on-surface"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Coupon Code *</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. FESTIVE25"
                className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data font-bold uppercase"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Offer Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Festival Season 25% Off"
                className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Discount (% or ₹)</label>
                <input
                  type="number"
                  value={discountVal}
                  onChange={(e) => setDiscountVal(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none font-tabular-data"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Min Order (₹)</label>
                <input
                  type="number"
                  value={minOrder}
                  onChange={(e) => setMinOrder(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none font-tabular-data"
                  required
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-container-high">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-secondary-container hover:bg-secondary text-primary-fixed text-xs font-bold"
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
