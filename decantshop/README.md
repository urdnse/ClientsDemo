# Decant Shop

A luxury dark-mode e-commerce frontend demonstration for **Decant Shop** (`@decantshop.in`), based in Hyderabad, India, offering individual retail perfume decants in `3ml`, `5ml`, `10ml`, and `20ml` formats with pan-India shipping.

> **Demo Notice:** Product listings, sample prices, stock indicators, and checkout are frontend demonstration content only. No payment gateway, live inventory sync, or real order processing is connected.

## Technology Stack

- **Framework:** Next.js 15 (App Router)
- **UI & Language:** React 19, TypeScript (`strict: true`)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/postcss`)
- **Icons & Motion:** Lucide React, Framer Motion
- **Package Manager:** pnpm (`pnpm-lock.yaml`)

## Installation

```bash
cd decantshop
pnpm install
```

## Development Command

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Production Build Command

```bash
pnpm build
pnpm start
```

## Environment Variables (Placeholders)

No environment variables are required to run the frontend demonstration. When integrating live services in future phases, configure:

- `NEXT_PUBLIC_SITE_URL` — Public site URL
- `NEXT_PUBLIC_WHATSAPP_NUMBER` — Owner-confirmed WhatsApp Business number
- `RAZORPAY_KEY_ID` — Payment gateway public key (future integration)
- `RAZORPAY_KEY_SECRET` — Payment gateway secret key (server-side only, future integration)
- `DATABASE_URL` — Product/order database connection string (future integration)

## Deployment Notes

- **Vercel / Monorepo Root:** Set the **Root Directory** to `decantshop` in your hosting provider's project settings.
- **Build Command:** `pnpm build`
- **Install Command:** `pnpm install`
- **Node.js:** Tested on Node 22/24 with `pnpm`.
