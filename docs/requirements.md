# SKY STORE — Functional, Business & Security Requirements

## 1. Role-Based Functional Requirements

### A. Customer Capabilities
1. Register and log in securely.
2. Browse all active/approved products across merchants.
3. Search products by name and keywords (with live search suggestions).
4. Filter products by category, price range, minimum rating, brand, and merchant.
5. Sort products by price (low-to-high / high-to-low), popularity, newest arrivals, and ratings.
6. View detailed product information (multi-image gallery, specifications, variants, stock, merchant details).
7. Add, update, and remove items in the persistent shopping cart.
8. Add and remove products in the persistent wishlist.
9. Apply valid discount coupons with server-side verification.
10. Complete checkout and pay via Razorpay (or supported payment flow).
11. View order history with itemized multi-merchant breakdown.
12. Track per-merchant delivery/fulfillment status in real time.
13. Cancel eligible orders (before shipment/according to cancellation policy) with stock restoration & refund workflow.
14. Submit product ratings and reviews (strictly restricted to verified purchasers).
15. Manage profile information and profile image.
16. Manage multiple saved delivery addresses (add, edit, delete, set default).
17. Receive real-time and persistent order, delivery, and promotional notifications.

### B. Merchant / Seller Capabilities
**Registration Data Collected:**
- Full name, Email, Phone number, Password
- Store name, Store description, Store logo
- Business address
- GSTIN (optional / configurable)
- Bank / payout details (stored/integrated securely; sensitive fields masked in responses)

**Merchant Features:**
1. Merchant registration and login (starts in `pending` approval status until Admin approves).
2. Seller profile and storefront management (logo, banner, description, business info).
3. Add new products (only when merchant `approvalStatus === 'approved'`).
4. Edit existing products (own products only).
5. Delete or archive products (own products only).
6. Upload multiple product images (via Multer + Cloudinary).
7. Manage / assign product categories.
8. Set product base prices.
9. Manage available stock and low-stock thresholds.
10. Configure product discounts (`discountPrice` / percentage).
11. View incoming orders containing their products (strictly filtered to their `merchantId` items).
12. Accept or process orders per marketplace policies.
13. Update fulfillment and shipping status for their merchant order group (`pending`, `confirmed`, `processing`, `shipped`, `delivered`, `cancelled`).
14. View sales analytics (interactive Recharts visualizations).
15. View total revenue, platform commission deductions, and net earnings.
16. View and respond to customer inquiries and product reviews.
17. View payment and payout history.

### C. Admin Capabilities
1. View total customers, total merchants, total products, total orders.
2. View Gross Merchandise Value (GMV) and platform revenue / commission earnings.
3. Approve or reject merchant registration requests.
4. Suspend or reactivate existing merchants.
5. Manage customer accounts (view, activate/deactivate).
6. Manage all marketplace products (approve, reject, archive, remove).
7. Manage product categories (create, edit, hierarchy via `parentCategoryId`, activate/deactivate).
8. Manage orders and resolve disputes.
9. Manage coupons and promotional offers (create, update, disable, usage limits, expiry).
10. Configure marketplace default and per-merchant commission percentages.
11. View payment transactions and merchant payouts.
12. Manage platform settings (shipping fee rules, free-shipping threshold, tax/GSTIN rules, maintenance/store policies).
13. Access sales reports and analytics (monthly revenue, order stats, customer growth, merchant growth, category distribution).
14. Maintain immutable audit logs for critical admin actions.

---

## 2. Page & Dashboard Specifications

### Customer-Facing Website
1. **Home Page:**
   - Responsive navbar with SKY STORE logo, search bar with live suggestions, Login/Register or Account menu, Cart badge, Wishlist badge, Notification bell, and Category navigation.
   - Promotional Hero Banner.
   - Curated sections: Featured Products, Trending Products, Best-Selling Products, Newly Added Products, Popular Categories, Featured Merchants, Special Offers & Discounts.
   - Newsletter subscription form & comprehensive Footer (links, policies).
2. **Product Listing Page (`/products`):**
   - Responsive product grid with image, name, current price, original price, discount %, star rating & review count, merchant/store name, Add-to-Cart button, and Wishlist toggle.
   - Sidebar/drawer filters (category, price range, rating, brand, merchant) + Sort dropdown + Pagination.
3. **Product Details Page (`/products/:slug` or `/products/:id`):**
   - Multi-image gallery with zoom/thumbnail switcher, title, description, price & discount badge, ratings & review summary, live stock indicator, specifications table, variant selector (size, color, etc.), merchant card with link to storefront, quantity selector, Add to Cart, Buy Now, Related Products, Customer Reviews (with verified purchase submission form).
4. **Shopping Cart (`/cart`):**
   - Item list with image, variant, merchant name, unit price, quantity increment/decrement, remove button, item subtotal.
   - Summary panel: Subtotal, shipping charge calculation, coupon code input/apply/remove, discount deduction, final payable total, Proceed to Checkout CTA.
5. **Checkout Page (`/checkout`):**
   - Saved address selector + inline add new address form.
   - Itemized order summary grouped by merchant, shipping details, coupon application, payment method selector, Razorpay payment modal integration, and Order Confirmation screen.
6. **Customer Profile (`/profile`):**
   - Tabbed/sidebar layout: Personal Information, Saved Addresses, My Orders (with tracking timeline & cancellation), Wishlist, My Reviews, Notifications, Account Settings.
