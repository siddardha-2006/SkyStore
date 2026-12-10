import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import { createApp } from '../server.js';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Category from '../models/Category.js';
import Coupon from '../models/Coupon.js';
import PlatformSetting from '../models/PlatformSetting.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Product from '../models/Product.js';

let mongoServer;
let server;
let baseUrl;

const api = async (path, { method = 'GET', token, body } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  return { status: res.status, json };
};

describe('SKY STORE Full-Stack Marketplace Workflows', () => {
  let adminToken;
  let customerToken;
  let nonBuyerToken;
  let merchantAToken;
  let merchantBToken;
  let merchantAId;
  let merchantBId;
  let categoryId;
  let productAId;
  let productBId;
  let multiOrderId;

  before(async () => {
    process.env.JWT_ACCESS_SECRET = 'test_access_secret_123';
    process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_123';
    process.env.RAZORPAY_KEY_SECRET = 'test_rzp_secret_123';

    mongoServer = await MongoMemoryServer.create();
    await connectDB(mongoServer.getUri());

    await PlatformSetting.create({
      key: 'global',
      defaultCommissionRate: 10,
      shippingFee: 99,
      freeShippingThreshold: 999,
    });

    await User.create({
      name: 'Platform Admin',
      email: 'admin@test.com',
      phone: '9999999999',
      password: 'Password@123',
      role: 'admin',
    });

    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api`;
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
    if (server) await new Promise((resolve) => server.close(resolve));
  });

  it('1. Admin login, category creation, and coupon setup', async () => {
    const login = await api('/auth/login', {
      method: 'POST',
      body: { email: 'admin@test.com', password: 'Password@123' },
    });
    assert.equal(login.status, 200);
    adminToken = login.json.data.accessToken;

    const cat = await api('/categories', {
      method: 'POST',
      token: adminToken,
      body: { name: 'Audio Hardware', description: 'Headphones & DACs' },
    });
    assert.equal(cat.status, 201);
    categoryId = cat.json.data.category._id;

    const future = new Date(Date.now() + 86400000 * 30).toISOString();
    const coupon = await api('/admin/coupons', {
      method: 'POST',
      token: adminToken,
      body: {
        code: 'SKY10',
        discountType: 'percentage',
        discountValue: 10,
        minimumOrderValue: 500,
        maximumDiscount: 1000,
        expiryDate: future,
        usageLimit: 50,
      },
    });
    assert.equal(coupon.status, 201);
  });

  it('2. Merchant registration, pending approval gate, and Admin approval', async () => {
    const regA = await api('/merchants/register', {
      method: 'POST',
      body: {
        name: 'Merchant One',
        email: 'm1@test.com',
        phone: '9811111111',
        password: 'Password@123',
        storeName: 'Store Alpha',
        street: '10 MG Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
      },
    });
    assert.equal(regA.status, 201);
    merchantAToken = regA.json.data.accessToken;
    merchantAId = regA.json.data.merchant._id;
    assert.equal(regA.json.data.merchant.approvalStatus, 'pending');

    // Pending merchant MUST be blocked from creating products
    const blockedProd = await api('/products', {
      method: 'POST',
      token: merchantAToken,
      body: {
        name: 'Blocked Speaker',
        description: 'Should fail while pending',
        categoryId,
        price: 5000,
        stock: 10,
        imageUrls: ['https://example.com/p1.jpg'],
      },
    });
    assert.equal(blockedProd.status, 403);

    // Register Merchant B
    const regB = await api('/merchants/register', {
      method: 'POST',
      body: {
        name: 'Merchant Two',
        email: 'm2@test.com',
        phone: '9822222222',
        password: 'Password@123',
        storeName: 'Store Beta',
        street: '20 Park Street',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400001',
      },
    });
    assert.equal(regB.status, 201);
    merchantBToken = regB.json.data.accessToken;
    merchantBId = regB.json.data.merchant._id;

    // Admin approves both merchants
    const appA = await api(`/admin/merchants/${merchantAId}/approve`, {
      method: 'PUT',
      token: adminToken,
    });
    const appB = await api(`/admin/merchants/${merchantBId}/approve`, {
      method: 'PUT',
      token: adminToken,
    });
    assert.equal(appA.status, 200);
    assert.equal(appB.status, 200);

    // Verify audit log created
    const logs = await api('/admin/audit-logs', { token: adminToken });
    assert.ok(logs.json.data.logs.some((l) => l.action === 'MERCHANT_APPROVED'));
  });

  it('3. Approved merchants create products and ownership isolation is enforced', async () => {
    const pA = await api('/products', {
      method: 'POST',
      token: merchantAToken,
      body: {
        name: 'Alpha Studio Headphones',
        description: 'Hi-Res studio monitors',
        categoryId,
        brand: 'Alpha',
        price: 2000,
        discountPrice: 1500,
        stock: 5,
        imageUrls: ['https://example.com/alpha.jpg'],
      },
    });
    assert.equal(pA.status, 201);
    productAId = pA.json.data.product._id;

    const pB = await api('/products', {
      method: 'POST',
      token: merchantBToken,
      body: {
        name: 'Beta Mechanical Keyboard',
        description: '75% tactile wireless keyboard',
        categoryId,
        brand: 'Beta',
        price: 3000,
        stock: 4,
        imageUrls: ['https://example.com/beta.jpg'],
      },
    });
    assert.equal(pB.status, 201);
    productBId = pB.json.data.product._id;

    // Merchant B cannot edit Merchant A's product
    const forbiddenEdit = await api(`/products/${productAId}`, {
      method: 'PUT',
      token: merchantBToken,
      body: { price: 1 },
    });
    assert.equal(forbiddenEdit.status, 403);
  });

  it('4. Customer registration, search, wishlist, cart, coupon, and stock checks', async () => {
    const regC = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Buyer One',
        email: 'buyer1@test.com',
        phone: '9876543210',
        password: 'Password@123',
      },
    });
    assert.equal(regC.status, 201);
    customerToken = regC.json.data.accessToken;

    const regNonBuyer = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Non Buyer',
        email: 'nonbuyer@test.com',
        phone: '9876543211',
        password: 'Password@123',
      },
    });
    nonBuyerToken = regNonBuyer.json.data.accessToken;

    const searchRes = await api('/products/search?q=Alpha');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.json.data.suggestions.length, 1);

    await api('/wishlist/add', { method: 'POST', token: customerToken, body: { productId: productAId } });

    // Exceeding stock must fail
    const overStock = await api('/cart/add', {
      method: 'POST',
      token: customerToken,
      body: { productId: productAId, quantity: 99 },
    });
    assert.equal(overStock.status, 400);

    // Add 2 of Product A (2 * 1500 = 3000) and 1 of Product B (3000) => subtotal 6000
    await api('/cart/add', {
      method: 'POST',
      token: customerToken,
      body: { productId: productAId, quantity: 2 },
    });
    const cartAddB = await api('/cart/add', {
      method: 'POST',
      token: customerToken,
      body: { productId: productBId, quantity: 1 },
    });
    assert.equal(cartAddB.status, 200);
    assert.equal(cartAddB.json.data.subtotal, 6000);

    // Apply SKY10 (10% of 6000 = 600; free shipping >= 999 -> total 5400)
    const couponRes = await api('/cart/apply-coupon', {
      method: 'POST',
      token: customerToken,
      body: { code: 'SKY10' },
    });
    assert.equal(couponRes.status, 200);
    assert.equal(couponRes.json.data.discount, 600);
    assert.equal(couponRes.json.data.totalAmount, 5400);
  });

  it('5. Multi-merchant COD checkout splits order, deducts stock, calculates commissions', async () => {
    const orderRes = await api('/orders', {
      method: 'POST',
      token: customerToken,
      body: {
        paymentMethod: 'cod',
        shippingAddress: {
          fullName: 'Buyer One',
          phone: '9876543210',
          street: '12 Residency Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560025',
        },
      },
    });
    assert.equal(orderRes.status, 201);
    const order = orderRes.json.data.order;
    multiOrderId = order._id;

    assert.equal(order.subtotal, 6000);
    assert.equal(order.discount, 600);
    assert.equal(order.totalAmount, 5400);
    assert.equal(order.merchantOrders.length, 2);

    const groupA = order.merchantOrders.find((m) => m.merchantId === merchantAId);
    assert.equal(groupA.subtotal, 3000);
    assert.equal(groupA.commissionAmount, 300);
    assert.equal(groupA.netMerchantAmount, 2700);

    // Stock reduced safely (Product A: 5 -> 3, Product B: 4 -> 3)
    const pAAfter = await Product.findById(productAId);
    const pBAfter = await Product.findById(productBId);
    assert.equal(pAAfter.stock, 3);
    assert.equal(pBAfter.stock, 3);
  });

  it('6. Merchant scoping, fulfillment status updates, and Razorpay HMAC verification', async () => {
    // Merchant A sees only Merchant A's items
    const mAOrders = await api('/merchants/orders', { token: merchantAToken });
    assert.equal(mAOrders.status, 200);
    assert.equal(mAOrders.json.data.orders.length, 1);
    assert.equal(mAOrders.json.data.orders[0].items.length, 1);
    assert.equal(mAOrders.json.data.orders[0].items[0].productId, productAId);

    // Both merchants deliver their slices -> parent order becomes delivered
    await api(`/orders/${multiOrderId}/status`, {
      method: 'PUT',
      token: merchantAToken,
      body: { status: 'delivered', trackingNumber: 'TRK-A1' },
    });
    const afterB = await api(`/orders/${multiOrderId}/status`, {
      method: 'PUT',
      token: merchantBToken,
      body: { status: 'delivered', trackingNumber: 'TRK-B1' },
    });
    assert.equal(afterB.json.data.order.orderStatus, 'delivered');
    assert.equal(afterB.json.data.order.paymentStatus, 'paid');

    // Razorpay HMAC verification test on a pending Razorpay order
    const rzpOrderRecord = await Order.create({
      orderNumber: 'SKY-2026-RZP1',
      customerId: (await User.findOne({ email: 'buyer1@test.com' }))._id,
      items: [
        {
          productId: productAId,
          merchantId: merchantAId,
          name: 'Alpha Studio Headphones',
          quantity: 1,
          price: 2000,
          discountPrice: 1500,
          effectivePrice: 1500,
        },
      ],
      merchantOrders: [
        {
          merchantId: merchantAId,
          storeName: 'Store Alpha',
          subtotal: 1500,
          commissionRate: 10,
          commissionAmount: 150,
          netMerchantAmount: 1350,
        },
      ],
      shippingAddress: {
        fullName: 'Buyer One',
        phone: '9876543210',
        street: '12 Residency Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560025',
      },
      subtotal: 1500,
      totalAmount: 1500,
      paymentMethod: 'razorpay',
      paymentStatus: 'pending',
    });

    await Payment.create({
      orderId: rzpOrderRecord._id,
      customerId: rzpOrderRecord.customerId,
      amount: 1500,
      paymentGateway: 'razorpay',
      gatewayOrderId: 'order_rzp_mock_1',
    });

    // Wrong signature fails without touching stock
    const badVerify = await api('/payments/razorpay/verify', {
      method: 'POST',
      token: customerToken,
      body: {
        orderId: rzpOrderRecord._id,
        razorpay_order_id: 'order_rzp_mock_1',
        razorpay_payment_id: 'pay_mock_1',
        razorpay_signature: 'invalid_sig',
      },
    });
    assert.equal(badVerify.status, 400);
    assert.equal((await Product.findById(productAId)).stock, 3);

    // Valid HMAC signature succeeds & deducts stock (3 -> 2)
    const validSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update('order_rzp_mock_1|pay_mock_1')
      .digest('hex');

    const goodVerify = await api('/payments/razorpay/verify', {
      method: 'POST',
      token: customerToken,
      body: {
        orderId: rzpOrderRecord._id,
        razorpay_order_id: 'order_rzp_mock_1',
        razorpay_payment_id: 'pay_mock_1',
        razorpay_signature: validSig,
      },
    });
    assert.equal(goodVerify.status, 200);
    assert.equal(goodVerify.json.data.order.paymentStatus, 'paid');
    assert.equal((await Product.findById(productAId)).stock, 2);
  });

  it('7. Verified-purchase review gating & Admin analytics check', async () => {
    // Non-buyer cannot submit review
    const blockedRev = await api('/reviews', {
      method: 'POST',
      token: nonBuyerToken,
      body: { productId: productAId, rating: 1, comment: 'Never bought it' },
    });
    assert.equal(blockedRev.status, 403);

    // Verified buyer succeeds & updates product rating
    const validRev = await api('/reviews', {
      method: 'POST',
      token: customerToken,
      body: { productId: productAId, rating: 5, comment: 'Great studio clarity!' },
    });
    assert.equal(validRev.status, 201);
    const updatedProduct = await Product.findById(productAId);
    assert.equal(updatedProduct.averageRating, 5);
    assert.equal(updatedProduct.totalReviews, 1);

    // Admin dashboard & analytics reflect live DB totals
    const adminDash = await api('/admin/dashboard', { token: adminToken });
    assert.equal(adminDash.status, 200);
    assert.equal(adminDash.json.data.stats.totalOrders, 2);
    assert.equal(adminDash.json.data.stats.gmv, 6900);
    assert.equal(adminDash.json.data.stats.platformRevenue, 750);
  });
});
