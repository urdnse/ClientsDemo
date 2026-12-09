/**
 * SHRIVI Central Silver Market Rate & Dynamic Pricing Service
 *
 * Uses exact BigInt fixed-point decimal arithmetic (never JavaScript floating-point math)
 * so selling prices remain deterministic across catalog, detail, cart preview, and checkout.
 * Pricing formula is isolated here for straightforward updates pending client confirmation.
 */

import { Prisma } from "@prisma/client";
import { DomainError } from "../errors/domainError";
import { prisma } from "../db/prisma";
import {
  DynamicSilverPricePreview,
  Product,
  ProductSpecifications,
  SilverRateConfigInfo,
} from "../types/api";

const DECIMAL_SCALE = 2;
const POSITIVE_DECIMAL_STRING_REGEX = /^\d+(?:\.\d{1,2})?$/;
const BIGINT_ZERO = BigInt(0);
const BIGINT_ONE = BigInt(1);
const BIGINT_TWO = BigInt(2);
const BIGINT_100 = BigInt(100);
const BIGINT_1000 = BigInt(1000);

export type NumericDecimalInput = Prisma.Decimal | number | string | null | undefined;

export interface SilverRateSnapshot {
  rate: number;
  purity: string;
  unit: string;
  source: string;
  updatedAt: string;
  updatedBy?: string;
}

/**
 * Parses a positive decimal value with up to 2 fractional digits into an exact
 * integer scaled by 100 (e.g. "92500.50" -> 9250050n), avoiding IEEE-754 float math.
 */
export function parsePositiveDecimalToScaledBigInt(value: NumericDecimalInput): bigint | null {
  if (value === null || value === undefined) return null;

  let raw: string;
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value <= 0) return null;
    raw = value.toFixed(DECIMAL_SCALE);
  } else if (typeof value === "string") {
    raw = value.trim();
  } else if (typeof value === "object" && typeof value.toString === "function") {
    raw = value.toString().trim();
  } else {
    return null;
  }

  if (!POSITIVE_DECIMAL_STRING_REGEX.test(raw)) {
    return null;
  }

  const [intPart, fracPart = ""] = raw.split(".");
  const normalizedFrac = fracPart.padEnd(DECIMAL_SCALE, "0").slice(0, DECIMAL_SCALE);
  const scaled = BigInt(`${intPart}${normalizedFrac}`);

  return scaled > BIGINT_ZERO ? scaled : null;
}

/**
 * Converts a stored Decimal / numeric input into a rounded 2-decimal number for JSON transport.
 */
export function normalizeDecimalRateNumber(value: NumericDecimalInput): number | null {
  const scaled = parsePositiveDecimalToScaledBigInt(value);
  if (scaled === null) return null;
  const intPart = scaled / BIGINT_100;
  const fracPart = scaled % BIGINT_100;
  return Number(`${intPart.toString()}.${fracPart.toString().padStart(2, "0")}`);
}

export interface DynamicPriceResolution {
  sellingPrice: number;
  defaultPrice: number;
  dynamicPriceApplied: boolean;
  adjustmentPercent: number;
  explanation: string;
}

