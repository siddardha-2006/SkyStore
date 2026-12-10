# SKY STORE — Project Information & Overview

## 1. Project Identity
- **Name:** SKY STORE
- **Type:** Full-Stack Multi-Vendor E-Commerce Marketplace (inspired by Amazon)
- **Domain:** Modern technology & general multi-vendor commerce
- **Architecture:** MERN Stack (MongoDB, Express.js, React.js, Node.js) with REST APIs and real-time Socket.IO events

---

## 2. Vision & Core Purpose
SKY STORE is a scalable, responsive, dark-themed multi-vendor marketplace where:
- **Multiple Merchants** register, receive admin approval, manage their own storefront/brand, list products with variants and stock, fulfill orders, and track revenue and commissions.
- **Customers** discover and filter products across stores, manage cart and wishlist, apply coupons, check out across multiple merchants in a single transaction via Razorpay, track per-merchant fulfillment, cancel eligible orders, and write verified-purchase reviews.
- **Admins** govern the entire marketplace: approving/suspending merchants, moderating products, managing categories, coupons, commissions, orders/disputes, transactions, platform settings, and viewing analytics and audit logs.

---

## 3. Primary User Roles

| Role | Responsibility | Key Scope |
| :--- | :--- | :--- |
| **Customer** | Browse, search, filter, cart, wishlist, checkout, pay, track, cancel, review | Own profile, addresses, cart, wishlist, orders, reviews, notifications |
| **Merchant** | Register store, manage catalog, inventory, discounts, fulfill own order items, analytics | Strictly isolated to own store, own products, own order groups, own payouts |
| **Admin** | Full platform governance, approvals, moderation, commissions, coupons, settings, audit | Global access across all users, merchants, products, orders, payments, logs |

---

## 4. Strict Development Rules
Every implementation phase must strictly adhere to the following rules:
1. **No static-only UI** — Every screen must connect to real Express/MongoDB APIs.
2. **No hardcoded dashboard statistics** — All KPIs, charts, and counts must be computed dynamically from MongoDB aggregations.
3. **No mock authentication** — Real JWT + refresh token flow with bcrypt-hashed passwords and role-based middleware.
4. **No `localStorage` as a database substitute** — Cart, wishlist, addresses, orders, notifications, and products must persist in MongoDB (`localStorage` may only hold non-sensitive UI preferences or access tokens if not in httpOnly cookies, with backend authority).
5. **Every major button works** — No dead CTAs or placeholder actions.
6. **All forms validated** — Client-side validation (React Hook Form) paired with strict server-side validation/sanitization.
7. **Database-driven dashboards** — Merchant and Admin dashboards must reflect live database state.
8. **No incomplete core features** — Every specified module must be functional end-to-end.
9. **Reusable, maintainable code** — Modular components, shared API services, layered backend (`routes -> validators -> middleware -> controllers -> services -> models`).
10. **Full frontend–backend integration** — Verified across API responses, error codes, and UI states.
11. **Complete UI state coverage** — Loading skeletons/spinners, empty states, success feedback, and descriptive error states on every view.
12. **Seed data & documented admin setup** — Include a reproducible seed script and clear `README.md` setup instructions for local development.

---

## 5. Phased Implementation Roadmap

### Phase 1: Project Setup
- Initialize `client/` (React + Vite + Tailwind CSS + Design Tokens) and `server/` (Node.js + Express.js).
- Configure MongoDB connection, `.env.example`, `.gitignore`, and root `package.json`.
- Set up React Router DOM, Redux Toolkit store, Axios client with interceptors, and base layouts.

### Phase 2: Authentication & RBAC
- Implement User registration, login, logout, `/me`, and token refresh.
- Implement bcrypt password hashing, JWT issuance/verification, and role middleware (`customer`, `merchant`, `admin`).
- Build frontend auth pages and protected/role-gated route wrappers.

### Phase 3: Customer Marketplace
- Home page (hero, search with suggestions, categories, featured/trending/best-selling/new products, featured merchants, offers, newsletter, footer).
- Product listing page with multi-criteria filters, sorting, and pagination.
- Product details page (gallery, variants, specs, stock, merchant info, related items, verified reviews).
- MongoDB-backed Shopping Cart and Wishlist + public Merchant Storefront pages.

### Phase 4: Merchant System
- Merchant registration (business details, logo, GSTIN, bank/payout info) and approval gating.
- Dedicated Merchant Dashboard (12 sidebar sections).
- Product CRUD with multi-image Cloudinary uploads, category management, stock/discount controls.
- Merchant order fulfillment workflow & Recharts sales/revenue analytics.

### Phase 5: Admin System
- Dedicated Admin Dashboard (overview KPIs, Recharts analytics).
- Merchant approval/rejection/suspension, customer management, product moderation.
- Category management, coupon management, global & per-merchant commission configuration, platform settings, and audit logs.

### Phase 6: Orders & Payments
- Multi-address Checkout page with server-side price/shipping/coupon recalculation.
- Razorpay order creation & backend HMAC signature verification.
- Multi-merchant order splitting (parent `Order` + merchant-specific fulfillment groups).
- Stock reservation/deduction with MongoDB transactions, safe handling of failed/cancelled payments, cancellation & refund workflows.

### Phase 7: Finalization & Verification
- Real-time notifications (Socket.IO + persistent `Notifications` collection) & Nodemailer email triggers.
- Verified-purchase Ratings & Reviews.
- Responsive optimization across mobile, tablet, laptop, and desktop.
- Security audit (Helmet, rate limiting, CORS, sanitization, authorization checks), end-to-end workflow testing, seed script, and `README.md` documentation.
