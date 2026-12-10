# SKY STORE — System Architecture, Schemas & API Contract

## 1. Repository & Folder Structure

### Root
```text
SKY STORE/
├── client/
├── server/
├── docs/
├── package.json          # Workspace scripts (dev, build, seed)
├── .env.example
├── .gitignore
└── README.md
```

### Frontend (`client/`)
```text
client/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
└── src/
    ├── assets/           # Logos, static fallbacks, theme helpers
    ├── components/
    │   ├── common/       # Button, Input, Modal, Badge, RatingStars, Pagination, Loader, EmptyState
    │   ├── layout/       # Navbar, Footer, SearchBar, Sidebar, MobileDrawer, NotificationBell
    │   ├── products/     # ProductCard, ProductGrid, ProductFilters, ImageGallery, ReviewList
    │   ├── cart/         # CartItem, CartSummary, CouponBox
    │   └── dashboard/    # StatCard, RevenueChart, DataTable, StatusBadge, OrderFulfillmentModal
    ├── pages/
    │   ├── auth/         # LoginPage, RegisterPage, MerchantRegisterPage
    │   ├── customer/     # HomePage, ProductListingPage, ProductDetailsPage, CartPage, CheckoutPage, OrderSuccessPage, ProfilePage, MerchantStorePage
    │   ├── merchant/     # Overview, MyProducts, AddEditProduct, Categories, Orders, Inventory, CustomersReviews, Analytics, RevenuePayouts, StoreSettings, Notifications, Profile
    │   └── admin/        # Overview, Customers, Merchants, MerchantApprovals, Products, Categories, Orders, Commissions, Coupons, Transactions, Reports, SettingsAuditLogs
    ├── layouts/          # MainLayout, MerchantLayout, AdminLayout
    ├── hooks/            # useAuth, useDebounce, useSocket, usePagination
    ├── services/         # axiosClient, authService, productService, merchantService, orderService, cartService, wishlistService, reviewService, adminService
    ├── store/            # store.js + slices (authSlice, cartSlice, wishlistSlice, notificationSlice)
    ├── routes/           # AppRoutes, ProtectedRoute, RoleRoute
    ├── utils/            # formatCurrency, calcDiscount, validators, statusColors
    ├── App.jsx
    └── main.jsx
```

### Backend (`server/`)
```text
server/
├── config/               # db.js, cloudinary.js, razorpay.js, mailer.js, socket.js
├── controllers/          # Thin HTTP request/response handlers per module
├── middleware/           # authMiddleware.js, roleMiddleware.js, errorMiddleware.js, uploadMiddleware.js, rateLimiters.js, sanitizeMiddleware.js
├── models/               # Mongoose schemas & indexes
├── routes/               # Express routers mapped to /api/*
├── services/             # Business logic (order splitting, stock transactions, commission calc, analytics aggregations)
├── utils/                # ApiError, ApiResponse, asyncHandler, slugify, tokenUtils, auditLogger
├── validators/           # Request validation schemas/rules
├── uploads/              # Temporary Multer disk buffer (cleaned after Cloudinary upload) or memoryStorage
├── seeds/                # seed.js (admin, categories, merchants, products, coupons)
└── server.js             # Express app + HTTP server + Socket.IO entry point
```

---

## 2. Layered Backend Architecture
Request flow follows strict separation of concerns:
`Route -> Rate Limiter / Auth / Role Middleware -> Validator -> Controller -> Service -> Mongoose Model`

- **Controllers** parse `req` params/body/user, invoke **Services**, and return standardized JSON (`{ success, message, data, pagination }`).
- **Services** enforce business rules (e.g., server-side price recalculation, multi-merchant order splitting, atomic stock deduction, commission calculation, audit log recording).
- **Global Error Handler** converts Mongoose validation/cast/duplicate errors and custom `ApiError` instances into clean HTTP status responses without leaking stack traces in production.

---

## 3. MongoDB Database Design & Indexes

### 1. `Users`
- `_id`: ObjectId
- `name`: String (required, trimmed)
- `email`: String (required, unique, lowercase)
- `phone`: String (required, trimmed)
- `password`: String (required, hashed via bcrypt, `select: false`)
- `role`: Enum `['customer', 'merchant', 'admin']` (default `'customer'`)
- `profileImage`: `{ url, publicId }`
- `addresses`: Array of `{ _id, fullName, phone, street, city, state, postalCode, country, label, isDefault }`
- `refreshTokens`: Array of hashed tokens / token IDs (`select: false`)
- `isActive`: Boolean (default `true`)
- `createdAt`, `updatedAt`: Timestamps
- **Indexes:** `{ email: 1 }` (unique), `{ role: 1, isActive: 1 }`

