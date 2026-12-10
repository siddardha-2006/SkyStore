import http from 'http';
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';

import { connectDB } from './config/db.js';
import { initSocket } from './config/socket.js';
import { apiLimiter } from './middleware/rateLimiters.js';
import { sanitizeRequest } from './middleware/sanitizeMiddleware.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

import authRoutes from './routes/authRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import productRoutes from './routes/productRoutes.js';
import merchantRoutes from './routes/merchantRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import wishlistRoutes from './routes/wishlistRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import Newsletter from './models/Newsletter.js';
import Coupon from './models/Coupon.js';

dotenv.config();

export const createApp = () => {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = [
    process.env.CLIENT_URL || 'http://localhost:5173',
    'http://localhost:5173',
    'http://localhost:5174',
  ];

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());
  app.use(sanitizeRequest);
  app.use('/api', apiLimiter);

  app.get('/api/health', (req, res) => {
    res.json({ success: true, message: 'SKY STORE API is operational', timestamp: new Date().toISOString() });
  });

  app.post('/api/newsletter', async (req, res, next) => {
    try {
      const email = (req.body?.email || '').trim().toLowerCase();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ success: false, message: 'Valid email address is required' });
      }
      await Newsletter.findOneAndUpdate({ email }, { email }, { upsert: true, new: true });
      return res.status(201).json({ success: true, message: 'Subscribed to SKY STORE updates' });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/offers', async (req, res, next) => {
    try {
      const coupons = await Coupon.find({
        isActive: true,
        expiryDate: { $gt: new Date() },
      })
        .select('code description discountType discountValue minimumOrderValue maximumDiscount expiryDate')
        .sort({ createdAt: -1 })
        .limit(4);
      return res.json({ success: true, data: { offers: coupons } });
    } catch (err) {
      next(err);
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/merchants', merchantRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/wishlist', wishlistRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};

const isDirectExecution = process.argv[1] && process.argv[1].endsWith('server.js');

if (isDirectExecution) {
  const PORT = process.env.PORT || 5000;
  connectDB()
    .then(() => {
      const app = createApp();
      const server = http.createServer(app);
      initSocket(server, process.env.CLIENT_URL || 'http://localhost:5173');
      server.listen(PORT, () => {
        console.log(`SKY STORE server listening on port ${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start SKY STORE server:', err);
      process.exit(1);
    });
}
