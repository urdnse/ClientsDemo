---
name: "SHRIVI — Accessible Luxury Jewellery"
description: "Editorial 925 sterling silver jewellery e-commerce design system built on warm ivory, deep burgundy, and restrained champagne gold."
---

## Overview

**SHRIVI** (by Riddhi Jewellers) is a premium 925 sterling silver jewellery brand with the tagline *"Shine Your Way."* The design system embodies **Accessible Luxury & Editorial Minimalism**: spacious warm-ivory canvases, deep burgundy authority for primary actions, restrained champagne gold accents, and high-fashion serif typography paired with clean sans-serif legibility.

The interface is crafted for women, men, kids, and jewellery gift buyers seeking hallmarked 925 sterling silver. Every screen balances generous editorial breathing room with conversion-focused e-commerce clarity—never cluttered, never reliant on heavy drop shadows, glitter, or metallic gradients.

## Colors

The palette anchors on **Deep Burgundy** (`#430F22`) for brand authority and primary CTAs, set against **Warm Ivory** (`#F8F5EF`) and **Soft Beige** (`#EAE2D5`) surfaces. **Champagne Gold** (`#C6A66B`) is reserved sparingly for subtle accents, badges, and active indicators—never for large fills or gradients. **Charcoal** (`#292522`) and **Muted Grey** (`#7A736D`) establish typographic hierarchy, while `#EAE2D5` provides delicate structural separation.

```yaml
colors:
  primary-burgundy: "#430F22"
  deep-burgundy: "#430F22"
  champagne-gold: "#C6A66B"
  warm-ivory: "#F8F5EF"
  soft-cream: "#EAE2D5"
  pure-white: "#FFFFFF"
  charcoal: "#292522"
  muted-grey: "#7A736D"
  border-sand: "#EAE2D5"
  primary: "#430F22"
  on-primary: "#FFFFFF"
  primary-hover: "#2E0916"
  primary-container: "#EAE2D5"
  on-primary-container: "#292522"
  secondary: "#C6A66B"
  on-secondary: "#292522"
  surface: "#F8F5EF"
  on-surface: "#292522"
  surface-container-low: "#EAE2D5"
  surface-container: "#FFFFFF"
  on-surface-variant: "#5C554F"
  outline: "#EAE2D5"
  outline-strong: "#7A736D"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  success: "#244F2F"
  on-success: "#FFFFFF"
```

## Typography

**Cormorant Garamond** brings editorial poise and refined letter spacing to hero headlines, section titles, and product names. **DM Sans** provides crisp, modern legibility for body copy, navigation, prices, and interactive controls. Currency figures and counts use `tabular-nums` for clean vertical alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Cormorant Garamond"
    fontSize: 56px
    fontWeight: 500
    lineHeight: 62px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Cormorant Garamond"
    fontSize: 32px
    fontWeight: 500
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Cormorant Garamond"
    fontSize: 40px
    fontWeight: 500
    lineHeight: 48px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Cormorant Garamond"
    fontSize: 28px
    fontWeight: 500
    lineHeight: 34px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Cormorant Garamond"
    fontSize: 28px
    fontWeight: 500
    lineHeight: 36px
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Cormorant Garamond"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "DM Sans"
    fontSize: 18px
    fontWeight: 500
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "DM Sans"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "DM Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "DM Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "DM Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "DM Sans"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 1.2px
  label-md:
    fontFamily: "DM Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.8px
  label-sm:
    fontFamily: "DM Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.4px
```

## Layout & Spacing

Desktop screens use a **12-column max-width container** (`max-w-[1360px]`) with `48px` horizontal padding and generous vertical section rhythm (`64px`–`96px`). Mobile screens (`390px`) use a **fluid grid** with `16px` horizontal margins and `40px`–`56px` section spacing, ensuring two-column product grids remain airy with zero horizontal overflow. All spacing derives from a `4px` / `8px` base unit.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
  section: 80px
```

## Elevation & Depth

SHRIVI uses **Tonal Layering & Hairline Borders** rather than drop shadows. Warm Ivory (`#FAF8F4`) serves as the canvas ground, Soft Cream (`#F3EFE8`) distinguishes editorial bands and product image frames, and Pure White (`#FFFFFF`) elevates interactive drawers, modals, and checkout summaries, separated by `1px` `#E9E2D9` borders.

## Shapes

The shape language is **Crisp Editorial with Subtle Softness**. Product photography frames, editorial banners, and primary buttons use clean `2px`–`4px` corners (`sm` / `DEFAULT`), while interactive drawers, pills, and badges use `md` (`8px`) or `full` (`9999px`) sparingly.

```yaml
rounded:
  none: 0px
  sm: 2px
  DEFAULT: 4px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel composed, unhurried, and tactile—like opening a velvet-lined jewellery box. Image hover zooms scale gently (`scale-105`) over `500ms`, while button states and dropdowns respond cleanly within `200ms`. Bouncy easing, parallax, and flashing elements are strictly avoided.

```yaml
motion:
  state-change:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.25, 0.1, 0.25, 1)
  image-zoom:
    duration: 500ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
  drawer-slide:
    duration: 300ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Poised, warm, and assured—accessible luxury without pretension. Never pushy, loud, or slang-heavy.
- **Capitalisation:** Editorial headlines use Title Case (`"Elegance That Speaks Without Words."`). Primary CTAs and micro-eyebrows use uppercase with refined tracking (`EXPLORE COLLECTION`). Navigation and product titles use Title Case.
- **Authenticity:** Never invent customer reviews, star ratings, discount percentages, metal weights, or unverified claims. Use clear illustrative price placeholders (e.g., `₹X,XXX (Illustrative)`) where actual pricing is pending.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Accordion** → `@components/accordion.html` — `accordion-single`, `accordion-group`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
