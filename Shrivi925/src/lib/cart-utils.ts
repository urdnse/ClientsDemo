import { CartItem, Product } from "@/types";
import { isPubliclyAvailableProduct } from "./catalog-mapper";

export type AddToCartEvaluation =
  | {
      ok: true;
      nextCart: CartItem[];
      message: string;
    }
  | {
      ok: false;
      reason: "unavailable" | "invalid_quantity" | "out_of_stock" | "exceeds_stock";
      message: string;
    };

/**
 * Pure, synchronous cart addition & stock validation helper.
 * Computes the next cart state and success/failure outcome before calling React setState
 * so callers (such as Buy Now) never rely on side effects inside state updater callbacks.
 */
export function evaluateAddToCart(
  currentCart: CartItem[],
  product: Product,
  quantity = 1,
  finish?: string,
  size?: string
): AddToCartEvaluation {
  if (!isPubliclyAvailableProduct(product)) {
    return {
      ok: false,
      reason: "unavailable",
      message: "This piece is currently unavailable",
    };
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    return {
      ok: false,
      reason: "invalid_quantity",
      message: "Please select a valid quantity",
    };
  }

  const availableStock = typeof product.stock === "number" ? product.stock : 0;
  if (availableStock <= 0) {
    return {
      ok: false,
      reason: "out_of_stock",
      message: `${product.name} is currently out of stock`,
    };
  }

  const selectedFinish = finish ?? product.finishOptions[0] ?? "925 Sterling Silver";
  const selectedSize = size ?? product.sizeOptions?.[0];

  const currentQtyInCart = currentCart
    .filter((item) => item.product.id === product.id)
    .reduce((sum, item) => sum + item.quantity, 0);

  if (currentQtyInCart + quantity > availableStock) {
    return {
      ok: false,
      reason: "exceeds_stock",
      message: `Only ${availableStock} available in stock`,
    };
  }

  const existingIndex = currentCart.findIndex(
    (item) =>
      item.product.id === product.id &&
      item.selectedFinish === selectedFinish &&
      item.selectedSize === selectedSize
  );

  let nextCart: CartItem[];
  if (existingIndex > -1) {
    nextCart = currentCart.map((item, idx) =>
      idx === existingIndex
        ? {
            ...item,
            product,
            quantity: item.quantity + quantity,
          }
        : item
    );
  } else {
    nextCart = [
      ...currentCart,
      { product, quantity, selectedFinish, selectedSize },
    ];
  }

  return {
    ok: true,
    nextCart,
    message: `${product.name} added to bag`,
  };
}
