/**
 * Display helpers for admin silver market rate configuration.
 * Authoritative dynamic price calculation runs strictly on the backend SilverPricingService.
 */

export function formatSilverRateUnit(unit?: string | null): string {
  if (!unit) return "INR / 10g";
  if (unit === "INR_PER_10G") return "INR / 10g";
  if (unit === "INR_PER_GRAM") return "INR / g";
  if (unit === "INR_PER_KG") return "INR / kg";
  return unit;
}
