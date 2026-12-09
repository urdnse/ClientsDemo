"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  LocateFixed,
  MapPin,
  RefreshCw,
} from "lucide-react";
import { LocationPermissionModal } from "@/components/address/LocationPermissionModal";
import { shriviApi } from "@/lib/api-client";
import type {
  GeocoderAttribution,
  PincodeLookupResult,
  PincodePostOfficeSuggestion,
} from "@/server/services/locationService";

export interface AddressFieldValues {
  street: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

type EditableField = keyof AddressFieldValues;

const INDIAN_PINCODE_RE = /^[1-9][0-9]{5}$/;
const SESSION_PROMPT_DISMISSED_KEY = "shrivi_location_prompt_dismissed";
const CLIENT_PINCODE_CACHE = new Map<string, PincodeLookupResult>();

interface PendingConflictSuggestion {
  sourceLabel: string;
  suggested: Partial<AddressFieldValues>;
}

interface SmartAddressFieldsProps {
  value: AddressFieldValues;
  onChange: (next: AddressFieldValues) => void;
  /** Shows the friendly explanation popup once per session when entering address entry */
  autoPromptLocation?: boolean;
  /** Prevents auto-popup when editing an existing saved address */
  isEditingExisting?: boolean;
  /** Optional street label customization */
  streetLabel?: string;
  /** Optional street placeholder */
  streetPlaceholder?: string;
  /** Callback when user manually alters a field (e.g. resets savedAddressId="custom") */
  onManualFieldEdit?: () => void;
}

function getSessionPromptDismissed(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return sessionStorage.getItem(SESSION_PROMPT_DISMISSED_KEY) === "1";
  } catch {
    return true;
  }
}

function markSessionPromptDismissed(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(SESSION_PROMPT_DISMISSED_KEY, "1");
  } catch {
    // ignore storage quota errors
  }
}

