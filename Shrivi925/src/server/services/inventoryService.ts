/**
 * SHRIVI Business Services - Inventory & Stock Management
 */

import { serverDb } from "../db/database";

export class InventoryService {
  public static async getInventorySummary() {
    const items = await serverDb.getInventory();

    const inStock = items.filter((i) => i.status === "in_stock").length;
    const lowStock = items.filter((i) => i.status === "low_stock").length;
    const outOfStock = items.filter((i) => i.status === "out_of_stock").length;
    const totalUnits = items.reduce((sum, i) => sum + i.currentStock, 0);

    return {
      items,
      stats: {
        totalProducts: items.length,
        totalUnits,
        inStockCount: inStock,
        lowStockCount: lowStock,
        outOfStockCount: outOfStock,
      },
    };
  }

  public static async adjustStock(
    productId: string,
    newQuantity: number,
    options?: { reason?: string; adjustedBy?: string }
  ) {
    if (!Number.isInteger(newQuantity) || newQuantity < 0) {
      throw new Error("Stock quantity must be a non-negative integer.");
    }

    const updated = await serverDb.updateProductStock(
      productId,
      newQuantity,
      true,
      options?.reason,
      options?.adjustedBy
    );
    if (!updated) return null;

    let status: "in_stock" | "low_stock" | "out_of_stock" = "in_stock";
    if (updated.stock <= 0) status = "out_of_stock";
    else if (updated.stock <= 10) status = "low_stock";

    return {
      productId: updated.id,
      productName: updated.name,
      sku: updated.sku,
      currentStock: updated.stock,
      status,
      updatedAt: updated.updatedAt,
    };
  }
}