### 2. `Merchants`
- `_id`: ObjectId
- `userId`: ObjectId ref `Users` (required, unique)
- `storeName`: String (required, trimmed)
- `storeSlug`: String (required, unique, lowercase)
- `description`: String
- `logo`: `{ url, publicId }`
- `banner`: `{ url, publicId }`
- `businessAddress`: `{ street, city, state, postalCode, country }`
- `gstin`: String (optional)
- `bankDetails`: `{ accountHolderName, accountNumberMasked, ifscCode, bankName, upiId }`
- `approvalStatus`: Enum `['pending', 'approved', 'rejected', 'suspended']` (default `'pending'`)
- `rejectionReason`: String
- `commissionRate`: Number (optional override %, falls back to platform default)
- `rating`: Number (default `0`)
- `totalReviews`: Number (default `0`)
- `totalSales`: Number (default `0`)
- `createdAt`, `updatedAt`: Timestamps
- **Indexes:** `{ userId: 1 }` (unique), `{ storeSlug: 1 }` (unique), `{ approvalStatus: 1 }`

### 3. `Categories`
- `_id`: ObjectId
- `name`: String (required, trimmed)
- `slug`: String (required, unique)
- `description`: String
- `image`: `{ url, publicId }`
- `parentCategoryId`: ObjectId ref `Categories` (nullable)
- `isActive`: Boolean (default `true`)
- `createdAt`, `updatedAt`: Timestamps
- **Indexes:** `{ slug: 1 }` (unique), `{ parentCategoryId: 1, isActive: 1 }`

### 4. `Products`
- `_id`: ObjectId
- `merchantId`: ObjectId ref `Merchants` (required)
- `name`: String (required, trimmed)
- `slug`: String (required, unique)
- `description`: String (required)
- `categoryId`: ObjectId ref `Categories` (required)
- `brand`: String (trimmed)
- `images`: Array of `{ url, publicId }` (min 1)
- `price`: Number (required, min 0)
- `discountPrice`: Number (optional, `< price`)
- `stock`: Number (required, min 0)
- `lowStockThreshold`: Number (default `5`)
- `specifications`: Array of `{ key, value }` (or Map)
- `variants`: Array of `{ name, options: [{ label, stock, priceModifier }] }` or `{ color, size, sku, stock }`
- `averageRating`: Number (default `0`)
- `totalReviews`: Number (default `0`)
- `soldCount`: Number (default `0`)
- `isFeatured`: Boolean (default `false`)
- `status`: Enum `['pending', 'approved', 'rejected', 'archived']` (default `'approved'` for approved merchants or `'pending'` if moderation enabled)
- `createdAt`, `updatedAt`: Timestamps
- **Indexes:** Text index `{ name: 'text', description: 'text', brand: 'text' }`, `{ slug: 1 }` (unique), `{ merchantId: 1, status: 1 }`, `{ categoryId: 1, status: 1, price: 1 }`, `{ averageRating: -1, soldCount: -1 }`

### 5. `Cart`
- `_id`: ObjectId
- `userId`: ObjectId ref `Users` (required, unique)
- `items`: Array of `{ productId: ObjectId ref Products, merchantId: ObjectId ref Merchants, quantity: Number, selectedVariants: Map/Object }`
- `appliedCoupon`: ObjectId ref `Coupons` (nullable)
- `updatedAt`: Date
- **Indexes:** `{ userId: 1 }` (unique)

### 6. `Wishlist`
- `_id`: ObjectId
- `userId`: ObjectId ref `Users` (required, unique)
- `products`: Array of ObjectId ref `Products`
- `createdAt`, `updatedAt`: Timestamps
- **Indexes:** `{ userId: 1 }` (unique)

### 7. `Orders` (Multi-Merchant Parent Order + Merchant Fulfillment Sub-Groups)
- `_id`: ObjectId
- `orderNumber`: String (unique, human-readable e.g. `SKY-2026-XXXXXX`)
- `customerId`: ObjectId ref `Users` (required)
- `items`: Array of `{ productId, merchantId, name, image, quantity, price, discountPrice, effectivePrice, selectedVariants, fulfillmentStatus: Enum['pending','confirmed','processing','shipped','delivered','cancelled'] }`
- `merchantOrders`: Array of merchant-specific fulfillment sub-groups:
  - `merchantId`: ObjectId ref `Merchants`
  - `storeName`: String
  - `subtotal`: Number
  - `commissionRate`: Number
  - `commissionAmount`: Number
  - `netMerchantAmount`: Number
  - `fulfillmentStatus`: Enum `['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']`
  - `trackingNumber`: String
  - `carrier`: String
  - `statusHistory`: Array of `{ status, note, updatedAt, updatedBy }`
