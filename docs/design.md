# SKY STORE — Design System & UI/UX Standards

## 1. Visual Aesthetic
SKY STORE is designed as a **premium dark-themed technology marketplace** inspired by Amazon's structured commerce efficiency combined with a sleek, modern dark hardware/tech aesthetic.
- **Dark theme everywhere:** Customer storefront, Auth flows, Merchant Dashboard, and Admin Dashboard all share the unified dark design tokens.
- **Clean restraint:** Avoid noisy rainbow gradients, excessive animations, or visual clutter. Use crisp borders, generous spacing, high-contrast typography, and deliberate aqua-blue highlights for primary CTAs and active states.

---

## 2. Color Palette & Design Tokens (Minimalist E-Commerce Theme)

| Token Name | Hex | Role |
| :--- | :--- | :--- |
| `bg-primary` | `#FAF9F6` | Warm Gallery Alabaster — spacious main page canvas |
| `bg-secondary` | `#F3F1EC` | Soft Stone Linen — footer, sidebar, and subtle surfaces |
| `bg-card` | `#FFFFFF` | Crisp Pure White — product cards, KPI cards, modals, forms |
| `accent-primary` | `#141413` | Deep Obsidian — primary ink and secondary contrast actions |
| `accent-secondary` | `#0F766E` | Botanical Teal — calm, trustworthy e-commerce primary CTA & highlights |
| `accent-highlight` | `#115E59` | Rich Forest Teal — hover states and link accents |
| `text-primary` | `#141413` | Deep Obsidian Ink — crisp high-contrast headings and copy |
| `text-secondary` | `#6B6A65` | Warm Slate Grey — metadata, descriptions, muted labels |
| `border-subtle` | `#E6E2DA` | Warm Stone Hairline — 1px card borders, dividers, input outlines |
| `status-success` | `#15803D` | Forest Green — in-stock, delivered, approved, positive growth |
| `status-error` | `#DC2626` | Crimson Red — out-of-stock, validation errors, rejected, cancel |

### Tailwind Theme Mapping (`tailwind.config.js`)
Map semantic color names (`sky-bg`, `sky-surface`, `sky-card`, `sky-blue`, `sky-aqua`, `sky-glow`, `sky-text`, `sky-muted`, `sky-border`, `sky-success`, `sky-error`) so components never scatter arbitrary hex literals.

---

## 3. Typography & Editorial Architecture (Privé by Helsi Reference)
- **Editorial Font Pairing:**
  - `font-serif`: `Bodoni Moda` (700/900) — high-contrast editorial statements & hero accents
  - `font-thin-display`: `Jost` (200/300) — ultra-light uppercase captions & airy contrast
  - `font-wide`: `Syne` (500/700/800) — architectural wide headlines, numbered directories, and micro-copy
  - `font-script`: `Cormorant Garamond` (italic 400) — refined editorial subheads and signatures
  - `font-sans`: `Plus Jakarta Sans` / `Inter` — crisp body copy, forms, and dashboards
  - `font-mono`: `JetBrains Mono` — order IDs, SKUs, and promo codes
- **Spatial & Structural Motifs:**
  - 5-column vertical architectural hairline grid (`#273449`) framing the Hero and Showcase sections.
  - Floating pill image frames (`rounded-full`) and gallery cards (`rounded-[20px]`) with frosted top-left tags.
  - Numbered editorial directory rows (`01`, `02`, `03`...) for categories and marketplace verticals.
  - Interactive 3D-fanned Showcase Carousel (`←`, `Pause`, `→`) for featured releases.

---

## 4. Component & Interaction Guidelines
- **Product Cards:**
  - High-contrast 1:1 or 4:3 image container on `#111827` with smooth subtle image scale on hover (`duration-200`).
  - Discount % pill (`#00B8D9` / `#2563EB`), quick Wishlist heart toggle, store name link, truncated 2-line title, star rating + review count, bold effective price + strikethrough original price, and direct `Add to Cart` button.
- **Forms & Inputs:**
  - Background `#111827` or `#080B10`, border `#273449`, focus ring `#38DDF8`, inline validation error messages in `#EF4444`.
- **Motion (Framer Motion):**
  - Subtle page-enter opacity/y-offset (`8px`, `180ms`), smooth drawer/modal backdrop transitions, and micro-scale feedback on buttons. Never block user interaction with slow animations.
- **Dashboard Charts (Recharts):**
  - Dark gridlines (`#273449`), muted axis labels (`#94A3B8`), primary series in `#00B8D9` / `#2563EB`, secondary in `#38DDF8` / `#22C55E`, custom dark tooltip (`#1A2230` with `#273449` border), wrapped in `ResponsiveContainer`.

---

## 5. Responsive Layout Standards
- **Breakpoints:** Mobile (`< 640px`), Tablet (`640px–1023px`), Laptop (`1024px–1279px`), Desktop (`>= 1280px`).
- **Customer Navigation:**
  - Desktop: Top header with logo, centered search bar with live dropdown suggestions, category bar, wishlist/cart/notifications badges, user menu.
  - Mobile: Compact header + slide-out navigation drawer + expandable search bar.
- **Dashboards (Merchant & Admin):**
  - Desktop/Laptop: Fixed `256px` collapsible left sidebar + scrollable main workspace.
  - Tablet/Mobile: Off-canvas slide-over sidebar drawer + sticky top bar with hamburger toggle + horizontally scrollable data tables (`overflow-x-auto`) and responsive 1/2/4-column KPI grids.
- **Accessibility & Touch:**
  - Minimum `40px–44px` tap targets on mobile buttons/controls.
  - Accessible contrast on `#080B10` / `#1A2230` (`#F8FAFC` text exceeds WCAG AA; `#94A3B8` used only for secondary text >= 12–14px).
  - Keyboard-accessible modals, dropdowns, and semantic `aria-label` attributes on icon-only buttons.

---

## 6. Mandatory UI State Coverage
Every data-driven page or widget must explicitly render:
1. **Loading State:** Skeleton cards/rows matching the layout shape (`animate-pulse` in `#1A2230` / `#273449`).
2. **Empty State:** Clear icon, helpful message, and primary recovery CTA (e.g., "No orders yet — Browse Marketplace").
3. **Error State:** Actionable error banner/card with a Retry button.
4. **Success Feedback:** Non-intrusive toast notification or confirmation banner on mutations.
