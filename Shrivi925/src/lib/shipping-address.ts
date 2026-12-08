/**
 * Shared client & server shipping address validation.
 * Never silently truncates or replaces submitted address fields.
 */

export interface ShippingAddressInput {
  street?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  country?: string | null;
}

export interface NormalizedShippingAddress {
  street: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

export interface ShippingAddressValidationOptions {
  requireCountry?: boolean;
  partial?: boolean;
}

export type ShippingAddressValidationResult =
  | { valid: true; address: Partial<NormalizedShippingAddress> }
  | { valid: false; error: string };

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/;
const INDIAN_PINCODE_RE = /^[1-9][0-9]{5}$/;

function countLetters(value: string): number {
  return (value.match(/[a-zA-Z]/g) ?? []).length;
}

function hasAlphanumeric(value: string): boolean {
  return /[a-zA-Z0-9]/.test(value);
}

export function validateShippingAddress(
  input: ShippingAddressInput | null | undefined,
  options: ShippingAddressValidationOptions = {}
): ShippingAddressValidationResult {
  const { requireCountry = true, partial = false } = options;

  if (!input || typeof input !== "object") {
    return { valid: false, error: "Complete delivery address is required." };
  }

  const normalized: Partial<NormalizedShippingAddress> = {};

  if (!partial || input.street !== undefined) {
    if (typeof input.street !== "string" || CONTROL_CHARS_RE.test(input.street)) {
      return { valid: false, error: "Street address must be a valid text value." };
    }
    const street = input.street.trim();
    if (!street) {
      return { valid: false, error: "Street address is required." };
    }
    if (street.length < 5 || !hasAlphanumeric(street)) {
      return {
        valid: false,
        error: "Street address must be at least 5 characters (house/flat no., street, area).",
      };
    }
    if (street.length > 300) {
      return { valid: false, error: "Street address cannot exceed 300 characters." };
    }
    normalized.street = street;
  }

  if (!partial || input.city !== undefined) {
    if (typeof input.city !== "string" || CONTROL_CHARS_RE.test(input.city)) {
      return { valid: false, error: "City must be a valid text value." };
    }
    const city = input.city.trim();
    if (!city) {
      return { valid: false, error: "City is required." };
    }
    if (city.length < 2 || countLetters(city) < 2) {
      return {
        valid: false,
        error: "City must be at least 2 letters.",
      };
    }
    if (city.length > 100) {
      return { valid: false, error: "City cannot exceed 100 characters." };
    }
    normalized.city = city;
  }

  if (!partial || input.state !== undefined) {
    if (typeof input.state !== "string" || CONTROL_CHARS_RE.test(input.state)) {
      return { valid: false, error: "State must be a valid text value." };
    }
    const state = input.state.trim();
    if (!state) {
      return { valid: false, error: "State is required." };
    }
    if (state.length < 2 || countLetters(state) < 2) {
      return {
        valid: false,
        error: "State must be at least 2 letters.",
      };
    }
    if (state.length > 100) {
      return { valid: false, error: "State cannot exceed 100 characters." };
    }
    normalized.state = state;
  }

  if (!partial || input.pincode !== undefined) {
    if (typeof input.pincode !== "string" || CONTROL_CHARS_RE.test(input.pincode)) {
      return { valid: false, error: "PIN code must be a valid 6-digit Indian PIN code." };
    }
    const pincode = input.pincode.trim();
    if (!INDIAN_PINCODE_RE.test(pincode)) {
      return {
        valid: false,
        error: "Please enter a valid 6-digit Indian PIN code (e.g. 400001).",
      };
    }
    normalized.pincode = pincode;
  }

  const shouldCheckCountry =
    (!partial && requireCountry) || input.country !== undefined;
  if (shouldCheckCountry) {
    if (typeof input.country !== "string" || CONTROL_CHARS_RE.test(input.country)) {
      return { valid: false, error: "Country is required." };
    }
    const country = input.country.trim();
    if (!country) {
      return { valid: false, error: "Country is required." };
    }
    if (country.length < 2 || countLetters(country) < 2) {
      return { valid: false, error: "Please enter a valid country name." };
    }
    if (country.length > 80) {
      return { valid: false, error: "Country cannot exceed 80 characters." };
    }
    normalized.country = country;
  }

  return { valid: true, address: normalized };
}