export function SmartAddressFields({
  value,
  onChange,
  autoPromptLocation = false,
  isEditingExisting = false,
  streetLabel = "House / Flat No., Building, Street & Landmark",
  streetPlaceholder = "House/Flat no., building name, street, landmark",
  onManualFieldEdit,
}: SmartAddressFieldsProps) {
  const latestValueRef = useRef<AddressFieldValues>(value);
  latestValueRef.current = value;

  // Tracks fields explicitly typed by the user so PIN/GPS suggestions never silently overwrite them
  const manuallyEditedRef = useRef<Set<EditableField>>(new Set());
  // Tracks the last values automatically suggested so subsequent PIN/GPS updates can refine them cleanly
  const lastAutoValuesRef = useRef<Partial<AddressFieldValues>>({});
  const lastLookedUpPinRef = useRef<string>("");
  const pinAbortRef = useRef<AbortController | null>(null);
  const locatingRef = useRef<boolean>(false);

  const [promptOpen, setPromptOpen] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<{
    type: "success" | "denied" | "error";
    message: string;
    canRetry?: boolean;
    attribution?: GeocoderAttribution;
  } | null>(null);

  const [pinLoading, setPinLoading] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [postalInfo, setPostalInfo] = useState<PincodeLookupResult | null>(null);
  const [selectedPostOffice, setSelectedPostOffice] = useState<string>("");
  const [pendingConflict, setPendingConflict] = useState<PendingConflictSuggestion | null>(null);

  // Reset locating mutex on unmount / React strict-mode remount
  useEffect(() => {
    return () => {
      locatingRef.current = false;
    };
  }, []);

  // Show smart location explanation popup AT MOST ONCE per session without calling geolocation on load,
  // and react cleanly if the user updates browser location permission (Blocked -> Allowed)
  useEffect(() => {
    let cancelled = false;
    let permStatus: PermissionStatus | null = null;

    const handlePermissionChange = () => {
      if (!permStatus || cancelled) return;
      if (permStatus.state !== "denied") {
        setGpsStatus((prev) => (prev?.type === "denied" ? null : prev));
      }
    };

    const initPermissions = async () => {
      try {
        if (typeof navigator !== "undefined" && navigator.permissions?.query) {
          permStatus = await navigator.permissions.query({
            name: "geolocation" as PermissionName,
          });
          if (typeof permStatus.addEventListener === "function") {
            permStatus.addEventListener("change", handlePermissionChange);
          } else {
            permStatus.onchange = handlePermissionChange;
          }
          if (permStatus.state === "denied") {
            markSessionPromptDismissed();
            return;
          }
        }
      } catch {
        // Permissions API is optional; continue safely when unsupported (e.g. older WebViews/Safari)
      }

      if (!cancelled && autoPromptLocation && !isEditingExisting && !getSessionPromptDismissed()) {
        setPromptOpen(true);
      }
    };

    void initPermissions();
    return () => {
      cancelled = true;
      if (permStatus) {
        if (typeof permStatus.removeEventListener === "function") {
          permStatus.removeEventListener("change", handlePermissionChange);
        } else if (permStatus.onchange === handlePermissionChange) {
          permStatus.onchange = null;
        }
      }
    };
  }, [autoPromptLocation, isEditingExisting]);

  const applySmartSuggestion = useCallback(
    (
      suggestion: Partial<AddressFieldValues>,
      sourceLabel: string
    ) => {
      const current = latestValueRef.current;
      const next: AddressFieldValues = { ...current };
      const conflicted: Partial<AddressFieldValues> = {};
      let hasConflict = false;

      (Object.keys(suggestion) as EditableField[]).forEach((field) => {
        const incoming = suggestion[field]?.trim();
        if (!incoming) return;

        const existingVal = current[field]?.trim() || "";
        const wasManuallyEdited = manuallyEditedRef.current.has(field);
        const matchesPreviousAuto =
          lastAutoValuesRef.current[field] !== undefined &&
          existingVal === lastAutoValuesRef.current[field];

        if (!existingVal || !wasManuallyEdited || matchesPreviousAuto) {
          next[field] = incoming;
          lastAutoValuesRef.current[field] = incoming;
          manuallyEditedRef.current.delete(field);
        } else if (existingVal.toLowerCase() !== incoming.toLowerCase()) {
          conflicted[field] = incoming;
          hasConflict = true;
        }
      });

      onChange(next);
      setPendingConflict(hasConflict ? { sourceLabel, suggested: conflicted } : null);
    },
    [onChange]
  );

  const performPincodeLookup = useCallback(
    async (pin: string) => {
      if (!INDIAN_PINCODE_RE.test(pin)) return;

      const cached = CLIENT_PINCODE_CACHE.get(pin);
      if (cached) {
        setPinError(null);
        setPostalInfo(cached);
        setSelectedPostOffice(cached.postOffices[0]?.name || "");
        applySmartSuggestion(
          {
            city: cached.city,
            state: cached.state,
            country: cached.country || "India",
          },
          `PIN ${pin}`
        );
        return;
      }

      pinAbortRef.current?.abort();
      const controller = new AbortController();
      pinAbortRef.current = controller;

      setPinLoading(true);
      setPinError(null);

      const res = await shriviApi.location.lookupPincode(pin, controller.signal);

      if (controller.signal.aborted) return;
      setPinLoading(false);

      if (!res.success || !res.data) {
        setPostalInfo(null);
        setSelectedPostOffice("");
        setPinError(
          res.error ||
            "Could not verify this PIN code automatically. Please enter your city and state manually."
        );
        return;
      }

      CLIENT_PINCODE_CACHE.set(pin, res.data);
      setPostalInfo(res.data);
      setSelectedPostOffice(res.data.postOffices[0]?.name || "");
      applySmartSuggestion(
        {
          city: res.data.city,
          state: res.data.state,
          country: res.data.country || "India",
        },
        `PIN ${pin}`
      );
    },
    [applySmartSuggestion]
  );

  // Debounced PIN lookup triggered automatically once all 6 digits are entered
  useEffect(() => {
    const cleanPin = value.pincode.trim();
    if (cleanPin.length < 6) {
      setPinError(null);
      setPostalInfo(null);
      setSelectedPostOffice("");
      lastLookedUpPinRef.current = "";
      return;
    }

    if (!INDIAN_PINCODE_RE.test(cleanPin)) {
      setPostalInfo(null);
      setSelectedPostOffice("");
      setPinError("Please enter a valid 6-digit Indian PIN code (first digit 1–9).");
      return;
    }

    if (lastLookedUpPinRef.current === cleanPin) {
      return;
    }

    const timer = window.setTimeout(() => {
      lastLookedUpPinRef.current = cleanPin;
      void performPincodeLookup(cleanPin);
    }, 250);

    return () => window.clearTimeout(timer);
  }, [value.pincode, performPincodeLookup]);

  const handleFieldInput = (field: EditableField, rawVal: string) => {
    const nextVal =
      field === "pincode" ? rawVal.replace(/\D/g, "").slice(0, 6) : rawVal;

    manuallyEditedRef.current.add(field);
    onManualFieldEdit?.();
    setPendingConflict((prev) => {
      if (!prev) return null;
      const copy = { ...prev.suggested };
      delete copy[field];
      return Object.keys(copy).length > 0 ? { ...prev, suggested: copy } : null;
    });

    onChange({
      ...value,
      [field]: nextVal,
    });
  };

  const handleSelectPostOffice = (poName: string) => {
    setSelectedPostOffice(poName);
    if (!postalInfo) return;
    const match: PincodePostOfficeSuggestion | undefined = postalInfo.postOffices.find(
      (po) => po.name === poName
    );
    if (!match) return;

    const refinedCity = match.district || match.block || postalInfo.city;
    const refinedState = match.state || postalInfo.state;

    applySmartSuggestion(
      {
        city: refinedCity,
        state: refinedState,
      },
      `Post Office ${match.name}`
    );
  };

  const handleAppendPostOfficeToStreet = () => {
    if (!selectedPostOffice) return;
    const curStreet = value.street.trim();
    if (curStreet.toLowerCase().includes(selectedPostOffice.toLowerCase())) return;
    const updatedStreet = curStreet ? `${curStreet}, ${selectedPostOffice}` : selectedPostOffice;
    manuallyEditedRef.current.add("street");
    onManualFieldEdit?.();
    onChange({ ...value, street: updatedStreet });
  };

  const handleUseCurrentLocation = () => {
    if (locatingRef.current) return;
    markSessionPromptDismissed();

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setPromptOpen(false);
      setGpsStatus({
        type: "error",
        canRetry: false,
        message:
          "Location detection is not supported by this browser. Manual address entry and 6-digit PIN lookup are available below.",
      });
      return;
    }

    if (typeof window !== "undefined" && window.isSecureContext === false) {
      setPromptOpen(false);
      setGpsStatus({
        type: "error",
        canRetry: false,
        message:
          "Location detection requires a secure HTTPS connection. Please enter your 6-digit PIN code or address manually.",
      });
      return;
    }

    locatingRef.current = true;
    setLocatingGps(true);
    setGpsStatus(null);

    try {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            const res = await shriviApi.location.reverseGeocode(latitude, longitude);

            if (!res.success || !res.data) {
              setGpsStatus({
                type: "error",
                canRetry: true,
                message:
                  res.error ||
                  "Device coordinates were obtained, but address lookup is unavailable right now. Click Retry GPS or enter your 6-digit PIN code manually.",
              });
              return;
            }

            const detected = res.data;
            if (detected.pincode && INDIAN_PINCODE_RE.test(detected.pincode)) {
              lastLookedUpPinRef.current = detected.pincode;
              void performPincodeLookup(detected.pincode);
            }

            applySmartSuggestion(
              {
                street: detected.streetSuggestion || detected.locality || "",
                city: detected.city || detected.district || "",
                state: detected.state || "",
                pincode: detected.pincode || "",
                country: detected.country || "India",
              },
              "GPS location"
            );

            setGpsStatus({
              type: "success",
              message:
                "Location detected. Please verify your address (and add house/flat number if needed).",
              attribution: detected.attribution,
            });
          } finally {
            locatingRef.current = false;
            setLocatingGps(false);
            setPromptOpen(false);
          }
        },
        (geoError) => {
          locatingRef.current = false;
          setLocatingGps(false);
          setPromptOpen(false);

          if (geoError.code === 1) {
            const blockedByPolicy = /permissions policy/i.test(geoError.message || "");
            setGpsStatus({
              type: "denied",
              canRetry: true,
              message: blockedByPolicy
                ? "Location access was blocked by site policy cache. Refresh the page and try again, or enter your 6-digit PIN code manually."
                : "Location permission is blocked for this site. Enable Location via your browser's lock / site-settings icon in the address bar (and verify Location Services is on in device settings), then click Retry GPS — or enter your 6-digit PIN code manually.",
            });
          } else if (geoError.code === 2) {
            setGpsStatus({
              type: "error",
              canRetry: true,
              message:
                "Your device could not determine its current location (GPS/Wi-Fi signal unavailable or OS location services turned off). Turn on device location and click Retry GPS, or enter your 6-digit PIN code manually.",
            });
          } else if (geoError.code === 3) {
            setGpsStatus({
              type: "error",
              canRetry: true,
              message:
                "Location request timed out before GPS responded. Click Retry GPS or enter your 6-digit PIN code manually.",
            });
          } else {
            setGpsStatus({
              type: "error",
              canRetry: true,
              message:
                "Unable to read device location right now. Click Retry GPS or enter your 6-digit PIN code manually.",
            });
          }
        },
        {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 120000,
        }
      );
    } catch {
      locatingRef.current = false;
      setLocatingGps(false);
      setPromptOpen(false);
      setGpsStatus({
        type: "error",
        canRetry: true,
        message:
          "Unable to start device location request in this browser. Click Retry GPS or enter your 6-digit PIN code manually.",
      });
    }
  };

  const handleDismissPrompt = () => {
    markSessionPromptDismissed();
    setPromptOpen(false);
  };

  const handleApplyPendingConflict = () => {
    if (!pendingConflict) return;
    const next = { ...value };
    (Object.keys(pendingConflict.suggested) as EditableField[]).forEach((field) => {
      const val = pendingConflict.suggested[field];
      if (val) {
        next[field] = val;
        lastAutoValuesRef.current[field] = val;
        manuallyEditedRef.current.delete(field);
      }
    });
    onChange(next);
    setPendingConflict(null);
  };

  return (
    <>
      <LocationPermissionModal
        open={promptOpen}
        locating={locatingGps}
        onUseCurrentLocation={handleUseCurrentLocation}
        onEnterManually={handleDismissPrompt}
      />

      <div className="flex flex-col gap-md">
        {/* Location Detection Bar */}
        <div className="flex flex-wrap items-center justify-between gap-sm bg-[#F8F5EF] border border-[#C6A66B]/40 rounded-sm px-md py-sm">
          <div className="flex items-center gap-xs text-xs text-on-surface-variant">
            <MapPin className="w-3.5 h-3.5 text-[#430F22] shrink-0" />
            <span>
              Enter your <strong className="text-[#430F22]">6-digit PIN code</strong> for postal autofill or detect via GPS.
            </span>
          </div>
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={locatingGps}
            className="inline-flex items-center gap-1.5 bg-[#430F22] text-[#F8F5EF] hover:bg-[#5A1830] px-md py-xs rounded-sm font-label text-[11px] uppercase tracking-wider transition-colors disabled:opacity-60"
          >
            {locatingGps ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <LocateFixed className="w-3.5 h-3.5 text-[#C6A66B]" />
            )}
            <span>{locatingGps ? "Detecting..." : "Use My Current Location"}</span>
          </button>
        </div>

        {/* GPS Status Banner */}
        {gpsStatus && (
          <div
            role={gpsStatus.type === "error" ? "alert" : "status"}
            className={`rounded-sm p-sm px-md text-xs flex flex-wrap items-center justify-between gap-sm border ${
              gpsStatus.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : gpsStatus.type === "denied"
                ? "bg-[#F8F5EF] border-[#C6A66B] text-[#430F22]"
                : "bg-red-50 border-red-200 text-error"
            }`}
          >
            <div className="flex items-start gap-xs">
              {gpsStatus.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div className="flex flex-col gap-0.5">
                <span>{gpsStatus.message}</span>
                {gpsStatus.attribution && (
                  <span className="text-[11px] opacity-80">
                    {gpsStatus.attribution.url ? (
                      <a
                        href={gpsStatus.attribution.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:opacity-100"
                      >
                        {gpsStatus.attribution.label}
                      </a>
                    ) : (
                      gpsStatus.attribution.label
                    )}
                  </span>
                )}
              </div>
            </div>
            {gpsStatus.canRetry && (
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={locatingGps}
                className="inline-flex items-center gap-1 font-label text-[10px] uppercase tracking-wider underline hover:opacity-80"
              >
                <RefreshCw className="w-3 h-3" />
                Retry GPS
              </button>
            )}
          </div>
        )}

        {/* Confirmation bar when customer already hand-edited fields */}
        {pendingConflict && (
          <div
            role="status"
            className="bg-[#F8F5EF] border border-[#C6A66B] rounded-sm p-sm px-md text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-sm"
          >
            <span className="text-[#430F22]">
              {pendingConflict.sourceLabel} suggests{" "}
              <strong>
                {Object.values(pendingConflict.suggested).filter(Boolean).join(", ")}
              </strong>
              . Keep your edited entries or apply suggestions?
            </span>
            <div className="flex items-center gap-xs shrink-0">
              <button
                type="button"
                onClick={handleApplyPendingConflict}
                className="bg-[#430F22] text-[#F8F5EF] px-sm py-1 rounded-sm font-label text-[10px] uppercase tracking-wider"
              >
                Apply Suggestions
              </button>
              <button
                type="button"
                onClick={() => setPendingConflict(null)}
                className="border border-outline px-sm py-1 rounded-sm font-label text-[10px] uppercase tracking-wider text-on-surface-variant"
              >
                Keep Mine
              </button>
            </div>
          </div>
        )}

        {/* Street / House No / Landmark */}
        <div>
          <label
            htmlFor="shrivi-address-street"
            className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs"
          >
            {streetLabel}
          </label>
          <input
            id="shrivi-address-street"
            type="text"
            required
            value={value.street}
            onChange={(e) => handleFieldInput("street", e.target.value)}
            placeholder={streetPlaceholder}
            className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
          />
        </div>

        {/* PIN Code + Locality Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <div>
            <div className="flex items-center justify-between mb-xs">
              <label
                htmlFor="shrivi-address-pincode"
                className="block font-label text-label-sm uppercase text-on-surface-variant"
              >
                6-Digit PIN Code
              </label>
              {pinLoading && (
                <span className="inline-flex items-center gap-1 text-[11px] text-[#430F22]">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Fetching area...
                </span>
              )}
              {!pinLoading && postalInfo && !pinError && (
                <span className="text-[11px] text-emerald-700 font-medium">
                  PIN Verified · {postalInfo.district || postalInfo.city}
                </span>
              )}
            </div>
            <input
              id="shrivi-address-pincode"
              type="text"
              required
              inputMode="numeric"
              pattern="[1-9][0-9]{5}"
              maxLength={6}
              value={value.pincode}
              onChange={(e) => handleFieldInput("pincode", e.target.value)}
              placeholder="e.g. 400001"
              className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none tabular-nums"
            />
            {pinError && (
              <p role="alert" className="text-[11px] text-error mt-xs">
                {pinError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="shrivi-address-postoffice"
              className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs"
            >
              Locality / Post Office
            </label>
            {postalInfo && postalInfo.postOffices.length > 0 ? (
              <div className="flex flex-col gap-xs">
                <select
                  id="shrivi-address-postoffice"
                  aria-label="Select Locality / Post Office"
                  value={selectedPostOffice}
                  onChange={(e) => handleSelectPostOffice(e.target.value)}
                  className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md text-on-surface focus:border-primary focus:outline-none"
                >
                  {postalInfo.postOffices.map((po) => (
                    <option key={`${po.name}-${po.branchType}`} value={po.name}>
                      {po.localityLabel}
                    </option>
                  ))}
                </select>
                {selectedPostOffice &&
                  !value.street.toLowerCase().includes(selectedPostOffice.toLowerCase()) && (
                    <button
                      type="button"
                      onClick={handleAppendPostOfficeToStreet}
                      className="self-start text-[11px] text-[#430F22] hover:underline font-medium"
                    >
                      + Add &ldquo;{selectedPostOffice}&rdquo; to street address
                    </button>
                  )}
              </div>
            ) : (
              <input
                id="shrivi-address-postoffice"
                type="text"
                readOnly
                value={
                  pinLoading
                    ? "Looking up postal localities..."
                    : "Enter 6-digit PIN to list localities"
                }
                className="w-full bg-surface-container-low text-on-surface-variant border border-outline rounded-sm px-md py-sm text-body-sm"
              />
            )}
          </div>
        </div>

        {/* City / State / Country */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
          <div>
            <label
              htmlFor="shrivi-address-city"
              className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs"
            >
              City / District
            </label>
            <input
              id="shrivi-address-city"
              type="text"
              required
              value={value.city}
              onChange={(e) => handleFieldInput("city", e.target.value)}
              placeholder="City"
              className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="shrivi-address-state"
              className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs"
            >
              State
            </label>
            <input
              id="shrivi-address-state"
              type="text"
              required
              value={value.state}
              onChange={(e) => handleFieldInput("state", e.target.value)}
              placeholder="State"
              className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="shrivi-address-country"
              className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs"
            >
              Country
            </label>
            <input
              id="shrivi-address-country"
              type="text"
              required
              value={value.country}
              onChange={(e) => handleFieldInput("country", e.target.value)}
              placeholder="India"
              className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
            />
          </div>
        </div>
      </div>
    </>
  );
}
