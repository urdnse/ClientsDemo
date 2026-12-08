/**
 * SHRIVI Business Services - Coupons & Discount Verification
 */

import { serverDb } from "../db/database";

export class CouponService {
  public static async listCoupons(includeInactive = false) {
    return serverDb.getAllCoupons(includeInactive);
  }

  public static async listCouponsPaginated(filter?: {
    search?: string;
    status?: "active" | "inactive" | "all";
    page?: number;
    limit?: number;
  }) {
    return serverDb.listCouponsPaginated(filter);
  }

  public static async getCoupon(idOrCode: string) {
    return serverDb.getCouponByIdOrCode(idOrCode);
  }

  public static async createCoupon(input: {
    code: string;
    discountType: "flat" | "percentage";
    discountValue: number;
    minOrderValue: number;
    maxDiscount?: number;
    isActive: boolean;
    validUntil: string;
  }) {
    return serverDb.createCoupon(input);
  }

  public static async updateCoupon(
    idOrCode: string,
    updates: {
      code?: string;
      discountType?: "flat" | "percentage";
      discountValue?: number;
      minOrderValue?: number;
      maxDiscount?: number | null;
      isActive?: boolean;
      validUntil?: string;
    }
  ) {
    return serverDb.updateCoupon(idOrCode, updates);
  }

  public static async deleteOrDeactivateCoupon(idOrCode: string) {
    return serverDb.deleteOrDeactivateCoupon(idOrCode);
  }

  public static async validateCoupon(code: string, subtotal: number) {
    if (!code) {
      return { valid: false, message: "Coupon code is required" };
    }

    const coupon = await serverDb.getCouponByCode(code);
    if (!coupon || !coupon.isActive) {
      return { valid: false, message: "Invalid or expired coupon code" };
    }

    const now = new Date();
    if (new Date(coupon.validUntil) < now) {
      return { valid: false, message: "This coupon code has expired" };
    }

    if (subtotal < coupon.minOrderValue) {
      return {
        valid: false,
        message: `Minimum order value of ₹${coupon.minOrderValue.toLocaleString()} required for code ${coupon.code}`,
        minOrderValue: coupon.minOrderValue,
      };
    }

    let discountAmount = 0;
    if (coupon.discountType === "flat") {
      discountAmount = coupon.discountValue;
    } else if (coupon.discountType === "percentage") {
      discountAmount = Math.round((subtotal * coupon.discountValue) / 100);
      if (coupon.maxDiscount && discountAmount > coupon.maxDiscount) {
        discountAmount = coupon.maxDiscount;
      }
    }

    discountAmount = Math.min(discountAmount, subtotal);

    return {
      valid: true,
      code: coupon.code,
      discountType: coupon.discountType,
      discountAmount,
      finalSubtotal: subtotal - discountAmount,
      message: `Coupon ${coupon.code} applied successfully! You save ₹${discountAmount.toLocaleString()}`,
    };
  }
}
