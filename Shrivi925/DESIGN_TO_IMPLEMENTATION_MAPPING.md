# SHRIVI — Design-to-Implementation Mapping Document

**Workspace:** `/home/deepanshu/Downloads/Client Project/stitch_shrivi_luxury_jewellery_e_commerce`  
**Audit Date:** 2026-11-29  
**Source of Truth:** Imported Google Stitch HTML exports (48 files: 24 desktop + 24 mobile) and `shrivi_design_system.md`

---

## 1. Workspace Audit Summary

- **Existing Next.js / Node Project:** None. No `package.json`, `src/`, or `public/` directory existed prior to setup.
- **Original Stitch Exports:** 48 HTML files across 24 desktop (`*_desktop/code.html`) and 24 mobile (`*_mobile/code.html`) folders, plus `shrivi_design_system.md`. All original Stitch folders and files are preserved untouched.
- **Design System & Tokens:**
  - **Colors:** Deep Burgundy `#430F22` (`primary`, `deep-burgundy`, `primary-burgundy`), Hover `#2E0916`, Warm Ivory `#F8F5EF` (`surface`, `warm-ivory`), Soft Beige/Cream `#EAE2D5` (`surface-container-low`, `soft-cream`, `outline`, `border-sand`), Champagne Gold `#C6A66B` (`secondary`, `champagne-gold`), Pure White `#FFFFFF` (`surface-container`), Charcoal `#292522` (`on-surface`, `charcoal`), On-Surface Variant `#5C554F`, Muted Grey `#7A736D` (`outline-strong`), Error `#BA1A1A`, Success `#244F2F`.
  - **Typography:** `Cormorant Garamond` (400, 500, 600, italic 400) for display/headline; `DM Sans` (400, 500, 600, italic 400) for title/body/label with `tabular-nums` for prices and counts.
  - **Spacing & Radii:** `xs: 4px`, `sm: 8px`, `md: 16px`, `lg: 24px`, `xl: 32px`, `2xl: 48px`, `3xl: 64px`, `section: 80px`; container `max-w-[1360px]`; border-radius `sm: 2px`, `DEFAULT: 4px`, `md: 8px`, `lg: 12px`, `full: 9999px`.
  - **Motion:** `state-change: 200ms cubic-bezier(0.25, 0.1, 0.25, 1)`, `image-zoom: 500ms cubic-bezier(0.22, 1, 0.36, 1)`, `drawer-slide: 300ms cubic-bezier(0.2, 0, 0, 1)`.
- **Assets & Missing References:**
  - **Images:** 17 unique curated jewellery & editorial images hosted on `https://lh3.googleusercontent.com/aida/...`. No local image files exist in the workspace.
  - **Icons:** Stitch HTMLs use `Material Symbols Outlined`; Next.js implementation will use `lucide-react` (per stack specification) with matching stroke weights and clean editorial sizing.
  - **Component Sticker Sheets (`components/*.html`):** Referenced in `shrivi_design_system.md` lines 200–209, but no `components/` directory was included in the workspace export. Canonical component markup is instead embedded directly inside the 48 screen exports with `data-component-id` attributes.

---

## 2. Screen-to-Route Mapping (24 Imported Screens)