- `shippingAddress`: `{ fullName, phone, street, city, state, postalCode, country }`
- `subtotal`: Number
- `shippingCharge`: Number
- `discount`: Number
- `couponCode`: String
- `totalAmount`: Number
- `paymentStatus`: Enum `['pending', 'paid', 'failed', 'refunded', 'partially_refunded']`
- `paymentMethod`: Enum `['razorpay', 'cod']`
- `orderStatus`: Enum `['pending', 'processing', 'partially_shipped', 'shipped', 'delivered', 'cancelled']`
- `cancellationReason`: String
- `createdAt`, `updatedAt`: Timestamps
- **Indexes:** `{ customerId: 1, createdAt: -1 }`, `{ 'merchantOrders.merchantId': 1, createdAt: -1 }`, `{ orderNumber: 1 }` (unique), `{ paymentStatus: 1, orderStatus: 1 }`

### 8. `Reviews`
- `_id`: ObjectId
- `productId`: ObjectId ref `Products` (required)
- `merchantId`: ObjectId ref `Merchants` (required)
- `customerId`: ObjectId ref `Users` (required)
- `orderId`: ObjectId ref `Orders` (verified purchase link)
- `rating`: Number (1–5, required)
- `comment`: String (required)
- `images`: Array of `{ url, publicId }`
- `merchantReply`: `{ comment, repliedAt }`
- `createdAt`, `updatedAt`: Timestamps
- **Indexes:** `{ productId: 1, customerId: 1 }` (unique), `{ productId: 1, createdAt: -1 }`, `{ merchantId: 1 }`

### 9. `Coupons`
- `_id`: ObjectId
- `code`: String (required, unique, uppercase)
- `discountType`: Enum `['percentage', 'fixed']`
- `discountValue`: Number (required)
- `minimumOrderValue`: Number (default `0`)
- `maximumDiscount`: Number (nullable for fixed)
- `expiryDate`: Date (required)
- `usageLimit`: Number (default `100`)
- `usedCount`: Number (default `0`)
- `usedBy`: Array of `{ userId: ObjectId ref Users, usedAt: Date }`
- `isActive`: Boolean (default `true`)
- `createdAt`, `updatedAt`: Timestamps
- **Indexes:** `{ code: 1 }` (unique), `{ isActive: 1, expiryDate: 1 }`

### 10. `Payments`
- `_id`: ObjectId
- `orderId`: ObjectId ref `Orders` (required)
- `customerId`: ObjectId ref `Users` (required)
- `amount`: Number (required)
- `currency`: String (default `'INR'`)
- `paymentGateway`: Enum `['razorpay', 'cod']`
- `gatewayOrderId`: String (`razorpay_order_id`)
- `gatewayPaymentId`: String (`razorpay_payment_id`)
- `gatewaySignature`: String
- `paymentStatus`: Enum `['created', 'captured', 'failed', 'refunded']`
- `refundId`: String
- `createdAt`, `updatedAt`: Timestamps
- **Indexes:** `{ orderId: 1 }`, `{ gatewayOrderId: 1 }`, `{ customerId: 1, createdAt: -1 }`

### 11. `Notifications`
- `_id`: ObjectId
- `userId`: ObjectId ref `Users` (required)
- `title`: String (required)
- `message`: String (required)
- `type`: Enum `['order', 'payment', 'merchant', 'product', 'system']`
- `link`: String
- `isRead`: Boolean (default `false`)
- `createdAt`: Date
- **Indexes:** `{ userId: 1, isRead: 1, createdAt: -1 }`

### 12. Supporting Governance Collections (`PlatformSettings` & `AuditLogs`)
- **`PlatformSettings`:** Singleton document storing `defaultCommissionRate` (e.g. `10`%), `shippingFee`, `freeShippingThreshold`, `requireProductApproval`, `gstinRequired`, `supportEmail`, `updatedBy`.
- **`AuditLogs`:** `{ actorId: ObjectId ref Users, action: String, targetType: String, targetId: ObjectId, details: Mixed, ipAddress: String, createdAt: Date }`.

---

## 4. REST API Modules & Endpoints

### Auth (`/api/auth`)
- `POST /api/auth/register` — Customer registration
- `POST /api/auth/login` — Login & issue access + refresh JWTs
- `POST /api/auth/logout` — Revoke refresh token & clear cookie
- `GET /api/auth/me` — Get authenticated user (+ merchant profile if merchant)
- `POST /api/auth/refresh` — Rotate/refresh access token
- `PUT /api/auth/profile` & `/api/auth/addresses/*` — Update profile, password, and saved addresses

