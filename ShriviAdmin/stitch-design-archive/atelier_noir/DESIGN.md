---
name: Atelier Noir
colors:
  surface: '#161310'
  surface-dim: '#161310'
  surface-bright: '#3d3835'
  surface-container-lowest: '#110e0b'
  surface-container-low: '#1f1b18'
  surface-container: '#231f1c'
  surface-container-high: '#2d2926'
  surface-container-highest: '#383431'
  on-surface: '#eae1dc'
  on-surface-variant: '#d0c5b5'
  inverse-surface: '#eae1dc'
  inverse-on-surface: '#34302c'
  outline: '#998f81'
  outline-variant: '#4d463a'
  surface-tint: '#e4c284'
  primary: '#e4c284'
  on-primary: '#412d00'
  primary-container: '#c6a66b'
  on-primary-container: '#513b09'
  inverse-primary: '#745a27'
  secondary: '#ffb1c5'
  on-secondary: '#541d30'
  secondary-container: '#703346'
  on-secondary-container: '#ef9eb4'
  tertiary: '#cdc6b9'
  on-tertiary: '#343027'
  tertiary-container: '#b1aa9e'
  on-tertiary-container: '#433f35'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#ffdea5'
  primary-fixed-dim: '#e4c284'
  on-primary-fixed: '#261900'
  on-primary-fixed-variant: '#5a4311'
  secondary-fixed: '#ffd9e1'
  secondary-fixed-dim: '#ffb1c5'
  on-secondary-fixed: '#3a071b'
  on-secondary-fixed-variant: '#703346'
  tertiary-fixed: '#e9e1d5'
  tertiary-fixed-dim: '#cdc6b9'
  on-tertiary-fixed: '#1e1b13'
  on-tertiary-fixed-variant: '#4b463d'
  background: '#161310'
  on-background: '#eae1dc'
  surface-variant: '#383431'
typography:
  display-lg:
    fontFamily: Playfair Display
    fontSize: 48px
    fontWeight: '600'
    lineHeight: 56px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Playfair Display
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-xl:
    fontFamily: Playfair Display
    fontSize: 36px
    fontWeight: '600'
    lineHeight: 44px
    letterSpacing: -0.01em
  headline-xl-mobile:
    fontFamily: Playfair Display
    fontSize: 26px
    fontWeight: '600'
    lineHeight: 34px
    letterSpacing: 0em
  headline-lg:
    fontFamily: Playfair Display
    fontSize: 28px
    fontWeight: '500'
    lineHeight: 36px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Playfair Display
    fontSize: 22px
    fontWeight: '500'
    lineHeight: 30px
    letterSpacing: 0em
  title-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
    letterSpacing: -0.01em
  title-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: 0em
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: 0em
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0.01em
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
    letterSpacing: 0.02em
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 18px
    letterSpacing: 0.04em
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.06em
  tabular-data:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
    letterSpacing: -0.01em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-sm: 1rem
  margin: 2.5rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system navigates the intersection of haute joaillerie curation and mission-critical enterprise commerce. Tailored exclusively for fine 925 sterling silver operations, the aesthetic merges the restrained opulence of luxury European atelier maisons with the high-velocity precision of modern financial and catalog SaaS tools.

The target audience consists of brand directors, master jewelers, e-commerce merchandisers, and inventory managers. The visual narrative rejects generic SaaS utilitarianism in favor of an immersive "Midnight Salon" workspace: rich burgundy-tinted shadows, glowing champagne gold indicators, and crisp, razor-sharp metrics panels. 

Key attributes:
- **Atmospheric Depth:** Deep mineral charcoals and dark burgundy depth layers balanced against crisp, warm ivory interactive fields to eliminate operator fatigue.
- **Cinematic Tactility:** Translucent dark obsidian glass, specular golden edge-lighting, and high-precision typography that honors precious metal craftsmanship.
- **Uncompromised Ergonomics:** Extreme tabular readability, high data density for SKU and gemstone tracking, and unambiguous state feedback.

## Colors

The palette draws directly from the jewelry foundry: pure polished silver specular highlights, oxidized charcoal stone benches, royal deep velvet boxes, and incandescent champagne golds.

