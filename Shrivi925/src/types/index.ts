export type CategorySlug =
  | "earrings"
  | "rings"
  | "necklaces"
  | "pendants"
  | "bracelets"
  | "sets"
  | "anklets"
  | "men"
  | "kids"
  | (string & {});

export type CollectionSlug =
  | "everyday-elegance"
  | "timeless-classics"
  | "statement-silver"
  | "modern-essentials"
  | (string & {});

export interface ProductSpecifications {
  metal?: string;
  purity?: string;
  plating?: string;
  weight?: string;
  stone?: string;
  hallmark?: string;
  seoTitle?: string;
  seoDescription?: string;
  verificationNotes?: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: CategorySlug;
  collection: CollectionSlug;
  badge?: string;
  priceDisplay: string;
  originalPriceDisplay?: string;
  illustrativeAmount: number;
  originalAmount?: number;
  discountPercent?: number;
  couponPrice?: number;
  rating?: number;
  reviewCount?: number;
  image: string;
  secondaryImage?: string;
  gallery: string[];
  description: string;
  finishOptions: string[];
  sizeOptions?: string[];
  isBestseller?: boolean;
  isNewArrival?: boolean;
  occasions?: string[];
  colourTags?: string[];
  sku?: string;
  stock?: number;
  status?: "active" | "draft" | "archived";
  specifications?: ProductSpecifications;
}

export interface StoreCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  productCount: number;
  isActive: boolean;
}

export interface CategoryItem {
  slug: CategorySlug;
  name: string;
  image: string;
  alt: string;
  row: 1 | 2;
}

export interface FeaturedCollection {
  slug: CollectionSlug;
  title: string;
  description: string;
  image: string;
  alt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedFinish: string;
  selectedSize?: string;
}

export interface AuthCustomer {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  authProvider?: string;
  customerId?: string;
  role: "admin" | "staff" | "customer";
  createdAt?: string;
}

export interface CustomerAddress {
  id: string;
  type: "home" | "work";
  label: string;
  recipient: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  phone: string;
  isDefault: boolean;
  createdAt?: string;
}

export interface AddressInput {
  type?: "home" | "work";
  label?: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  country?: string;
  isDefault?: boolean;
}

export interface DemoAddress {
  id: string;
  label: string;
  recipient: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
  isDefault: boolean;
}

export interface DemoOrderItem {
  productSlug: string;
  name: string;
  image: string;
  variant: string;
  quantity: number;
  priceDisplay: string;
}

export interface DemoOrder {
  id: string;
  date: string;
  status: "Confirmed" | "Processing" | "Delivered" | "Confirmed (Preview)" | "Processing (Preview)" | "Delivered (Preview)";
  paymentMethod: string;
  totalDisplay: string;
  items: DemoOrderItem[];
  shippingAddress: DemoAddress;
  timeline: {
    label: string;
    date: string;
    completed: boolean;
  }[];
}
