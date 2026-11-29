import { DemoAddress, DemoOrder } from "@/types";
import { STITCH_IMAGES } from "./images";

export const DEMO_CUSTOMER = {
  firstName: "Ananya",
  lastName: "Sharma",
  email: "ananya.sharma@example.com",
  phone: "+91 98XXX XXXXX",
  memberSince: "2026",
};

export const DEMO_ADDRESSES: DemoAddress[] = [
  {
    id: "addr-1",
    label: "Home",
    recipient: "Ananya Sharma",
    line1: "42 Heritage Residency, M.G. Road",
    line2: "Near Central Park",
    city: "Jaipur",
    state: "Rajasthan",
    postalCode: "302001",
    country: "India",
    phone: "+91 98XXX XXXXX",
    isDefault: true,
  },
  {
    id: "addr-2",
    label: "Work",
    recipient: "Ananya Sharma",
    line1: "Suite 308, Riddhi Corporate Plaza",
    line2: "Civil Lines",
    city: "Jaipur",
    state: "Rajasthan",
    postalCode: "302006",
    country: "India",
    phone: "+91 98XXX XXXXX",
    isDefault: false,
  },
];

export const DEMO_ORDERS: DemoOrder[] = [
  {
    id: "SHR-2026-1042",
    date: "18 November 2026",
    status: "Confirmed",
    paymentMethod: "Cash on Delivery",
    totalDisplay: "₹2,798",
    items: [
      {
        productSlug: "silver-floral-stud-earrings",
        name: "Silver Floral Stud Earrings",
        image: STITCH_IMAGES.floralStudEarrings,
        variant: "925 Sterling Silver",
        quantity: 1,
        priceDisplay: "₹1,299",
      },
      {
        productSlug: "elegant-heart-pendant",
        name: "Elegant Heart Pendant",
        image: STITCH_IMAGES.heartPendant,
        variant: "925 Sterling Silver · 18 in",
        quantity: 1,
        priceDisplay: "₹1,499",
      },
    ],
    shippingAddress: DEMO_ADDRESSES[0],
    timeline: [
      { label: "Order Placed", date: "18 Nov 2026", completed: true },
      { label: "Hallmark Quality Check", date: "19 Nov 2026", completed: true },
      { label: "Signature Packaging", date: "Pending Dispatch", completed: false },
      { label: "Delivered", date: "Estimated 3–5 Days", completed: false },
    ],
  },
  {
    id: "SHR-2026-0987",
    date: "04 October 2026",
    status: "Delivered",
    paymentMethod: "UPI / Razorpay",
    totalDisplay: "₹1,499",
    items: [
      {
        productSlug: "classic-solitaire-silver-ring",
        name: "Classic Solitaire Silver Ring",
        image: STITCH_IMAGES.solitaireRing,
        variant: "925 Sterling Silver · Size 7",
        quantity: 1,
        priceDisplay: "₹1,499",
      },
    ],
    shippingAddress: DEMO_ADDRESSES[0],
    timeline: [
      { label: "Order Placed", date: "04 Oct 2026", completed: true },
      { label: "Hallmark Quality Check", date: "05 Oct 2026", completed: true },
      { label: "Dispatched", date: "06 Oct 2026", completed: true },
      { label: "Delivered", date: "09 Oct 2026", completed: true },
    ],
  },
];