### Roles and Application
- **Primary (`#C6A66B` - Champagne Gold):** Reserved for primary interactive levers, key performance indicators, active pagination markers, and focused input rings. Expresses value, validation, and curation.
- **Secondary (`#430F22` - Imperial Burgundy):** Deployed for executive headers, VIP customer badges, high-margin alert banners, and atmospheric radial backdrop glows.
- **Tertiary (`#EAE2D5` - Sterling Cream):** Applied to high-emphasis labels, secondary metric counters, light modal surfaces, and subtle surface highlights.
- **Neutral (`#292522` - Oxidized Charcoal Base):** Forms the foundational deep slate canvas. Provides an uncompromising backdrop that makes silver metalwork pop without the harshness of pure `#000000`.

### Functional Surface Tokens
- **Canvas Base:** `#151312` (Vitreous Charcoal Obsidian).
- **Surface Elevation 1 (Cards, Sidebars):** `#1E1B19` with a subtle 1px border of `rgba(198, 166, 107, 0.12)`.
- **Surface Elevation 2 (Dropdowns, Floating Drawers):** `#292522`.
- **Work Surface (Data Tables & Input Canvas):** Semi-opaque tinted overlays or dedicated crisp warm ivory (`#F8F5EF`) contrast modals for complex batch editing.
- **Success / Positive Trend:** `#4E8765` (Emerald Patina).
- **Destructive / Out-of-Stock:** `#A63A3A` (Ruby Crimson).

## Typography

The typographic hierarchy solves a dual challenge: romanticizing artisanal fine jewelry while guaranteeing absolute precision for operational finance, weight measures, and inventory SKUs.

- **Editorial Serifs (Playfair Display):** Deployed for high-level dashboard welcomes, section headers, VIP collection names, and summary sales aggregates. Evokes classical luxury catalog publication.
- **SaaS Workhorse (Plus Jakarta Sans):** Governs table bodies, form labels, filters, navigation, and system messaging. Its contemporary geometry ensures legibility at 12px-14px across extended operational shifts.
- **Data & Tabular Readouts (JetBrains Mono):** Mandated for SKU strings, karatage/purity grades (`925 STERLING`), bullion spot prices, stock balance counts, and currency amounts. Enforces strict tabular alignment down columns.

## Layout & Spacing

The administration suite relies on a structured, fluid grid engine capable of transitioning seamlessly from wide dual-screen merchandising setups to on-the-floor tablet audits.

- **Desktop (1440px and above):** 12-column grid, fluid within a max-width container of 1800px. Gutters are locked to `1.5rem` (`gutter`), outer canvas margin at `2.5rem` (`margin`). The persistent navigation rail occupies a static 280px left dock with glass backdrops.
- **Tablet (768px - 1439px):** 8-column layout. Left navigation collapses into a persistent icon ribbon (72px). Gutters shift to `1rem` (`gutter-sm`).
- **Mobile (Below 768px):** 4-column layout. Margin collapses to `1rem` (`margin-mobile`). All tabular views convert into stacked micro-cards with pinned transaction CTAs.

Layout densities follow an 8-point rhythm, using `space-xs` and `space-sm` for inline metric tags and metadata pairings, `space-md` for standard cell padding, and `space-xl` for dashboard module separation.

## Elevation & Depth

Visual depth is achieved through an obsidian jewelry display case metaphor: non-invasive translucent plates, delicate hairline boundaries, and golden ambient glows instead of muddy drop shadows.