function formatInrPlain(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function computeRoundedPercent(
  currentScaled: bigint,
  referenceScaled: bigint
): { adjustmentPercent: number; formattedLabel: string } {
  if (currentScaled === referenceScaled) {
    return { adjustmentPercent: 0, formattedLabel: "0%" };
  }

  const isIncrease = currentScaled > referenceScaled;
  const absDelta = isIncrease
    ? currentScaled - referenceScaled
    : referenceScaled - currentScaled;

  // Compute tenths of a percent using BigInt arithmetic (`100.0% -> 1000`)
  const numerator = absDelta * BIGINT_1000;
  const quotient = numerator / referenceScaled;
  const remainder = numerator % referenceScaled;
  const tenths = remainder * BIGINT_TWO >= referenceScaled ? quotient + BIGINT_ONE : quotient;

  if (tenths === BIGINT_ZERO) {
    return { adjustmentPercent: 0, formattedLabel: "0%" };
  }

  const whole = tenths / BigInt(10);
  const decimal = tenths % BigInt(10);
  const absValue = Number(`${whole.toString()}.${decimal.toString()}`);
  const signedValue = isIncrease ? absValue : -absValue;
  const sign = isIncrease ? "+" : "-";
  const pctText =
    decimal === BIGINT_ZERO ? `${sign}${whole.toString()}%` : `${sign}${whole.toString()}.${decimal.toString()}%`;

  return {
    adjustmentPercent: signedValue,
    formattedLabel: pctText,
  };
}

/**
 * Central dynamic silver pricing calculation:
 *   dynamicPrice = defaultProductPrice * (currentSilverRate / referenceSilverRate)
 *
 * Uses exact BigInt ratio multiplication and integer half-up rounding.
 * Fails safely to `defaultPrice` if dynamic pricing is OFF or any rate is missing/invalid.
 */
export function calculateDynamicSilverPrice(params: {
  defaultPrice: number;
  matchSilverPrice: boolean;
  currentSilverRate: NumericDecimalInput;
  referenceSilverRate: NumericDecimalInput;
}): DynamicPriceResolution {
  const safeDefaultPrice =
    Number.isInteger(params.defaultPrice) && params.defaultPrice > 0
      ? params.defaultPrice
      : Math.max(1, Math.round(Number(params.defaultPrice) || 1));

  if (!params.matchSilverPrice) {
    return {
      sellingPrice: safeDefaultPrice,
      defaultPrice: safeDefaultPrice,
      dynamicPriceApplied: false,
      adjustmentPercent: 0,
      explanation: `Manual pricing active (${formatInrPlain(safeDefaultPrice)} fixed selling price)`,
    };
  }

  const currentScaled = parsePositiveDecimalToScaledBigInt(params.currentSilverRate);
  const referenceScaled = parsePositiveDecimalToScaledBigInt(params.referenceSilverRate);

  if (currentScaled === null || referenceScaled === null) {
    return {
      sellingPrice: safeDefaultPrice,
      defaultPrice: safeDefaultPrice,
      dynamicPriceApplied: false,
      adjustmentPercent: 0,
      explanation: `Market silver rate unavailable — safely using ${formatInrPlain(safeDefaultPrice)} default price`,
    };
  }

  const baseInt = BigInt(safeDefaultPrice);
  const numerator = baseInt * currentScaled;
  const quotient = numerator / referenceScaled;
  const remainder = numerator % referenceScaled;
  const rounded = remainder * BIGINT_TWO >= referenceScaled ? quotient + BIGINT_ONE : quotient;
  const clamped = rounded >= BIGINT_ONE ? rounded : BIGINT_ONE;
  const { adjustmentPercent, formattedLabel } = computeRoundedPercent(currentScaled, referenceScaled);

  return {
    sellingPrice: Number(clamped),
    defaultPrice: safeDefaultPrice,
    dynamicPriceApplied: true,
    adjustmentPercent,
    explanation: `${formattedLabel} market adjustment from ${formatInrPlain(safeDefaultPrice)} default price`,
  };
}

export type PublicProductDto = Omit<
  Product,
  "matchSilverPrice" | "referenceSilverRate" | "defaultPrice" | "dynamicPriceApplied"
>;

/**
 * Strips all internal dynamic-pricing metadata as well as internal silver weights and
 * hallmark identifiers from public storefront/API product responses.
 */
export function toPublicProductDto(product: Product): PublicProductDto {
  const {
    matchSilverPrice: _matchSilverPrice,
    referenceSilverRate: _referenceSilverRate,
    defaultPrice: _defaultPrice,
    dynamicPriceApplied: _dynamicPriceApplied,
    specifications,
    ...publicFields
  } = product;

  const publicSpecs: ProductSpecifications = {};
  if (specifications?.metal) publicSpecs.metal = specifications.metal;
  if (specifications?.purity) publicSpecs.purity = specifications.purity;
  if (specifications?.plating) publicSpecs.plating = specifications.plating;
  if (specifications?.stone) publicSpecs.stone = specifications.stone;

  return {
    ...publicFields,
    specifications: publicSpecs,
  };
}

/**
 * Resolves the authoritative selling price onto a Product DTO without overwriting defaultPrice.
 */
export function applySilverPricingToProduct(
  product: Product,
  silverRate: SilverRateConfigInfo | null
): Product {
  const defaultPrice = product.defaultPrice ?? product.price;
  const resolution = calculateDynamicSilverPrice({
    defaultPrice,
    matchSilverPrice: Boolean(product.matchSilverPrice),
    currentSilverRate: silverRate?.rate ?? null,
    referenceSilverRate: product.referenceSilverRate ?? null,
  });

  return {
    ...product,
    price: resolution.sellingPrice,
    defaultPrice: resolution.defaultPrice,
    matchSilverPrice: Boolean(product.matchSilverPrice),
    referenceSilverRate: product.referenceSilverRate ?? null,
    dynamicPriceApplied: resolution.dynamicPriceApplied,
  };
}

export class SilverPricingService {
  public static mapConfigRow(row: {
    id: string;
    rate: Prisma.Decimal | number | string;
    purity: string;
    unit: string;
    source: string;
    updatedBy: string | null;
    updatedAt: Date;
  }): SilverRateConfigInfo | null {
    const normalizedRate = normalizeDecimalRateNumber(row.rate);
    if (normalizedRate === null) {
      return null;
    }
    return {
      rate: normalizedRate,
      purity: row.purity,
      unit: row.unit,
      source: row.source,
      updatedBy: row.updatedBy || undefined,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  public static async getCurrentSilverRate(
    tx?: Prisma.TransactionClient
  ): Promise<SilverRateConfigInfo | null> {
    try {
      const client = tx ?? prisma;
      const row = await client.silverRateConfig.findUnique({
        where: { id: "default" },
      });
      if (!row) return null;
      return this.mapConfigRow(row);
    } catch (error) {
      if (process.env.NODE_ENV === "production") {
        throw error;
      }
      return null;
    }
  }

  public static async updateSilverRate(input: {
    rate: number;
    purity: string;
    unit: string;
    source: string;
    updatedBy: string;
  }): Promise<SilverRateConfigInfo> {
    const scaled = parsePositiveDecimalToScaledBigInt(input.rate);
    if (scaled === null) {
      throw new DomainError("Silver rate must be a valid positive decimal value.", 400);
    }
    const formattedRate = `${(scaled / BIGINT_100).toString()}.${(scaled % BIGINT_100).toString().padStart(2, "0")}`;

    const saved = await prisma.silverRateConfig.upsert({
      where: { id: "default" },
      update: {
        rate: new Prisma.Decimal(formattedRate),
        purity: input.purity.trim(),
        unit: input.unit.trim(),
        source: input.source.trim(),
        updatedBy: input.updatedBy,
      },
      create: {
        id: "default",
        rate: new Prisma.Decimal(formattedRate),
        purity: input.purity.trim(),
        unit: input.unit.trim(),
        source: input.source.trim(),
        updatedBy: input.updatedBy,
      },
    });

    const mapped = this.mapConfigRow(saved);
    if (!mapped) {
      throw new Error("Persisted silver rate could not be normalized.");
    }
    return mapped;
  }

  public static resolveOrderItemUnitPrice(params: {
    price: number;
    matchSilverPrice: boolean;
    referenceSilverRate: Prisma.Decimal | number | string | null | undefined;
    silverRate: SilverRateConfigInfo | null;
  }): number {
    return calculateDynamicSilverPrice({
      defaultPrice: params.price,
      matchSilverPrice: params.matchSilverPrice,
      currentSilverRate: params.silverRate?.rate ?? null,
      referenceSilverRate: params.referenceSilverRate,
    }).sellingPrice;
  }

  public static async previewProductPrice(params: {
    defaultPrice: number;
    matchSilverPrice: boolean;
    referenceSilverRate: NumericDecimalInput;
  }): Promise<DynamicSilverPricePreview> {
    const currentConfig = await this.getCurrentSilverRate();
    const effectiveReferenceRate =
      normalizeDecimalRateNumber(params.referenceSilverRate) ?? currentConfig?.rate ?? null;

    const resolution = calculateDynamicSilverPrice({
      defaultPrice: params.defaultPrice,
      matchSilverPrice: params.matchSilverPrice,
      currentSilverRate: currentConfig?.rate ?? null,
      referenceSilverRate: effectiveReferenceRate,
    });

    return {
      sellingPrice: resolution.sellingPrice,
      defaultPrice: resolution.defaultPrice,
      dynamicPriceApplied: resolution.dynamicPriceApplied,
      matchSilverPrice: params.matchSilverPrice,
      currentSilverRate: currentConfig?.rate ?? null,
      referenceSilverRate: effectiveReferenceRate,
      adjustmentPercent: resolution.adjustmentPercent,
      explanation: resolution.explanation,
    };
  }
}
