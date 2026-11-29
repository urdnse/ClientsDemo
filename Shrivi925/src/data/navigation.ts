import { STITCH_IMAGES } from "./images";

export interface NavLink {
  label: string;
  href: string;
  highlight?: boolean;
  megaMenu?: {
    byStyle: { label: string; href: string }[];
    collections: { label: string; href: string }[];
    featureImage: string;
    featureAlt: string;
    featureCaption: string;
  };
}

export const PRIMARY_NAV: NavLink[] = [
  { label: "New Arrivals", href: "/collections?sort=newest" },
  { label: "Bestsellers", href: "/collections?sort=bestsellers" },
  {
    label: "Earrings",
    href: "/collections?category=earrings",
    megaMenu: {
      byStyle: [
        { label: "Floral Studs", href: "/collections?category=earrings" },
        { label: "Contemporary Hoops", href: "/collections?category=earrings" },
        { label: "Drop Earrings", href: "/collections?category=earrings" },
      ],
      collections: [
        { label: "Everyday Elegance", href: "/collections?collection=everyday-elegance" },
        { label: "Statement Silver", href: "/collections?collection=statement-silver" },
      ],
      featureImage: STITCH_IMAGES.floralStudEarrings,
      featureAlt: "925 Silver Earrings",
      featureCaption: "925 Sterling Silver",
    },
  },
  { label: "Rings", href: "/collections?category=rings" },
  { label: "Necklaces", href: "/collections?category=necklaces" },
  { label: "Bracelets", href: "/collections?category=bracelets" },
  { label: "Men", href: "/collections?category=men" },
  { label: "Kids", href: "/collections?category=kids" },
  { label: "Gifts", href: "/gifting", highlight: true },
];

export const FOOTER_COLUMNS = {
  shop: [
    { label: "Earrings", href: "/collections?category=earrings" },
    { label: "Rings", href: "/collections?category=rings" },
    { label: "Necklaces", href: "/collections?category=necklaces" },
    { label: "Bracelets", href: "/collections?category=bracelets" },
    { label: "Men's Jewellery", href: "/collections?category=men" },
    { label: "Kids Jewellery", href: "/collections?category=kids" },
  ],
  customerCare: [
    { label: "Contact Us", href: "/contact" },
    { label: "FAQs", href: "/faq" },
    { label: "Shipping Information", href: "/shipping" },
    { label: "Returns & Exchanges", href: "/returns" },
    { label: "Order Tracking", href: "/account/orders" },
  ],
  about: [
    { label: "Our Story", href: "/about" },
    { label: "Our Craftsmanship", href: "/about#craftsmanship" },
    { label: "Jewellery Gifting", href: "/gifting" },
  ],
  policies: [
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms & Conditions", href: "/terms" },
    { label: "Shipping Policy", href: "/shipping" },
    { label: "Refund Policy", href: "/returns" },
  ],
};
