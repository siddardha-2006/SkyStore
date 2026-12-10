import dotenv from 'dotenv';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Merchant from '../models/Merchant.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Coupon from '../models/Coupon.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Review from '../models/Review.js';
import PlatformSetting from '../models/PlatformSetting.js';
import Notification from '../models/Notification.js';

dotenv.config();

export const runSeed = async ({ mongoUri = null, exitOnFinish = true } = {}) => {
  await connectDB(mongoUri);

  console.log('Clearing existing SKY STORE data...');
  await Promise.all([
    User.deleteMany({}),
    Merchant.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
    Coupon.deleteMany({}),
    Order.deleteMany({}),
    Payment.deleteMany({}),
    Review.deleteMany({}),
    PlatformSetting.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  // 1. Platform Settings
  await PlatformSetting.create({
    key: 'global',
    marketplaceName: 'SKY STORE',
    defaultCommissionRate: 10,
    shippingFee: 99,
    freeShippingThreshold: 999,
    requireProductApproval: false,
    gstinRequired: false,
    supportEmail: 'support@skystore.com',
  });

  // 2. Admin & Customer Accounts
  const adminUser = await User.create({
    name: process.env.ADMIN_NAME || 'SKY STORE Admin',
    email: process.env.ADMIN_EMAIL || 'admin@skystore.com',
    phone: process.env.ADMIN_PHONE || '+919999999999',
    password: process.env.ADMIN_PASSWORD || 'Admin@123456',
    role: 'admin',
  });

  const customerUser = await User.create({
    name: 'Aarav Sharma',
    email: 'customer@skystore.com',
    phone: '+919876543210',
    password: 'Customer@123456',
    role: 'customer',
    addresses: [
      {
        label: 'Home',
        fullName: 'Aarav Sharma',
        phone: '+919876543210',
        street: '42 Indiranagar 100ft Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038',
        country: 'India',
        isDefault: true,
      },
      {
        label: 'Work',
        fullName: 'Aarav Sharma',
        phone: '+919876543210',
        street: '18 Cyber Hub Tower B',
        city: 'Gurugram',
        state: 'Haryana',
        postalCode: '122002',
        country: 'India',
        isDefault: false,
      },
    ],
  });

  // 3. Merchant Users & Stores
  const merchantConfigs = [
    {
      user: {
        name: 'Vikram Nair',
        email: 'aerotech@skystore.com',
        phone: '+919811112222',
        password: 'Merchant@123456',
        role: 'merchant',
      },
      store: {
        storeName: 'AeroTech Audio',
        storeSlug: 'aerotech-audio',
        description: 'Precision studio headphones, wireless ANC earbuds, and spatial audio gear engineered for creators.',
        logo: { url: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=300&auto=format&fit=crop', publicId: '' },
        banner: { url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200&auto=format&fit=crop', publicId: '' },
        businessAddress: { street: '14 Bandra West', city: 'Mumbai', state: 'Maharashtra', postalCode: '400050', country: 'India' },
        gstin: '27AABCA1234F1Z5',
        approvalStatus: 'approved',
        rating: 4.8,
        totalReviews: 2,
      },
    },
    {
      user: {
        name: 'Meera Iyer',
        email: 'novacore@skystore.com',
        phone: '+919822223333',
        password: 'Merchant@123456',
        role: 'merchant',
      },
      store: {
        storeName: 'NovaCore Computing',
        storeSlug: 'novacore-computing',
        description: 'High-performance ultrabooks, mechanical keyboards, 4K OLED monitors, and pro developer hardware.',
        logo: { url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=300&auto=format&fit=crop', publicId: '' },
        banner: { url: 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?w=1200&auto=format&fit=crop', publicId: '' },
        businessAddress: { street: '88 Koramangala 4th Block', city: 'Bengaluru', state: 'Karnataka', postalCode: '560034', country: 'India' },
        gstin: '29AABCN5678G1Z9',
        approvalStatus: 'approved',
        rating: 4.9,
        totalReviews: 1,
      },
    },
    {
      user: {
        name: 'Rohan Kapoor',
        email: 'lumen@skystore.com',
        phone: '+919833334444',
        password: 'Merchant@123456',
        role: 'merchant',
      },
      store: {
        storeName: 'Lumen Smart Living',
        storeSlug: 'lumen-smart-living',
        description: 'Connected home automation, Matter-ready ambient lighting, and minimalist desk power hubs.',
        logo: { url: 'https://images.unsplash.com/photo-1558002038-1055907df827?w=300&auto=format&fit=crop', publicId: '' },
        banner: { url: 'https://images.unsplash.com/photo-1558002038-1055907df827?w=1200&auto=format&fit=crop', publicId: '' },
        businessAddress: { street: '9 Jubilee Hills', city: 'Hyderabad', state: 'Telangana', postalCode: '500033', country: 'India' },
        gstin: '36AABCL9012H1Z1',
        approvalStatus: 'approved',
        rating: 4.6,
        totalReviews: 0,
      },
    },
    {
      user: {
        name: 'Ananya Verma',
        email: 'pulsewear@skystore.com',
        phone: '+919844445555',
        password: 'Merchant@123456',
        role: 'merchant',
      },
      store: {
        storeName: 'PulseWear Studio',
        storeSlug: 'pulsewear-studio',
        description: 'Next-generation fitness wearables and titanium smartwatches.',
        logo: { url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&auto=format&fit=crop', publicId: '' },
        businessAddress: { street: '21 Connaught Place', city: 'New Delhi', state: 'Delhi', postalCode: '110001', country: 'India' },
        approvalStatus: 'pending',
      },
    },
  ];

  const createdMerchants = [];
  for (const cfg of merchantConfigs) {
    const mUser = await User.create(cfg.user);
    const mStore = await Merchant.create({
      userId: mUser._id,
      ...cfg.store,
      bankDetails: {
        accountHolderName: cfg.user.name,
        accountNumberMasked: '******4821',
        ifscCode: 'HDFC0001234',
        bankName: 'HDFC Bank',
        upiId: `${cfg.store.storeSlug}@okhdfc`,
      },
    });
    createdMerchants.push({ user: mUser, merchant: mStore });
  }

  // 4. Categories
  const categoriesData = [
    {
      name: 'Audio & Acoustics',
      slug: 'audio-acoustics',
      description: 'Wireless ANC headphones, Hi-Res IEMs, and studio monitors.',
      image: { url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop', publicId: '' },
    },
    {
      name: 'Computing & Laptops',
      slug: 'computing-laptops',
      description: 'Ultrabooks, workstation laptops, and portable SSD storage.',
      image: { url: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&auto=format&fit=crop', publicId: '' },
    },
    {
      name: 'Gaming Peripherals',
      slug: 'gaming-peripherals',
      description: 'Mechanical keyboards, ultra-light wireless mice, and controllers.',
      image: { url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&auto=format&fit=crop', publicId: '' },
    },
    {
      name: 'Smart Home & IoT',
      slug: 'smart-home-iot',
      description: 'Ambient lighting, GaN charging hubs, and connected sensors.',
      image: { url: 'https://images.unsplash.com/photo-1558002038-1055907df827?w=600&auto=format&fit=crop', publicId: '' },
    },
    {
      name: 'Displays & Monitors',
      slug: 'displays-monitors',
      description: '4K OLED and ultrawide color-calibrated monitors.',
      image: { url: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600&auto=format&fit=crop', publicId: '' },
    },
    {
      name: 'Wearables & Mobile',
      slug: 'wearables-mobile',
      description: 'Smartwatches, magnetic power banks, and mobile tech.',
      image: { url: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=600&auto=format&fit=crop', publicId: '' },
    },
  ];

  const categories = await Category.insertMany(categoriesData);
  const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c._id]));

  const [aero, nova, lumen] = createdMerchants.map((m) => m.merchant);

  // 5. Products
  const productsData = [
    {
      merchantId: aero._id,
      name: 'AeroPulse Studio ANC Wireless Headphones',
      slug: 'aeropulse-studio-anc-headphones',
      description: '40mm beryllium drivers, adaptive hybrid active noise cancellation (-46dB), LDAC Hi-Res wireless audio, and 55-hour battery life with USB-C fast charging.',
      categoryId: catBySlug['audio-acoustics'],
      brand: 'AeroTech',
      images: [
        { url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900&auto=format&fit=crop', publicId: '' },
        { url: 'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=900&auto=format&fit=crop', publicId: '' },
      ],
      price: 18999,
      discountPrice: 14499,
      stock: 42,
      specifications: [
        { key: 'Driver Size', value: '40mm Beryllium Dynamic' },
        { key: 'Battery Life', value: '55 Hours (ANC On)' },
        { key: 'Connectivity', value: 'Bluetooth 5.4 / USB-C / 3.5mm' },
        { key: 'Weight', value: '248g' },
      ],
      variants: [
        { name: 'Color', options: ['Obsidian Black', 'Arctic Silver', 'Cobalt Blue'] },
      ],
      averageRating: 4.8,
      totalReviews: 1,
      soldCount: 164,
      isFeatured: true,
    },
    {
      merchantId: aero._id,
      name: 'AeroBuds Pro Spatial True Wireless Earbuds',
      slug: 'aerobuds-pro-spatial-tws',
      description: 'Dual-driver acoustic chamber with lossless spatial audio head-tracking, IPX5 sweat resistance, and Qi wireless charging case.',
      categoryId: catBySlug['audio-acoustics'],
      brand: 'AeroTech',
      images: [
        { url: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=900&auto=format&fit=crop', publicId: '' },
      ],
      price: 9999,
      discountPrice: 7499,
      stock: 68,
      specifications: [
        { key: 'Playtime', value: '8h + 28h Case' },
        { key: 'Water Resistance', value: 'IPX5' },
      ],
      variants: [{ name: 'Color', options: ['Stealth Matte', 'Glacier White'] }],
      averageRating: 4.7,
      totalReviews: 0,
      soldCount: 210,
      isFeatured: true,
    },
    {
      merchantId: aero._id,
      name: 'SonicBar Reference Desk DAC & Amp',
      slug: 'sonicbar-reference-desk-dac',
      description: 'CNC-milled aluminum desktop DAC/Headphone Amplifier supporting 32-bit/768kHz PCM and DSD512 with balanced 4.4mm output.',
      categoryId: catBySlug['audio-acoustics'],
      brand: 'AeroTech',
      images: [
        { url: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=900&auto=format&fit=crop', publicId: '' },
      ],
      price: 15999,
      discountPrice: null,
      stock: 4, // Low stock trigger
      lowStockThreshold: 5,
      specifications: [
        { key: 'DAC Chip', value: 'ESS Sabre ES9039Q2M' },
        { key: 'Output Power', value: '1800mW @ 32 Ohm' },
      ],
      variants: [{ name: 'Finish', options: ['Anodized Space Grey'] }],
      averageRating: 4.9,
      totalReviews: 0,
      soldCount: 53,
      isFeatured: false,
    },
    {
      merchantId: nova._id,
      name: 'NovaBook Air 14 OLED Creator Ultrabook',
      slug: 'novabook-air-14-oled',
      description: '14-inch 2.8K 120Hz OLED display, 16-core AI neural processor, 32GB LPDDR5X RAM, 1TB PCIe Gen4 NVMe SSD in a 1.19kg magnesium chassis.',
      categoryId: catBySlug['computing-laptops'],
      brand: 'NovaCore',
      images: [
        { url: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=900&auto=format&fit=crop', publicId: '' },
        { url: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=900&auto=format&fit=crop', publicId: '' },
      ],
      price: 114999,
      discountPrice: 99999,
      stock: 15,
      specifications: [
        { key: 'Display', value: '14" 2.8K 120Hz OLED (100% DCI-P3)' },
        { key: 'Memory', value: '32GB LPDDR5X' },
        { key: 'Storage', value: '1TB NVMe Gen4 SSD' },
        { key: 'Weight', value: '1.19 kg' },
      ],
      variants: [
        { name: 'Color', options: ['Midnight Carbon', 'Titanium Frost'] },
        { name: 'Storage', options: ['1TB SSD', '2TB SSD'] },
      ],
      averageRating: 4.9,
      totalReviews: 1,
      soldCount: 89,
      isFeatured: true,
    },
    {
      merchantId: nova._id,
      name: 'KeyForge 75% Gasket Mechanical Keyboard',
      slug: 'keyforge-75-mechanical-keyboard',
      description: 'CNC aluminum wireless tri-mode 75% mechanical keyboard with hot-swappable tactile switches, PBT keycaps, and programmable rotary encoder.',
      categoryId: catBySlug['gaming-peripherals'],
      brand: 'NovaCore',
      images: [
        { url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=900&auto=format&fit=crop', publicId: '' },
      ],
      price: 11999,
      discountPrice: 8999,
      stock: 34,
      specifications: [
        { key: 'Layout', value: '75% Compact + Aluminum Knob' },
        { key: 'Connectivity', value: '2.4GHz / Bluetooth 5.3 / USB-C' },
        { key: 'Battery', value: '4000mAh' },
      ],
      variants: [
        { name: 'Switch', options: ['Tactile Brown', 'Linear Red'] },
        { name: 'Color', options: ['Carbon Black', 'Cyber Aqua'] },
      ],
      averageRating: 4.8,
      totalReviews: 0,
      soldCount: 142,
      isFeatured: true,
    },
    {
      merchantId: nova._id,
      name: 'Vortex 32" 4K QD-OLED Pro Monitor',
      slug: 'vortex-32-4k-qd-oled-monitor',
      description: '32-inch 4K UHD 240Hz QD-OLED panel with 0.03ms response time, 90W USB-C Power Delivery hub, and factory Delta-E < 1 calibration.',
      categoryId: catBySlug['displays-monitors'],
      brand: 'NovaCore',
      images: [
        { url: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=900&auto=format&fit=crop', publicId: '' },
      ],
      price: 84999,
      discountPrice: 74999,
      stock: 9,
      specifications: [
        { key: 'Resolution', value: '3840 x 2160 (4K UHD)' },
        { key: 'Refresh Rate', value: '240Hz' },
        { key: 'Ports', value: 'HDMI 2.1 x2, DP 1.4, USB-C 90W' },
      ],
      variants: [{ name: 'Size', options: ['32 Inch'] }],
      averageRating: 4.9,
      totalReviews: 0,
      soldCount: 37,
      isFeatured: true,
    },
    {
      merchantId: nova._id,
      name: 'SwiftGlide 49g Wireless Esports Mouse',
      slug: 'swiftglide-49g-wireless-mouse',
      description: 'Ultra-lightweight 49g magnesium-composite gaming mouse with 8000Hz polling dongle and 30,000 DPI optical sensor.',
      categoryId: catBySlug['gaming-peripherals'],
      brand: 'NovaCore',
      images: [
        { url: 'https://images.unsplash.com/photo-1527814050087-3793815479db?w=900&auto=format&fit=crop', publicId: '' },
      ],
      price: 7499,
      discountPrice: 5999,
      stock: 52,
      specifications: [
        { key: 'Weight', value: '49g' },
        { key: 'Sensor', value: 'PAW3950 30K DPI' },
      ],
      variants: [{ name: 'Color', options: ['Stealth Black', 'Frost White'] }],
      averageRating: 4.7,
      totalReviews: 0,
      soldCount: 118,
      isFeatured: false,
    },
    {
      merchantId: lumen._id,
      name: 'LumenDesk 140W GaN 6-Port Power Station',
      slug: 'lumendesk-140w-gan-power-station',
      description: 'Compact desktop GaN charger featuring 4x USB-C PD 3.1 ports (up to 140W) and 2x AC outlets with real-time wattage OLED display.',
      categoryId: catBySlug['smart-home-iot'],
      brand: 'Lumen',
      images: [
        { url: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=900&auto=format&fit=crop', publicId: '' },
      ],
      price: 6999,
      discountPrice: 5299,
      stock: 64,
      specifications: [
        { key: 'Total Output', value: '140W GaN III' },
        { key: 'Display', value: 'Real-Time Power Telemetry OLED' },
      ],
      variants: [{ name: 'Color', options: ['Graphite'] }],
      averageRating: 4.6,
      totalReviews: 0,
      soldCount: 195,
      isFeatured: true,
    },
    {
      merchantId: lumen._id,
      name: 'HaloBar Matter Smart Monitor Light',
      slug: 'halobar-matter-monitor-light',
      description: 'Asymmetric glare-free desk & monitor light bar with wireless puck dimmer, Matter-over-Thread support, and 2700K–6500K CRI 97+ LEDs.',
      categoryId: catBySlug['smart-home-iot'],
      brand: 'Lumen',
      images: [
        { url: 'https://images.unsplash.com/photo-1558002038-1055907df827?w=900&auto=format&fit=crop', publicId: '' },
      ],
      price: 4999,
      discountPrice: 3999,
      stock: 3, // Low stock trigger
      lowStockThreshold: 5,
      specifications: [
        { key: 'Color Rendering', value: 'CRI 97+' },
        { key: 'Smart Protocol', value: 'Matter / Wi-Fi / Wireless Dial' },
      ],
      variants: [{ name: 'Color', options: ['Matte Black'] }],
      averageRating: 4.7,
      totalReviews: 0,
      soldCount: 84,
      isFeatured: false,
    },
    {
      merchantId: lumen._id,
      name: 'ChronoLink Titanium Smartwatch Ultra',
      slug: 'chronolink-titanium-smartwatch',
      description: 'Grade-5 titanium bezel, sapphire crystal AMOLED display, dual-band GPS, ECG & SpO2 telemetry, and 14-day battery autonomy.',
      categoryId: catBySlug['wearables-mobile'],
      brand: 'Lumen',
      images: [
        { url: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=900&auto=format&fit=crop', publicId: '' },
        { url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900&auto=format&fit=crop', publicId: '' },
      ],
      price: 24999,
      discountPrice: 19999,
      stock: 27,
      specifications: [
        { key: 'Case Material', value: 'Grade-5 Titanium' },
        { key: 'Water Resistance', value: '10 ATM / 100m' },
        { key: 'Battery', value: 'Up to 14 Days' },
      ],
      variants: [
        { name: 'Strap', options: ['Alpine Loop Black', 'Ocean Aqua', 'Titanium Link'] },
        { name: 'Size', options: ['44mm', '47mm'] },
      ],
      averageRating: 4.8,
      totalReviews: 0,
      soldCount: 132,
      isFeatured: true,
    },
  ];

  const products = await Product.insertMany(productsData);

  // 6. Coupons
  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);

  await Coupon.insertMany([
    {
      code: 'SKY10',
      description: '10% off marketplace orders above ₹1,500 (max discount ₹2,000)',
      discountType: 'percentage',
      discountValue: 10,
      minimumOrderValue: 1500,
      maximumDiscount: 2000,
      expiryDate: nextYear,
      usageLimit: 500,
    },
    {
      code: 'WELCOME500',
      description: 'Flat ₹500 instant discount on orders ₹3,000+',
      discountType: 'fixed',
      discountValue: 500,
      minimumOrderValue: 3000,
      expiryDate: nextYear,
      usageLimit: 300,
    },
    {
      code: 'TECH20',
      description: '20% off flagship hardware above ₹10,000 (max ₹3,500)',
      discountType: 'percentage',
      discountValue: 20,
      minimumOrderValue: 10000,
      maximumDiscount: 3500,
      expiryDate: nextYear,
      usageLimit: 200,
    },
  ]);

  // 7. Sample Completed Multi-Merchant Order + Verified Reviews
  const headphones = products[0];
  const laptop = products[3];

  const sampleOrder = await Order.create({
    orderNumber: 'SKY-2026-8F4A12',
    customerId: customerUser._id,
    items: [
      {
        productId: headphones._id,
        merchantId: aero._id,
        name: headphones.name,
        image: headphones.images[0].url,
        quantity: 1,
        price: headphones.price,
        discountPrice: headphones.discountPrice,
        effectivePrice: 14499,
        selectedVariants: { Color: 'Obsidian Black' },
        fulfillmentStatus: 'delivered',
      },
      {
        productId: laptop._id,
        merchantId: nova._id,
        name: laptop.name,
        image: laptop.images[0].url,
        quantity: 1,
        price: laptop.price,
        discountPrice: laptop.discountPrice,
        effectivePrice: 99999,
        selectedVariants: { Color: 'Midnight Carbon', Storage: '1TB SSD' },
        fulfillmentStatus: 'delivered',
      },
    ],
    merchantOrders: [
      {
        merchantId: aero._id,
        storeName: aero.storeName,
        subtotal: 14499,
        commissionRate: 10,
        commissionAmount: 1449.9,
        netMerchantAmount: 13049.1,
        fulfillmentStatus: 'delivered',
        carrier: 'BlueDart Express',
        trackingNumber: 'BD998123401IN',
        statusHistory: [
          { status: 'pending', note: 'Order created', updatedBy: customerUser._id },
          { status: 'delivered', note: 'Delivered to customer', updatedBy: adminUser._id },
        ],
      },
      {
        merchantId: nova._id,
        storeName: nova.storeName,
        subtotal: 99999,
        commissionRate: 10,
        commissionAmount: 9999.9,
        netMerchantAmount: 89999.1,
        fulfillmentStatus: 'delivered',
        carrier: 'Delhivery Air',
        trackingNumber: 'DLV774129901',
        statusHistory: [
          { status: 'pending', note: 'Order created', updatedBy: customerUser._id },
          { status: 'delivered', note: 'Delivered to customer', updatedBy: adminUser._id },
        ],
      },
    ],
    shippingAddress: customerUser.addresses[0],
    subtotal: 114498,
    shippingCharge: 0,
    discount: 0,
    totalAmount: 114498,
    paymentStatus: 'paid',
    paymentMethod: 'razorpay',
    orderStatus: 'delivered',
    stockDeducted: true,
  });

  await Payment.create({
    orderId: sampleOrder._id,
    customerId: customerUser._id,
    amount: 114498,
    currency: 'INR',
    paymentGateway: 'razorpay',
    gatewayOrderId: 'order_seed_8F4A12',
    gatewayPaymentId: 'pay_seed_8F4A12',
    paymentStatus: 'captured',
  });

  await Merchant.findByIdAndUpdate(aero._id, { totalSales: 14499 });
  await Merchant.findByIdAndUpdate(nova._id, { totalSales: 99999 });

  await Review.insertMany([
    {
      productId: headphones._id,
      merchantId: aero._id,
      customerId: customerUser._id,
      orderId: sampleOrder._id,
      rating: 5,
      comment: 'Incredible noise cancellation and studio clarity. Battery easily lasts a full work week.',
    },
    {
      productId: laptop._id,
      merchantId: nova._id,
      customerId: customerUser._id,
      orderId: sampleOrder._id,
      rating: 5,
      comment: 'The 2.8K OLED panel is razor sharp and build quality feels solid without adding weight.',
    },
  ]);

  await Notification.create({
    userId: adminUser._id,
    title: 'Pending Merchant Application',
    message: 'PulseWear Studio applied for a merchant account and awaits your review.',
    type: 'merchant',
    link: '/admin/approvals',
  });

  console.log('SKY STORE seed complete!');
  console.log('Demo credentials:');
  console.log('  Admin:    admin@skystore.com / Admin@123456');
  console.log('  Customer: customer@skystore.com / Customer@123456');
  console.log('  Merchant: aerotech@skystore.com / Merchant@123456 (Approved)');
  console.log('  Merchant: novacore@skystore.com / Merchant@123456 (Approved)');
  console.log('  Merchant: pulsewear@skystore.com / Merchant@123456 (Pending Approval)');

  if (exitOnFinish) process.exit(0);
};

const isDirectExecution = process.argv[1] && process.argv[1].endsWith('seed.js');
if (isDirectExecution) {
  runSeed({ exitOnFinish: true }).catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}
