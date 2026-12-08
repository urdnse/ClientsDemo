"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  adminApi,
  type AdminSettingsData,
  type AdminSilverRateConfig,
} from "@/lib/api-client";
import { useAdminAuth } from "@/lib/admin-auth-context";
import { formatAdminDate } from "@/lib/admin-formatters";
import { formatSilverRateUnit } from "@/lib/silver-pricing";

function ReadinessBadge({
  ready,
  readyLabel = "Configured",
  unreadyLabel = "Not Configured",
}: {
  ready: boolean;
  readyLabel?: string;
  unreadyLabel?: string;
}) {
  return (
    <span
      className={`px-2.5 py-0.5 rounded text-[11px] font-bold uppercase ${
        ready
          ? "bg-emerald-950/80 text-emerald-300"
          : "bg-amber-950/80 text-amber-300"
      }`}
    >
      {ready ? readyLabel : unreadyLabel}
    </span>
  );
}

export default function StoreSettingsPage() {
  const { can } = useAdminAuth();
  const [settings, setSettings] = useState<AdminSettingsData | null>(null);
  const [silverRate, setSilverRate] = useState<AdminSilverRateConfig | null>(null);
  const [rateInput, setRateInput] = useState("");
  const [purityInput, setPurityInput] = useState("925");
  const [unitInput, setUnitInput] = useState("INR_PER_10G");
  const [sourceInput, setSourceInput] = useState("Manual Admin Entry");
  const [silverRateError, setSilverRateError] = useState<string | null>(null);
  const [silverRateSuccess, setSilverRateSuccess] = useState<string | null>(null);
  const [savingSilverRate, setSavingSilverRate] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [submittingPassword, setSubmittingPassword] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [res, rateRes] = await Promise.all([
      adminApi.settings.get(),
      adminApi.silverRate.get(),
    ]);
    if (!res.success || !res.data) {
      setError(res.error || "Unable to load store settings and system readiness.");
      setLoading(false);
      return;
    }
    setSettings(res.data);
    if (rateRes.success) {
      const rateData = rateRes.data ?? null;
      setSilverRate(rateData);
      if (rateData) {
        setRateInput(String(rateData.rate));
        setPurityInput(rateData.purity);
        setUnitInput(rateData.unit);
        setSourceInput(rateData.source);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword) {
      setPasswordError("Enter your current administrator password.");
      return;
    }
    if (newPassword.length < 12) {
      setPasswordError("New password must be at least 12 characters long.");
      return;
    }
    if (newPassword.length > 128) {
      setPasswordError("New password cannot exceed 128 characters.");
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError("New password must be different from your current password.");
      return;
    }
    if (confirmPassword !== newPassword) {
      setPasswordError("New password confirmation does not match.");
      return;
    }

    setSubmittingPassword(true);
    const res = await adminApi.auth.changePassword({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    setSubmittingPassword(false);

    if (!res.success || !res.data) {
      setPasswordError(res.error || "Unable to update administrator password.");
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    const revokedCount = res.data.revokedOtherSessionsCount;
    setPasswordSuccess(
      `Administrator password updated cleanly. Your current session remains active and ${revokedCount} other session${
        revokedCount === 1 ? " was" : "s were"
      } revoked.`
    );
    await loadSettings();
  };

  const handleSilverRateSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSilverRateError(null);
    setSilverRateSuccess(null);

    const parsedRate = Number(rateInput);
    if (!Number.isFinite(parsedRate) || parsedRate <= 0) {
      setSilverRateError("Enter a valid positive silver market rate.");
      return;
    }

    setSavingSilverRate(true);
    const res = await adminApi.silverRate.update({
      rate: Math.round(parsedRate * 100) / 100,
      purity: purityInput.trim() || "925",
      unit: unitInput.trim() || "INR_PER_10G",
      source: sourceInput.trim() || "Manual Admin Entry",
    });
    setSavingSilverRate(false);

    if (!res.success || !res.data) {
      setSilverRateError(res.error || "Unable to update silver market rate.");
      return;
    }

    setSilverRate(res.data);
    setSilverRateSuccess(
      `Silver rate updated to ₹${res.data.rate.toLocaleString("en-IN")} (${formatSilverRateUnit(
        res.data.unit
      )}). Dynamic product prices now reflect this market rate without changing saved reference rates.`
    );
  };

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] rounded-full bg-secondary-container/20 blur-[130px] pointer-events-none"></div>

      {/* Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md border-b border-surface-container-high/60 pb-5">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="font-tabular-data text-[11px] text-primary tracking-wider uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              System &amp; Security
            </span>
            <span className="text-outline text-xs">•</span>
            <span className="text-xs text-on-surface-variant">Settings &amp; Credentials</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight font-bold">
            Store Settings &amp; Security
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Inspect read-only store configuration, live integration readiness, and rotate your administrator password safely.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadSettings()}
          disabled={loading}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold border border-surface-container-high transition-colors self-start lg:self-auto"
        >
          <span className="material-symbols-outlined text-[18px]">refresh</span>
          <span>Refresh Status</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="relative z-10 rounded-xl p-4 bg-error-container/30 border border-error/50 text-error text-xs flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadSettings()}
            className="px-3 py-1 rounded bg-error text-on-error font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {loading && !settings ? (
        <div className="p-10 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 text-center text-xs text-outline">
          Loading store configuration and operational readiness...
        </div>
      ) : !settings ? null : (
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column: Read-Only Store Details & Integration Readiness */}
          <div className="flex flex-col gap-6">
            <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-title-lg text-base text-on-surface font-bold flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">
                    storefront
                  </span>
                  <span>Store Configuration (Read-Only)</span>
                </h2>
                <span className="px-2 py-0.5 rounded bg-surface-container text-[10px] font-semibold uppercase text-outline">
                  Read-Only
                </span>
              </div>

              <div className="flex flex-col gap-3 text-xs">
                <div className="p-3 rounded-lg bg-surface-container flex justify-between gap-3">
                  <span className="text-outline">Brand Name</span>
                  <span className="font-semibold text-on-surface">{settings.store.brandName}</span>
                </div>
                <div className="p-3 rounded-lg bg-surface-container flex justify-between gap-3">
                  <span className="text-outline">Public Support Email</span>
                  <span className="font-semibold text-on-surface">
                    {settings.store.supportEmail}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-surface-container flex justify-between gap-3">
                  <span className="text-outline">Currency &amp; Tax Rate</span>
                  <span className="font-semibold text-on-surface font-tabular-data">
                    {settings.store.currency} • {settings.store.gstRatePercent}% GST
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-surface-container flex justify-between gap-3">
                  <span className="text-outline">Shipping Policy</span>
                  <span className="font-medium text-on-surface text-right">
                    {settings.store.shippingPolicy}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-surface-container flex justify-between gap-3">
                  <span className="text-outline">Legal Entity / GSTIN</span>
                  <span className="text-outline italic">
                    {settings.store.legalEntityName && settings.store.gstin
                      ? `${settings.store.legalEntityName} (${settings.store.gstin})`
                      : "Unavailable (no DB StoreSetting table)"}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-surface-container flex justify-between gap-3">
                  <span className="text-outline">Warehouse / Store Address</span>
                  <span className="text-outline italic">
                    {settings.store.flagshipAddress || "Unavailable (not configured in DB)"}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-outline leading-relaxed">
                {settings.store.unavailableNotice}
              </p>
            </div>

            <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-title-lg text-base text-on-surface font-bold flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">
                    verified_user
                  </span>
                  <span>Operational Readiness</span>
                </h2>
                <span className="text-[11px] text-outline font-tabular-data">
                  Env: {settings.system.environment}
                </span>
              </div>

              <div className="flex flex-col gap-2.5 text-xs">
                <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container">
                  <span className="font-medium text-on-surface">PostgreSQL Database</span>
                  <ReadinessBadge
                    ready={settings.system.databaseReady}
                    readyLabel="Connected"
                    unreadyLabel="Unavailable"
                  />
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container">
                  <span className="font-medium text-on-surface">Razorpay API Credentials</span>
                  <ReadinessBadge ready={settings.integrations.razorpayConfigured} />
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container">
                  <span className="font-medium text-on-surface">Razorpay Webhook Secret</span>
                  <ReadinessBadge ready={settings.integrations.razorpayWebhookConfigured} />
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container">
                  <span className="font-medium text-on-surface">Cloudinary Media Uploads</span>
                  <ReadinessBadge ready={settings.integrations.cloudinaryConfigured} />
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container">
                  <span className="font-medium text-on-surface">Signing Secret (JWT_SECRET)</span>
                  <ReadinessBadge ready={settings.integrations.jwtSecretConfigured} />
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container">
                  <span className="font-medium text-on-surface">Active Persistent Sessions</span>
                  <span className="font-tabular-data text-primary font-bold">
                    {settings.system.yourActiveSessions} yours / {settings.system.activeAdminSessions} total
                  </span>
                </div>
              </div>

              <span className="text-[11px] text-outline font-tabular-data">
                Last checked: {formatAdminDate(settings.system.checkedAt)}
              </span>
            </div>

            <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-title-lg text-base text-on-surface font-bold flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">
                    trending_up
                  </span>
                  <span>Silver Market Rate</span>
                </h2>
                <span className="text-[11px] text-outline font-tabular-data">
                  {silverRate
                    ? `Updated: ${formatAdminDate(silverRate.updatedAt)}`
                    : "Not Configured"}
                </span>
              </div>

              {silverRate ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="p-3 rounded-lg bg-surface-container">
                    <div className="text-outline">Current Rate</div>
                    <div className="font-bold text-primary font-tabular-data mt-0.5">
                      ₹{silverRate.rate.toLocaleString("en-IN")} ({formatSilverRateUnit(silverRate.unit)})
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-surface-container">
                    <div className="text-outline">Purity</div>
                    <div className="font-semibold text-on-surface mt-0.5">{silverRate.purity}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-surface-container col-span-2 sm:col-span-1">
                    <div className="text-outline">Source</div>
                    <div className="font-medium text-on-surface truncate mt-0.5">{silverRate.source}</div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-amber-300 bg-amber-950/30 border border-amber-500/30 rounded-lg p-3">
                  No silver market rate has been configured yet. Products using Match Silver Market Price fall back to their default selling price until an administrator sets a rate.
                </p>
              )}

              {silverRateSuccess && (
                <div className="rounded-lg p-3 bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs">
                  {silverRateSuccess}
                </div>
              )}
              {silverRateError && (
                <div role="alert" className="rounded-lg p-3 bg-error-container/30 border border-error/50 text-error text-xs">
                  {silverRateError}
                </div>
              )}

              {can("settings:write") && (
                <form onSubmit={(e) => void handleSilverRateSave(e)} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="silver-rate-value" className="uppercase font-semibold text-outline">
                      Market Rate (₹)
                    </label>
                    <input
                      id="silver-rate-value"
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={rateInput}
                      onChange={(e) => setRateInput(e.target.value)}
                      placeholder="e.g. 95000.00"
                      className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data font-bold"
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="silver-rate-unit" className="uppercase font-semibold text-outline">
                      Unit
                    </label>
                    <select
                      id="silver-rate-unit"
                      value={unitInput}
                      onChange={(e) => setUnitInput(e.target.value)}
                      className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                    >
                      <option value="INR_PER_10G">INR per 10g</option>
                      <option value="INR_PER_GRAM">INR per gram</option>
                      <option value="INR_PER_KG">INR per kg</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="silver-rate-purity" className="uppercase font-semibold text-outline">
                      Purity
                    </label>
                    <input
                      id="silver-rate-purity"
                      type="text"
                      value={purityInput}
                      onChange={(e) => setPurityInput(e.target.value)}
                      placeholder="925"
                      className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="silver-rate-source" className="uppercase font-semibold text-outline">
                      Rate Source
                    </label>
                    <input
                      id="silver-rate-source"
                      type="text"
                      value={sourceInput}
                      onChange={(e) => setSourceInput(e.target.value)}
                      placeholder="Manual Admin Entry"
                      className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={savingSilverRate}
                      className="w-full py-2.5 px-4 rounded-lg bg-secondary-container hover:bg-secondary disabled:opacity-50 text-primary-fixed text-xs font-bold transition-all cursor-pointer"
                    >
                      {savingSilverRate ? "Saving Silver Rate..." : "Update Silver Market Rate"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Right Column: Admin Account & Change Password */}
          <div className="flex flex-col gap-6">
            <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
              <h2 className="font-title-lg text-base text-on-surface font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">
                  admin_panel_settings
                </span>
                <span>Authenticated Administrator</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-surface-container">
                  <div className="text-outline">Name</div>
                  <div className="font-semibold text-on-surface mt-0.5">
                    {settings.account.name}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-surface-container">
                  <div className="text-outline">Role</div>
                  <div className="font-bold uppercase text-primary mt-0.5">
                    {settings.account.role}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-surface-container sm:col-span-2">
                  <div className="text-outline">Email</div>
                  <div className="font-semibold text-on-surface mt-0.5">
                    {settings.account.email}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-surface-container sm:col-span-2 flex justify-between items-center">
                  <span className="text-outline">Password Rotation Timestamp</span>
                  <span className="text-outline italic">
                    {settings.account.passwordUpdatedAt
                      ? formatAdminDate(settings.account.passwordUpdatedAt)
                      : "Not tracked separately"}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="font-title-lg text-base text-on-surface font-bold flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">lock</span>
                  <span>Change Administrator Password</span>
                </h2>
                <p className="text-xs text-outline">
                  Updates your password hash with scrypt and immediately revokes all other active admin sessions while keeping this browser signed in.
                </p>
              </div>

              {passwordSuccess && (
                <div className="rounded-lg p-3.5 bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-center justify-between gap-2">
                  <span>{passwordSuccess}</span>
                  <button
                    type="button"
                    onClick={() => setPasswordSuccess(null)}
                    className="font-semibold hover:underline"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {passwordError && (
                <div
                  role="alert"
                  className="rounded-lg p-3.5 bg-error-container/30 border border-error/50 text-error text-xs"
                >
                  {passwordError}
                </div>
              )}

              <form onSubmit={(e) => void handlePasswordChange(e)} className="flex flex-col gap-3.5">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="current-password"
                    className="text-xs uppercase font-semibold text-outline"
                  >
                    Current Password
                  </label>
                  <input
                    id="current-password"
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="new-password"
                    className="text-xs uppercase font-semibold text-outline"
                  >
                    New Password (minimum 12 characters)
                  </label>
                  <input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    maxLength={128}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="confirm-password"
                    className="text-xs uppercase font-semibold text-outline"
                  >
                    Confirm New Password
                  </label>
                  <input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    maxLength={128}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingPassword}
                  className="mt-1 py-2.5 px-4 rounded-lg bg-secondary-container hover:bg-secondary disabled:opacity-50 text-primary-fixed text-xs font-bold transition-all cursor-pointer"
                >
                  {submittingPassword ? "Updating Password..." : "Update Password"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
