"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { adminApi, type AdminCoupon } from "@/lib/api-client";
import { useAdminAuth } from "@/lib/admin-auth-context";
import { formatAdminDate, formatInr } from "@/lib/admin-formatters";

function toDateInputValue(iso?: string): string {
  if (!iso) {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

function toEndOfDayIso(dateStr: string): string {
  return new Date(`${dateStr}T23:59:59.000Z`).toISOString();
}

export default function CouponsPage() {
  const { can } = useAdminAuth();
  const canWrite = can("coupons:write");

  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<AdminCoupon | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [discountTypeInput, setDiscountTypeInput] = useState<"flat" | "percentage">("percentage");
  const [discountValueInput, setDiscountValueInput] = useState("10");
  const [minOrderInput, setMinOrderInput] = useState("999");
  const [maxDiscountInput, setMaxDiscountInput] = useState("");
  const [validUntilInput, setValidUntilInput] = useState(() => toDateInputValue());
  const [isActiveInput, setIsActiveInput] = useState(true);
  const [modalError, setModalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCoupon | null>(null);

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await adminApi.coupons.list({ limit: 100 });
    if (!res.success || !res.data) {
      setError(res.error || "Unable to load coupons.");
      setLoading(false);
      return;
    }
    setCoupons(res.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadCoupons();
  }, [loadCoupons]);

  const filteredCoupons = useMemo(() => {
    const q = search.trim().toUpperCase();
    return coupons.filter((c) => {
      const matchesSearch = !q || c.code.toUpperCase().includes(q);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" ? c.isActive : !c.isActive);
      return matchesSearch && matchesStatus;
    });
  }, [coupons, search, statusFilter]);

  const stats = useMemo(() => {
    const active = coupons.filter((c) => c.isActive).length;
    const inactive = coupons.length - active;
    const totalRedemptions = coupons.reduce((sum, c) => sum + (c.usedCount || 0), 0);
    return {
      total: coupons.length,
      active,
      inactive,
      totalRedemptions,
    };
  }, [coupons]);

  const openCreateModal = () => {
    setEditingCoupon(null);
    setCodeInput("");
    setDiscountTypeInput("percentage");
    setDiscountValueInput("10");
    setMinOrderInput("999");
    setMaxDiscountInput("");
    setValidUntilInput(toDateInputValue());
    setIsActiveInput(true);
    setModalError(null);
    setModalOpen(true);
  };

  const openEditModal = (c: AdminCoupon) => {
    setEditingCoupon(c);
    setCodeInput(c.code);
    setDiscountTypeInput(c.discountType);
    setDiscountValueInput(String(c.discountValue));
    setMinOrderInput(String(c.minOrderValue));
    setMaxDiscountInput(c.maxDiscount !== undefined ? String(c.maxDiscount) : "");
    setValidUntilInput(toDateInputValue(c.validUntil));
    setIsActiveInput(c.isActive);
    setModalError(null);
    setModalOpen(true);
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedCode = codeInput.trim().toUpperCase();
    const discountValue = Number(discountValueInput);
    const minOrderValue = Number(minOrderInput || "0");
    const parsedMax = maxDiscountInput.trim() ? Number(maxDiscountInput.trim()) : null;

    if (!/^[A-Z0-9_-]{3,32}$/.test(normalizedCode)) {
      setModalError("Coupon code must be 3-32 alphanumeric, hyphen, or underscore characters.");
      return;
    }
    if (!Number.isInteger(discountValue) || discountValue <= 0) {
      setModalError("Discount value must be a positive whole number.");
      return;
    }
    if (discountTypeInput === "percentage" && discountValue > 100) {
      setModalError("Percentage discount cannot exceed 100%.");
      return;
    }
    if (!Number.isInteger(minOrderValue) || minOrderValue < 0) {
      setModalError("Minimum order value must be 0 or greater.");
      return;
    }
    if (parsedMax !== null && (!Number.isInteger(parsedMax) || parsedMax <= 0)) {
      setModalError("Maximum discount cap must be a positive whole number.");
      return;
    }
    if (!validUntilInput) {
      setModalError("Expiry date is required.");
      return;
    }

    const expiryIso = toEndOfDayIso(validUntilInput);
    const expiryDateChanged =
      !editingCoupon ||
      toDateInputValue(editingCoupon.validUntil) !== validUntilInput;

    if (expiryDateChanged && new Date(expiryIso).getTime() <= Date.now()) {
      setModalError("Expiry date must be in the future.");
      return;
    }

    setSubmitting(true);
    setModalError(null);
    setError(null);
    setNotice(null);

    if (editingCoupon) {
      const targetId = editingCoupon.id || editingCoupon.code;
      const updates: Parameters<typeof adminApi.coupons.update>[1] = {
        ...(editingCoupon.usedCount ? {} : { code: normalizedCode }),
        discountType: discountTypeInput,
        discountValue,
        minOrderValue,
        maxDiscount: discountTypeInput === "percentage" ? parsedMax : null,
        isActive: isActiveInput,
        ...(expiryDateChanged ? { validUntil: expiryIso } : {}),
      };

      const res = await adminApi.coupons.update(targetId, updates);
      setSubmitting(false);

      if (!res.success || !res.data) {
        setModalError(res.error || "Unable to update coupon.");
        return;
      }

      setModalOpen(false);
      setNotice(`Coupon "${res.data.code}" updated.`);
      await loadCoupons();
      return;
    }

    const res = await adminApi.coupons.create({
      code: normalizedCode,
      discountType: discountTypeInput,
      discountValue,
      minOrderValue,
      ...(discountTypeInput === "percentage" && parsedMax ? { maxDiscount: parsedMax } : {}),
      isActive: isActiveInput,
      validUntil: expiryIso,
    });
    setSubmitting(false);

    if (!res.success || !res.data) {
      setModalError(res.error || "Unable to create coupon.");
      return;
    }

    setModalOpen(false);
    setNotice(`Coupon "${res.data.code}" created.`);
    await loadCoupons();
  };

  const handleToggleActive = async (c: AdminCoupon) => {
    const targetId = c.id || c.code;
    setBusyKey(targetId);
    setError(null);
    setNotice(null);

    const res = await adminApi.coupons.update(targetId, { isActive: !c.isActive });
    setBusyKey(null);

    if (!res.success || !res.data) {
      setError(res.error || `Unable to update "${c.code}".`);
      return;
    }

    setCoupons((prev) =>
      prev.map((item) => ((item.id || item.code) === targetId ? res.data! : item))
    );
    setNotice(
      `Coupon "${c.code}" is now ${res.data.isActive ? "active" : "inactive"}.`
    );
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    const targetId = target.id || target.code;
    setBusyKey(targetId);
    setError(null);
    setNotice(null);

    const res = await adminApi.coupons.delete(targetId);
    setBusyKey(null);
    setDeleteTarget(null);

    if (!res.success || !res.data) {
      setError(res.error || `Unable to remove coupon "${target.code}".`);
      return;
    }

    if (res.data.action === "deactivated") {
      const updated = res.data.coupon;
      setCoupons((prev) =>
        prev.map((item) => ((item.id || item.code) === targetId ? updated : item))
      );
      setNotice(
        `Coupon "${target.code}" has recorded usage or linked orders and was safely deactivated instead of deleted.`
      );
    } else {
      setCoupons((prev) => prev.filter((item) => (item.id || item.code) !== targetId));
      setNotice(`Unused coupon "${target.code}" deleted permanently.`);
    }
  };

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] rounded-full bg-secondary-container/20 blur-[130px] pointer-events-none"></div>

      {/* Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="font-tabular-data text-[11px] text-primary tracking-wider uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Discounts & Promotions
            </span>
            <span className="text-outline text-xs">•</span>
            <span className="text-xs text-on-surface-variant">Coupon Governance</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight font-bold">
            Coupons & Offers
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Create and manage discount codes with server-enforced rules and audited redemption counts.
          </p>
        </div>

        {canWrite && (
          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-secondary-container hover:bg-secondary text-primary-fixed text-xs font-bold transition-all shadow-md border border-primary/20 shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>Create Coupon</span>
          </button>
        )}
      </div>

      {notice && (
        <div className="rounded-xl p-3.5 bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="font-semibold">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl p-4 bg-error-container/30 border border-error/50 text-error text-xs flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadCoupons()}
              className="px-3 py-1 rounded bg-surface-container text-on-surface font-semibold"
            >
              Retry
            </button>
            <button type="button" onClick={() => setError(null)} className="font-semibold">
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Database-Backed Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter">
        <div className="p-space-md rounded-xl bg-surface-container-low/90 border border-surface-container-high/60">
          <span className="text-xs text-on-surface-variant uppercase font-semibold">Total Coupons</span>
          <div className="mt-1 font-headline-lg text-headline-lg text-on-surface font-bold">
            {loading ? "—" : stats.total}
          </div>
        </div>
        <div className="p-space-md rounded-xl bg-surface-container-low/90 border border-surface-container-high/60">
          <span className="text-xs text-emerald-400 uppercase font-semibold">Active</span>
          <div className="mt-1 font-headline-lg text-headline-lg text-emerald-400 font-bold">
            {loading ? "—" : stats.active}
          </div>
        </div>
        <div className="p-space-md rounded-xl bg-surface-container-low/90 border border-surface-container-high/60">
          <span className="text-xs text-outline uppercase font-semibold">Inactive</span>
          <div className="mt-1 font-headline-lg text-headline-lg text-on-surface-variant font-bold">
            {loading ? "—" : stats.inactive}
          </div>
        </div>
        <div className="p-space-md rounded-xl bg-surface-container-low/90 border border-surface-container-high/60">
          <span className="text-xs text-primary uppercase font-semibold">Total Redemptions</span>
          <div className="mt-1 font-headline-lg text-headline-lg text-primary font-bold">
            {loading ? "—" : stats.totalRedemptions}
          </div>
        </div>
      </div>

      {/* Coupons Table Container */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden flex flex-col">
        <div className="p-space-md border-b border-surface-container-high/60 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search coupon code..."
              className="w-full bg-surface-container text-on-surface placeholder:text-outline font-body-sm text-body-sm pl-9 pr-4 py-2 rounded-lg border border-surface-container-high outline-none focus:border-primary uppercase"
            />
          </div>

          <div className="inline-flex rounded-lg bg-surface-container p-0.5 border border-surface-container-high self-start md:self-auto">
            {(
              [
                ["all", "All"],
                ["active", "Active"],
                ["inactive", "Inactive"],
              ] as Array<["all" | "active" | "inactive", string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-3 py-1 text-xs rounded-md font-semibold transition-all ${
                  statusFilter === key
                    ? "bg-primary text-on-primary shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                <th className="py-space-sm px-space-md">Coupon Code</th>
                <th className="py-space-sm px-space-md">Discount</th>
                <th className="py-space-sm px-space-md text-right">Min Order</th>
                <th className="py-space-sm px-space-md text-right">Max Cap</th>
                <th className="py-space-sm px-space-md text-center">Used</th>
                <th className="py-space-sm px-space-md">Valid Until</th>
                <th className="py-space-sm px-space-md">Status</th>
                {canWrite && <th className="py-space-sm px-space-md text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40">
              {loading ? (
                <tr>
                  <td colSpan={canWrite ? 8 : 7} className="py-10 px-space-md text-center text-xs text-outline">
                    Loading coupons...
                  </td>
                </tr>
              ) : filteredCoupons.length === 0 ? (
                <tr>
                  <td colSpan={canWrite ? 8 : 7} className="py-10 px-space-md text-center text-xs text-outline">
                    {coupons.length === 0
                      ? "No coupons exist in the database yet."
                      : "No coupons match the current search or filter."}
                  </td>
                </tr>
              ) : (
                filteredCoupons.map((c) => {
                  const rowKey = c.id || c.code;
                  const isExpired = new Date(c.validUntil).getTime() < Date.now();
                  return (
                    <tr key={rowKey} className="hover:bg-surface-container/60 transition-colors">
                      <td className="py-space-md px-space-md">
                        <span className="px-2.5 py-1 rounded bg-surface-container border border-primary/30 font-tabular-data font-bold text-xs text-primary">
                          {c.code}
                        </span>
                      </td>
                      <td className="py-space-md px-space-md font-tabular-data text-xs font-bold text-emerald-400">
                        {c.discountType === "percentage"
                          ? `${c.discountValue}% OFF`
                          : `${formatInr(c.discountValue)} FLAT`}
                      </td>
                      <td className="py-space-md px-space-md text-right font-tabular-data text-xs text-on-surface">
                        {formatInr(c.minOrderValue)}
                      </td>
                      <td className="py-space-md px-space-md text-right font-tabular-data text-xs text-outline">
                        {c.maxDiscount ? formatInr(c.maxDiscount) : "—"}
                      </td>
                      <td className="py-space-md px-space-md text-center font-tabular-data text-xs font-semibold text-on-surface">
                        {c.usedCount ?? 0}
                      </td>
                      <td className="py-space-md px-space-md text-xs text-outline font-tabular-data">
                        {formatAdminDate(c.validUntil)}
                      </td>
                      <td className="py-space-md px-space-md">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            c.isActive && !isExpired
                              ? "bg-emerald-950/80 text-emerald-300"
                              : isExpired
                              ? "bg-amber-950/80 text-amber-300"
                              : "bg-surface-container text-outline"
                          }`}
                        >
                          {!c.isActive ? "Inactive" : isExpired ? "Expired" : "Active"}
                        </span>
                      </td>
                      {canWrite && (
                        <td className="py-space-md px-space-md text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={busyKey === rowKey}
                              onClick={() => openEditModal(c)}
                              className="px-2 py-1 rounded bg-surface-container hover:bg-surface-container-high text-xs text-on-surface hover:text-primary font-semibold"
                              title="Edit Coupon"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={busyKey === rowKey}
                              onClick={() => void handleToggleActive(c)}
                              className="px-2 py-1 rounded bg-surface-container hover:bg-surface-container-high disabled:opacity-50 text-xs text-on-surface-variant hover:text-on-surface font-semibold"
                            >
                              {c.isActive ? "Deactivate" : "Activate"}
                            </button>
                            <button
                              type="button"
                              disabled={busyKey === rowKey}
                              onClick={() => setDeleteTarget(c)}
                              className="p-1 rounded bg-surface-container hover:bg-error-container/40 disabled:opacity-40 text-outline hover:text-rose-400"
                              title="Delete or Deactivate Coupon"
                            >
                              <span className="material-symbols-outlined text-[16px]">delete</span>
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Coupon Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCoupon}
            className="w-full max-w-md rounded-xl bg-surface-container-lowest border border-surface-container-high p-6 shadow-2xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-surface-container-high">
              <h3 className="font-title-lg text-title-lg text-on-surface font-bold">
                {editingCoupon ? `Edit ${editingCoupon.code}` : "Create Coupon"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-outline hover:text-on-surface"
              >
                ✕
              </button>
            </div>

            {modalError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-error-container/30 border border-error/50 text-error text-xs"
              >
                {modalError}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Coupon Code *</label>
              <input
                type="text"
                value={codeInput}
                disabled={Boolean(editingCoupon && (editingCoupon.usedCount ?? 0) > 0)}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="e.g. FESTIVE15"
                className="w-full bg-surface-container text-on-surface disabled:opacity-60 text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data font-bold uppercase"
                required
              />
              {editingCoupon && (editingCoupon.usedCount ?? 0) > 0 && (
                <span className="text-[11px] text-outline">
                  Code is locked because this coupon has recorded order redemptions.
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Discount Type *</label>
                <select
                  value={discountTypeInput}
                  onChange={(e) =>
                    setDiscountTypeInput(e.target.value as "flat" | "percentage")
                  }
                  className="w-full bg-surface-container text-on-surface text-xs font-semibold p-2.5 rounded-lg border border-surface-container-high outline-none cursor-pointer"
                >
                  <option value="percentage">PERCENTAGE (%)</option>
                  <option value="flat">FLAT (₹)</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">
                  {discountTypeInput === "percentage" ? "Discount (%) *" : "Discount (₹) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  max={discountTypeInput === "percentage" ? 100 : undefined}
                  value={discountValueInput}
                  onChange={(e) => setDiscountValueInput(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none font-tabular-data font-bold"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Min Order (₹) *</label>
                <input
                  type="number"
                  min={0}
                  value={minOrderInput}
                  onChange={(e) => setMinOrderInput(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none font-tabular-data"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">
                  Max Cap (₹, optional)
                </label>
                <input
                  type="number"
                  min={1}
                  disabled={discountTypeInput !== "percentage"}
                  value={discountTypeInput === "percentage" ? maxDiscountInput : ""}
                  onChange={(e) => setMaxDiscountInput(e.target.value)}
                  placeholder={discountTypeInput === "percentage" ? "No cap" : "N/A for flat"}
                  className="w-full bg-surface-container text-on-surface disabled:opacity-50 text-sm p-2.5 rounded-lg border border-surface-container-high outline-none font-tabular-data"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Expiry Date *</label>
              <input
                type="date"
                value={validUntilInput}
                onChange={(e) => setValidUntilInput(e.target.value)}
                className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none font-tabular-data"
                required
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={isActiveInput}
                onChange={(e) => setIsActiveInput(e.target.checked)}
                className="accent-primary"
              />
              <span className="text-on-surface">Active (eligible for storefront checkout)</span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-container-high">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-secondary-container hover:bg-secondary disabled:opacity-50 text-primary-fixed text-xs font-bold"
              >
                {submitting
                  ? "Saving..."
                  : editingCoupon
                  ? "Save Changes"
                  : "Create Coupon"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete / Deactivate Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-xl bg-surface-container-lowest border border-surface-container-high p-6 shadow-2xl flex flex-col gap-4">
            <h3 className="font-title-lg text-title-lg text-on-surface font-bold">
              Remove Coupon {deleteTarget.code}
            </h3>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Coupons that have been redeemed or referenced by existing orders are safely deactivated to preserve order history; unused coupons are deleted permanently.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-container-high">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyKey === (deleteTarget.id || deleteTarget.code)}
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 rounded-lg bg-error-container hover:bg-error text-error hover:text-on-error disabled:opacity-50 text-xs font-bold"
              >
                {busyKey === (deleteTarget.id || deleteTarget.code)
                  ? "Processing..."
                  : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
