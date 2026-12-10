# SKY STORE — Technology Stack & Environment

## 1. Frontend Stack (`client/`)

| Category | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | React.js + Vite | Fast SPA bundling, HMR, modern JSX (`App.jsx`, `main.jsx`) |
| **Language** | JavaScript (ES2022+ JSX) | Consistent with `App.jsx` / `main.jsx` project structure |
| **Styling** | Tailwind CSS | Dark theme design tokens, responsive utility layout |
| **Routing** | `react-router-dom` | Nested public, customer, merchant, and admin routes + role guards |
| **State Management** | `@reduxjs/toolkit` + `react-redux` | Auth session, cart, wishlist, notifications, UI filters |
| **HTTP Client** | `axios` | Centralized API instance, auth header injection, automatic token refresh interceptor |
| **Forms & Validation** | `react-hook-form` | Performant forms with field-level validation & error messaging |
| **Icons** | `lucide-react` (+ `react-icons` where helpful) | Crisp UI & dashboard iconography |
| **Animations** | `framer-motion` | Restrained micro-interactions, modals, drawer transitions |
| **Charts** | `recharts` | Interactive responsive analytics charts in Merchant & Admin dashboards |
| **Real-Time** | `socket.io-client` | Live order & platform notifications |
| **Payments** | Razorpay Checkout JS (`checkout.razorpay.com/v1/checkout.js`) | Seamless Indian payment gateway integration |

---

## 2. Backend Stack (`server/`)

| Category | Technology | Purpose |
| :--- | :--- | :--- |
| **Runtime & Framework** | Node.js + Express.js | Modular REST API architecture |
| **Database & ODM** | MongoDB + Mongoose | Normalized collections, indexes, aggregations, transactions |
| **Authentication** | `jsonwebtoken` + `cookie-parser` | Access + refresh JWT tokens with secure cookie support |
| **Password Security** | `bcryptjs` | Salted password hashing |
| **File Uploads** | `multer` + `cloudinary` | Validated multipart image parsing & CDN cloud storage |
| **Payments** | `razorpay` + Node `crypto` | Order creation, HMAC-SHA256 signature verification, refund API support |
| **Email** | `nodemailer` | Order confirmations, merchant approval emails, password/status notifications |
| **Real-Time** | `socket.io` | Authenticated user rooms for instant notification delivery |
| **Security Middleware** | `helmet`, `cors`, `express-rate-limit` | Security headers, origin control, brute-force & abuse throttling |
| **Validation** | `express-validator` (or `zod`) + custom sanitizers | Strict request validation and NoSQL/XSS sanitization |
| **Configuration** | `dotenv` | Environment variable management |
| **Dev Tooling** | `nodemon` / Node `--watch` | Local development server reload |

---

## 3. Database Deployment Notes (MongoDB)
- **MongoDB Transactions:** Multi-merchant checkout stock updates and order creation use Mongoose `ClientSession` transactions when connected to a MongoDB Replica Set (e.g., MongoDB Atlas or local replica set).
- **Resilient Fallback Strategy:** In case a developer runs a standalone local `mongod` without replica set initialization, the inventory service should either detect transaction capability or use atomic conditional `findOneAndUpdate({ _id, stock: { $gte: qty } }, { $inc: { stock: -qty } })` operations with compensating rollbacks so local standalone MongoDB setups still behave safely without crashing, while replica-set environments get full ACID transactions.

---

## 4. Environment Variables Contract (`.env.example`)

### Server (`server/.env`)
```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173

# Database
MONGO_URI=mongodb://127.0.0.1:27017/sky_store

# JWT Authentication
JWT_ACCESS_SECRET=replace_with_strong_access_secret
JWT_REFRESH_SECRET=replace_with_strong_refresh_secret
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Razorpay
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_razorpay_secret

# Nodemailer (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@example.com
SMTP_PASS=your_app_password
EMAIL_FROM=SKY STORE <no-reply@skystore.com>

# Admin Bootstrap / Seed
ADMIN_EMAIL=admin@skystore.com
ADMIN_PASSWORD=Admin@123456
```

### Client (`client/.env`)
```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
VITE_RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
```
