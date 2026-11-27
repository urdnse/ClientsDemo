# Perfume Palette

- **Developed by:** BringX
- **Project Type:** E-commerce design and frontend demonstration

> **Important Disclaimer:** Design Demonstration by BringX. Product information, prices, cart, and checkout are sample content for presentation purposes only. This is **not** a live e-commerce store. No real orders, payments, or customer accounts are processed.

## Technology Stack

- **Framework:** Next.js 15 (App Router)
- **UI Library:** React 19 & TypeScript
- **Styling:** Tailwind CSS v4 (Luxury Black `#131314`, Champagne Gold `#e6c184` / `#C9A66B`, `Playfair Display` & `Inter`)
- **Icons & Motion:** Lucide React & Framer Motion

## Features Implemented

- **Homepage (`/`)**: Responsive desktop and mobile layouts featuring hero showcase, olfactory categories, curated product grid with category tabs, editorial banner, and concierge enquiry form.
- **Shop All (`/shop`)**: Multi-facet filtering (Collection Edit, Fragrance Family, Price Range, Category), sorting, `50ml` / `100ml` size selectors, and pagination.
- **Product Details (`/product/[slug]`)**: Featured *Santal Noir Absolu* page with image gallery & zoom modal, volume selector, quantity controls, Olfactory Pyramid, and related compositions.
- **Shopping Bag (`/bag`)**: Quantity updates, item removal, complimentary discovery sample picker, demo promo codes (`ATELIER10`, `PALETTE15`), and live subtotal calculations.
- **Simulated Checkout (`/checkout`)**: Sample customer/shipping form validation, visual-only payment method selection, and simulated order confirmation screen.
- **Search & Filters (`/search`)**: Live keyword search, trending scent tags, and sidebar filters.
- **Interactive Drawers & Modals**: Mobile navigation drawer, wishlist drawer (`localStorage` persisted), Scent Finder Quiz modal, and WhatsApp Concierge enquiry preview.

## Setup Instructions

```bash
pnpm install
```

## Development Command

```bash
pnpm dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Build Command

```bash
pnpm build
pnpm start
```