- **Base Ambient Layer:** Pure deep background overlaid with soft cinematic radial gradients: `radial-gradient(circle at 10% 0%, rgba(67, 15, 34, 0.35) 0%, transparent 50%)` and `radial-gradient(circle at 90% 100%, rgba(198, 166, 107, 0.08) 0%, transparent 40%)`.
- **Level 1 (Cards & Data Panels):** Background set to `rgba(30, 27, 25, 0.72)` paired with `backdrop-filter: blur(16px)` and a 1px border of `rgba(234, 226, 213, 0.08)`.
- **Level 2 (Active Focus & Hovered Cards):** Subtle upward translation (-2px), background tinting to `rgba(41, 37, 34, 0.85)`, border color brightening to `rgba(198, 166, 107, 0.35)`, supported by a tinted specular glow: `box-shadow: 0 12px 32px -4px rgba(0, 0, 0, 0.6), 0 0 16px 0 rgba(198, 166, 107, 0.1)`.
- **Level 3 (Modals, Overlays, Command Palette):** Grounded by a dark velvet scrim (`rgba(10, 9, 8, 0.8)` with blur). Surface is `rgba(37, 33, 30, 0.95)`, framed with a dual border: an outer 1px stroke of `rgba(198, 166, 107, 0.3)` and an inner bevel line of `inset 0 1px 0 rgba(255, 255, 255, 0.08)`.

## Shapes

The form language evokes gemological precision and diamond cuts: controlled, tailored, and architectural. 

- **Level 1 (Soft):** Elements maintain an assertive, crisp posture with an intentional 4px (`0.25rem`) base corner radius. This reinforces structure, clarity, and tabular rigor across data-dense panels.
- **Card Containers & Modules:** Formed with `0.5rem` (`rounded-lg`) to soften expansive boundaries without appearing toy-like.
- **Modal Windows & Flyouts:** Master dialogs utilize `0.75rem` (`rounded-xl`).
- **Interactive Badges & Metallic Chips:** Small inventory indicator tags (e.g., "Hallmarked 925", "In Vault") may use pure geometric chamfers or small radius limits to emulate luxury packaging hallmarks.

## Components

### Buttons
- **Primary Luxury Action:** Solid Champagne Gold (`#C6A66B`) background, dark charcoal text (`#151312`), font-weight 600. On hover: shifts toward soft platinum gold (`#D9BE89`) with an exterior gold luminance blur.
- **Secondary Action:** Transparent glass body with a 1px border of `rgba(198, 166, 107, 0.4)` and tertiary text (`#EAE2D5`). On hover: background fills with `rgba(198, 166, 107, 0.1)`.
- **Destructive Action:** Deep wine background (`#430F22`) with crimson text highlight (`#FCA5A5`) and a hairline ruby stroke.

### Data Tables (The Jewelry Ledger)
- **Header:** Uppercase `label-md` in JetBrains Mono or Plus Jakarta Sans with 0.06em tracking, tinted with muted champagne (`rgba(198, 166, 107, 0.7)`).
- **Rows:** Alternating rows using subtle transparency steps (`rgba(255, 255, 255, 0.015)` vs `transparent`). Bottom divider is a crisp 1px hairline (`rgba(234, 226, 213, 0.06)`).
- **Cells:** Numeric items, gram weights, and pricing use JetBrains Mono, right-aligned with fixed tabular lining.

### Cards & Stat Widgets
- Floating containers elevated above the atmospheric background. Header carries an editorial serif title, accompanied by a glowing mini-sparkline or micro badge.
- Surface highlights feature a subtle top border gradient that fades from transparent to gold back to transparent.

### Input Fields & Controls
- **Inputs:** Dark recessed base (`rgba(15, 13, 12, 0.8)`), text in `#F8F5EF`. Border defaults to `rgba(234, 226, 213, 0.16)`. On focus: dynamic glow in `#C6A66B` with a 1px solid stroke.
- **Checkboxes & Radios:** Sharp square and circular indicators with champagne gold checkmarks. Inactive states maintain a low-opacity silver rim.

### Chips & Stock Status
- Purity Tags ("925 Sterling"): JetBrains Mono font, 11px uppercase, framed by a delicate brushed-silver boundary.
- Status Chips: Semitransparent pill badges (e.g., "Ready for Dispatch" in soft forest green with emerald luminescence; "Reserved" in burgundy velvet tint).

### High-End Workspace Surface (Modal Drawer / Order Inspector)
- When inspecting single high-value jewelry pieces, panels slide out from the right utilizing an ultra-clean contrast container (`#1A1716`) with high-resolution imagery previews, metal weight calculators, and hallmark verification stamps.