| # | Stitch Desktop & Mobile Folders | Next.js App Router Route | Status |
|---|---|---|---|
| 1 | `homepage_desktop` / `homepage_mobile` | `/` | Present — Implement |
| 2 | `collection_desktop` / `collection_mobile` | `/collections` (and `/collections/[category]`) | Present — Implement |
| 3 | `product_detail_desktop` / `product_detail_mobile` | `/products/[slug]` | Present — Implement |
| 4 | `shopping_cart_checkout_desktop` / `shopping_cart_checkout_mobile` | `/cart` & `/checkout` | Present (combined in Stitch) — Implement both routes + Cart Drawer |
| 5 | `gifting_desktop` / `gifting_mobile` | `/gifting` | Present — Implement |
| 6 | `search_results_desktop` / `search_results_mobile` | `/search` (+ Header Search Overlay) | Present — Implement |
| 7 | `login_desktop` / `login_mobile` | `/login` | Present — Implement |
| 8 | `create_account_desktop` / `create_account_mobile` | `/register` | Present — Implement |
| 9 | `forgot_password_desktop` / `forgot_password_mobile` | `/forgot-password` | Present — Implement |
| 10 | `otp_verification_desktop` / `otp_verification_mobile` | `/otp-verification` | Present — Implement |
| 11 | `reset_password_desktop` / `reset_password_mobile` | `/reset-password` | Present — Implement |
| 12 | `my_account_dashboard_desktop` / `my_account_dashboard_mobile` | `/account` | Present — Implement |
| 13 | `my_profile_desktop` / `my_profile_mobile` | `/account/profile` | Present — Implement |
| 14 | `my_orders_desktop` / `my_orders_mobile` | `/account/orders` | Present — Implement |
| 15 | `order_details_desktop` / `order_details_mobile` | `/account/orders/[id]` | Present — Implement |
| 16 | `saved_addresses_desktop` / `saved_addresses_mobile` | `/account/addresses` | Present — Implement |
| 17 | `wishlist_desktop` / `wishlist_mobile` | `/wishlist` (and `/account/wishlist`) | Present — Implement |
| 18 | `order_confirmation_desktop` / `order_confirmation_mobile` | `/order-confirmation` | Present — Implement |
| 19 | `about_shrivi_desktop` / `about_shrivi_mobile` | `/about` | Present — Implement |
| 20 | `contact_us_desktop` / `contact_us_mobile` | `/contact` | Present — Implement |
| 21 | `faq_desktop` / `faq_mobile` | `/faq` | Present — Implement |
| 22 | `shipping_delivery_desktop` / `shipping_delivery_mobile` | `/shipping` | Present — Implement |
| 23 | `returns_refunds_desktop` / `returns_refunds_mobile` | `/returns` | Present — Implement |
| 24 | `privacy_terms_desktop` / `privacy_terms_mobile` | `/privacy-terms` (with `/privacy` & `/terms` routes) | Present (combined in Stitch) — Implement |

### Missing Designs (Not Present in Imported Stitch Exports)
Per project rules, missing screens are **documented rather than invented**:
1. **Admin Dashboard Preview (`/admin-preview`)** — No `admin_*` folders exist in the workspace (Overview, Product Management, Inventory, Orders, Customers, Payment Overview, Shipping Settings, Store Settings).
2. **Standalone Mega-Menu & Search Overlay Exports** — Mega-menu for Earrings is embedded in `homepage_desktop/code.html`; full interactive Mega-Menu and Search Overlay will follow the exact header/surface tokens from `homepage_desktop/code.html`.
3. **Separate Privacy Policy vs. Terms & Conditions Screens** — Combined in `privacy_terms_desktop` and `privacy_terms_mobile`.

---

## 3. Architecture Plan

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript (strict) + Tailwind CSS + Framer Motion + Lucide React.
- **Structure:**
  - `src/app/` — App Router pages for all 24 imported screens + `/privacy`, `/terms`, `/cart`, `/checkout`.
  - `src/components/layout/` — `AnnouncementBar`, `Header` (desktop + mega-menu + mobile header + mobile drawer + search overlay + cart drawer), `Footer` (desktop + mobile), `MobileBottomNav`, `PreviewBanner` ("SHRIVI WEBSITE DESIGN PREVIEW").
  - `src/components/homepage/` — Hero, CategoryGrid, FeaturedCollections, Bestsellers, EditorialBanner, TrustBar, GiftingSection, InstagramShowcase, NewsletterSection.
  - `src/components/products/` — ProductCard, CollectionFilters, ProductGallery, ProductDetailClient.
  - `src/components/cart/` — CartDrawer, CartCheckoutClient.
  - `src/components/account/` — AccountShell, AccountDashboardClient, OrdersClient, OrderDetailsClient, ProfileClient, AddressesClient, WishlistClient.
  - `src/components/auth/` — AuthSplitShell, LoginClient, RegisterClient, ForgotPasswordClient, OtpClient, ResetPasswordClient.
  - `src/data/` — `products.ts` (all illustrative 925 silver items with exact Stitch image URLs), `categories.ts`, `navigation.ts`, `account.ts`, `faq.ts`.
  - `src/context/StoreContext.tsx` — Client-side state for Cart, Wishlist, Demo Auth, and Toast feedback persisted in `localStorage`.
