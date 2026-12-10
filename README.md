# SKY STORE — Multi-Vendor E-Commerce Marketplace

A full-stack MERN (MongoDB, Express.js, React.js, Node.js) multi-vendor e-commerce platform inspired by Amazon, featuring a dark technology aesthetic, role-based dashboards for **Customers**, **Merchants**, and **Admins**, multi-merchant order splitting, Razorpay checkout, Cloudinary image uploads, Nodemailer emails, and real-time Socket.IO notifications.

---

## Key Features

- **Customer Marketplace:** Live search suggestions, multi-criteria filtering (category, price, rating, brand, merchant), sorting, pagination, wishlist, persistent cart, coupon validation, multi-address checkout, Razorpay & COD payments, multi-merchant order tracking, eligible order cancellation, and verified-purchase reviews.
- **Merchant Console (12 Sections):** Store registration & approval gating, product CRUD with multi-image Cloudinary uploads, variant & specification builders, inventory low-stock alerts, merchant-scoped order fulfillment & tracking updates, Recharts sales analytics, commission/payout ledger, and review replies.
- **Admin Governance Console:** Global KPIs (GMV, commissions, users, orders), 5 interactive Recharts analytics charts, merchant approval/rejection/suspension workflows, per-merchant & default commission configuration, product moderation, category & coupon CRUD, transaction ledger, platform settings, and immutable audit logs.
- **Security & Data Integrity:** JWT access + rotating refresh tokens, `bcryptjs` password hashing, Helmet headers, CORS, rate limiting, NoSQL key sanitization, server-side price/coupon recalculation, Razorpay HMAC-SHA256 signature verification, and atomic stock updates.

---

## Project Structure

```text
SKY STORE/
├── client/          # React + Vite + Tailwind CSS + Redux Toolkit + Recharts
├── server/          # Express.js + Mongoose + Socket.IO + Razorpay + Cloudinary
├── docs/            # Architecture, stack, design system, requirements & memory
├── .env.example
├── package.json
└── README.md
```

---

## Local Development Setup

### 1. Prerequisites
- Node.js `v20+` (verified on `v24.18.0`)
- MongoDB (Local MongoDB Community Server or MongoDB Atlas URI)

### 2. Install Dependencies
```bash
npm run install:all
```

### 3. Configure Environment Variables
Create `server/.env` and `client/.env` based on `.env.example`:

- **`server/.env`**
  - `MONGO_URI=mongodb://127.0.0.1:27017/sky_store`
  - `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`
  - Optional integrations (graceful dev fallbacks are built in for unconfigured keys):
    - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
    - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`
    - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`
  - Admin bootstrap credentials:
    - `ADMIN_EMAIL=admin@skystore.com`
    - `ADMIN_PASSWORD=Admin@123456`

- **`client/.env`**
  - `VITE_API_BASE_URL=http://localhost:5000/api`
  - `VITE_SOCKET_URL=http://localhost:5000`
  - `VITE_RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx`

### 4. Seed Database & Admin Bootstrap
Run the seed script to initialize `PlatformSettings`, the Admin account, demo Customer, 3 approved Merchants + 1 pending Merchant, 6 Categories, 10 Tech Products, 3 Coupons (`SKY10`, `WELCOME500`, `TECH20`), and a sample completed multi-merchant order:

```bash
npm run seed
```

### 5. Run the Application
Start backend and frontend in separate terminals:
```bash
# Terminal 1 (Backend on :5000)
npm run dev:server

# Terminal 2 (Frontend on :5173)
npm run dev:client
```

### Demo Credentials (after `npm run seed`)
- **Admin:** `admin@skystore.com` / `Admin@123456`
- **Customer:** `customer@skystore.com` / `Customer@123456`
- **Approved Merchants:**
  - `aerotech@skystore.com` / `Merchant@123456`
  - `novacore@skystore.com` / `Merchant@123456`
  - `lumen@skystore.com` / `Merchant@123456`
- **Pending Merchant (for approval testing):** `pulsewear@skystore.com` / `Merchant@123456`

---

## Running Tests
```bash
npm --prefix server test
```