### Products & Categories (`/api/products`, `/api/categories`)
- `GET /api/products` — Paginated, filtered (`category`, `minPrice`, `maxPrice`, `rating`, `brand`, `merchantId`, `featured`, `sort`)
- `GET /api/products/search` — Keyword search + instant suggestions
- `GET /api/products/:id` — Single product details (by ID or slug) + related products
- `POST /api/products` — Create product (`merchant` approved only, multi-image upload)
- `PUT /api/products/:id` — Update own product (`merchant` owner or `admin`)
- `DELETE /api/products/:id` — Archive/delete own product (`merchant` owner or `admin`)
- `GET /api/categories` — List active categories (plus admin CRUD endpoints)

### Merchants (`/api/merchants`)
- `POST /api/merchants/register` — Register merchant user + store profile
- `GET /api/merchants` — Public list of featured/approved merchants
- `GET /api/merchants/:id` — Public storefront details & merchant products (by ID or slug)
- `PUT /api/merchants/profile` — Update merchant store settings, logo/banner, bank/GSTIN (`merchant`)
- `GET /api/merchants/dashboard` — KPIs + recent activity (`merchant`)
- `GET /api/merchants/orders` — Orders filtered to merchant's sub-groups (`merchant`)
- `GET /api/merchants/analytics` — Recharts time-series sales, top products, payouts (`merchant`)

### Cart (`/api/cart`)
- `GET /api/cart` — Get populated cart + server-computed totals
- `POST /api/cart/add` — Add product/variant with stock validation
- `PUT /api/cart/update` — Update quantity with stock check
- `DELETE /api/cart/remove/:productId` — Remove item from cart
- `POST /api/cart/apply-coupon` & `DELETE /api/cart/remove-coupon` — Validate/apply/remove coupon

### Wishlist (`/api/wishlist`)
- `GET /api/wishlist` — Get user wishlist
- `POST /api/wishlist/add` — Add product to wishlist
- `DELETE /api/wishlist/remove/:productId` — Remove product from wishlist

### Orders & Payments (`/api/orders`, `/api/payments`)
- `POST /api/orders` — Create checkout order (server recalculates subtotal, shipping, discount, splits into `merchantOrders`, initiates Razorpay order or COD)
- `POST /api/payments/razorpay/verify` — Verify HMAC signature, commit atomic stock deduction, mark order paid, clear cart, emit notifications & emails
- `POST /api/payments/razorpay/failure` — Mark payment failed safely without touching stock
- `GET /api/orders/my-orders` — Customer order history
- `GET /api/orders/:id` — Order detail (scoped to customer owner, participating merchant's slice, or admin)
- `PUT /api/orders/:id/cancel` — Customer/Merchant/Admin eligible order cancellation + stock restore
- `PUT /api/orders/:id/status` — Merchant updates their `merchantOrders` fulfillment status (`confirmed`, `processing`, `shipped`, `delivered`) and updates aggregate parent status

### Reviews (`/api/reviews`)
- `POST /api/reviews` — Submit review (verified purchase check enforced)
- `GET /api/reviews/:productId` — List product reviews + rating distribution
- `PUT /api/reviews/:id` — Update own review (or merchant reply)
- `DELETE /api/reviews/:id` — Delete own review (or admin moderation)

### Notifications (`/api/notifications`)
- `GET /api/notifications` — List user notifications + unread count
- `PUT /api/notifications/:id/read` & `PUT /api/notifications/read-all` — Mark read

### Admin (`/api/admin`)
- `GET /api/admin/dashboard` — Global KPIs (customers, merchants, products, orders, GMV, platform commissions)
- `GET /api/admin/users` & `PUT /api/admin/users/:id/toggle-status` — Customer & user management
- `GET /api/admin/merchants` — List merchants with approval/status filters
- `PUT /api/admin/merchants/:id/approve` — Approve merchant
- `PUT /api/admin/merchants/:id/reject` — Reject merchant with reason
- `PUT /api/admin/merchants/:id/suspend` & `PUT /api/admin/merchants/:id/commission` — Suspend/activate & commission override
- `GET /api/admin/products` & `PUT /api/admin/products/:id/status` — Moderate products
- `POST/PUT/DELETE /api/admin/categories/*` — Category management
- `GET/POST/PUT/DELETE /api/admin/coupons/*` — Coupon management
- `GET /api/admin/orders`, `GET /api/admin/transactions`, `GET /api/admin/analytics`, `GET/PUT /api/admin/settings`, `GET /api/admin/audit-logs`