7. **Public Merchant Store Page (`/store/:slug`):**
   - Store banner, logo, store name, description, merchant rating, store category tabs, available products grid, and store customer reviews.

### Merchant Dashboard (`/merchant/*`)
Modern collapsible sidebar layout with 12 sections:
1. Overview (KPI cards: Total Sales, Total Orders, Pending Orders, Completed Orders, Total Products, Low-Stock Products, Monthly Revenue, Sales Growth, Best-Selling Products + Recharts sales/revenue charts)
2. My Products
3. Add Product
4. Categories
5. Orders (merchant-scoped order groups & fulfillment status updates)
6. Inventory Management (quick stock updates & low-stock alerts)
7. Customers & Reviews
8. Sales Analytics (Recharts revenue, order volume, top products)
9. Revenue & Payouts (gross sales, commission deducted, net payout history)
10. Store Settings (logo, banner, description, address, bank/GSTIN)
11. Notifications
12. Profile

### Admin Dashboard (`/admin/*`)
Dedicated admin layout with 12 sections:
1. Dashboard Overview (KPIs + 5 Recharts visualizations: Monthly Revenue, Order Statistics, Customer Growth, Merchant Growth, Product Category Distribution)
2. Customer Management
3. Merchant Management
4. Merchant Approval Requests
5. Product Management (moderation & status controls)
6. Category Management
7. Order Management (parent orders, merchant sub-groups, dispute handling)
8. Commission Management (platform default & merchant overrides)
9. Coupon Management
10. Transaction & Payout Management
11. Reports & Analytics
12. Platform Settings & Audit Logs

---

## 3. Core Marketplace Business Logic (15 Rules)
1. **Merchant Approval Gate:** Only merchants with `approvalStatus === 'approved'` (and `isActive === true`) can publish active products visible to customers.
2. **Product Ownership:** Every product strictly references one `merchantId`.
3. **Inventory Isolation:** Merchants can only view, create, update, or archive their own products and inventory.
4. **Safe Stock Deduction:** Stock is validated and decremented atomically (using MongoDB transactions / conditional `$gte` atomic updates) upon confirmed order/payment completion.
5. **Insufficient Stock Prevention:** Checkout and order creation must reject purchases when requested quantity exceeds available stock.
6. **Payment Failure Safety:** Failed, abandoned, or cancelled payments must never leave inventory permanently deducted (either deduct after signature verification with atomic stock check, or roll back via transaction).
7. **Automated Commission Calculation:** Platform commission is computed server-side per merchant item/group (`commissionRate` from merchant override or platform default) and recorded on the order/merchant group.
8. **Merchant Revenue Tracking:** Track gross sales, commission fee, and net merchant earnings per order group.
9. **Multi-Merchant Checkout:** A single customer checkout may span items from multiple merchants under one parent `Order` ID.
10. **Independent Merchant Fulfillment:** Each merchant group inside a parent order maintains its own `fulfillmentStatus` (`pending` -> `confirmed` -> `processing` -> `shipped` -> `delivered` / `cancelled`), while the parent order derives an overall aggregate `orderStatus`.
11. **Verified Purchase Reviews:** Customers can only submit a review for a product if they have a `delivered` (or eligible paid/completed) order containing that `productId` (one review per user per product, editable/deletable by author or admin).
12. **Coupon Abuse Prevention:** Validate coupon active status, expiry date, minimum order value, global `usageLimit`, and per-user usage tracking (`usedBy` array/count) on the server.
13. **Persistent Order & Payment Records:** Every payment attempt and verification creates/updates a `Payments` record linked to the parent `Order`.
14. **Cancellation & Refund Workflow:** Customers can cancel eligible unshipped items/orders (or merchants/admins can cancel), restoring stock atomically, updating fulfillment/payment/refund status, and notifying affected parties.
15. **Admin Audit Logs:** Important admin actions (merchant approve/reject/suspend, product moderation, commission changes, coupon changes, order dispute/refund overrides, platform settings updates) write to an `AuditLogs` collection.

---

## 4. Security Requirements
- **Authentication:** JWT access tokens (short-lived) + refresh tokens (httpOnly secure cookie or rotated token store) + `bcryptjs` password hashing (cost factor >= 10).
- **Authorization:** Middleware validating JWT (`protect`) and roles (`authorize('admin')`, `authorize('merchant')`, `authorize('customer')`), plus strict resource-ownership checks (`order.customerId === req.user.id`, `product.merchantId === req.merchant._id`).
- **Protected Frontend Routes:** Route guards redirecting unauthenticated or unauthorized users cleanly.
- **Input Validation & Sanitization:** Validate request bodies/params/queries on backend; strip/sanitize dangerous characters and reject unexpected fields (prevent NoSQL injection & XSS).
- **HTTP Hardening:** `helmet` security headers, strict `cors` origin whitelist, `express-rate-limit` on auth, payment, and general API routes.
- **File Upload Security:** Multer file-type allowlist (images only: JPEG/PNG/WEBP), file size caps, and safe streaming/upload to Cloudinary.
- **Secret Protection:** Never return `password`, refresh token hashes, Razorpay secrets, or full bank secrets in API responses.
- **Financial Integrity:** Always recompute item prices, discounts, shipping charges, coupon discounts, taxes/totals, and Razorpay `razorpay_signature` HMAC-SHA256 verification strictly on the backend — never trust client-submitted totals.
