import { Routes, Route, Navigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  FolderTree,
  ShoppingBag,
  Boxes,
  MessageSquare,
  BarChart3,
  Wallet,
  Settings,
  Bell,
  User,
  Users,
  Store,
  Clock,
  Tag,
  CreditCard,
  ShieldCheck,
} from 'lucide-react';

import MainLayout from '../layouts/MainLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import { ProtectedRoute } from './ProtectedRoute';

import HomePage from '../pages/customer/HomePage';
import ProductListingPage from '../pages/customer/ProductListingPage';
import ProductDetailsPage from '../pages/customer/ProductDetailsPage';
import CartPage from '../pages/customer/CartPage';
import CheckoutPage from '../pages/customer/CheckoutPage';
import OrderSuccessPage from '../pages/customer/OrderSuccessPage';
import ProfilePage from '../pages/customer/ProfilePage';
import MerchantStorePage from '../pages/customer/MerchantStorePage';

import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import MerchantRegisterPage from '../pages/auth/MerchantRegisterPage';

import MerchantOverview from '../pages/merchant/MerchantOverview';
import MerchantProducts from '../pages/merchant/MerchantProducts';
import MerchantProductForm from '../pages/merchant/MerchantProductForm';
import MerchantOrders from '../pages/merchant/MerchantOrders';
import MerchantInventory from '../pages/merchant/MerchantInventory';
import {
  MerchantCategories,
  MerchantReviews,
  MerchantAnalytics,
  MerchantPayouts,
  MerchantSettings,
  MerchantNotifications,
  MerchantProfile,
} from '../pages/merchant/MerchantSections';

import AdminOverview from '../pages/admin/AdminOverview';
import { AdminCustomers, AdminMerchants } from '../pages/admin/AdminUsersMerchants';
import { AdminProducts, AdminCategories, AdminOrders } from '../pages/admin/AdminCatalogOrders';
import { AdminCoupons, AdminTransactions, AdminSettings } from '../pages/admin/AdminFinanceSettings';

const MERCHANT_NAV = [
  { to: '/merchant', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/merchant/products', label: 'My Products', icon: Package, end: true },
  { to: '/merchant/products/new', label: 'Add Product', icon: PlusCircle },
  { to: '/merchant/categories', label: 'Categories', icon: FolderTree },
  { to: '/merchant/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/merchant/inventory', label: 'Inventory', icon: Boxes },
  { to: '/merchant/reviews', label: 'Customers & Reviews', icon: MessageSquare },
  { to: '/merchant/analytics', label: 'Sales Analytics', icon: BarChart3 },
  { to: '/merchant/payouts', label: 'Revenue & Payouts', icon: Wallet },
  { to: '/merchant/settings', label: 'Store Settings', icon: Settings },
  { to: '/merchant/notifications', label: 'Notifications', icon: Bell },
  { to: '/merchant/profile', label: 'Profile', icon: User },
];

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview & Reports', icon: LayoutDashboard, end: true },
  { to: '/admin/approvals', label: 'Merchant Approvals', icon: Clock },
  { to: '/admin/merchants', label: 'Merchants & Commission', icon: Store },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/orders', label: 'Orders & Disputes', icon: ShoppingBag },
  { to: '/admin/coupons', label: 'Coupons', icon: Tag },
  { to: '/admin/transactions', label: 'Transactions', icon: CreditCard },
  { to: '/admin/settings', label: 'Settings & Audit Logs', icon: ShieldCheck },
];

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public & Customer Marketplace Routes */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<ProductListingPage />} />
        <Route path="/products/:id" element={<ProductDetailsPage />} />
        <Route path="/store/:id" element={<MerchantStorePage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/merchant/register" element={<MerchantRegisterPage />} />

        <Route element={<ProtectedRoute allowedRoles={['customer', 'merchant', 'admin']} />}>
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order-success/:orderId" element={<OrderSuccessPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
      </Route>

      {/* Merchant Dashboard Routes */}
      <Route element={<ProtectedRoute allowedRoles={['merchant']} />}>
        <Route
          path="/merchant"
          element={
            <DashboardLayout
              title="Merchant Console"
              subtitle="SKY STORE Seller"
              navItems={MERCHANT_NAV}
            />
          }
        >
          <Route index element={<MerchantOverview />} />
          <Route path="products" element={<MerchantProducts />} />
          <Route path="products/new" element={<MerchantProductForm />} />
          <Route path="products/:id/edit" element={<MerchantProductForm />} />
          <Route path="categories" element={<MerchantCategories />} />
          <Route path="orders" element={<MerchantOrders />} />
          <Route path="inventory" element={<MerchantInventory />} />
          <Route path="reviews" element={<MerchantReviews />} />
          <Route path="analytics" element={<MerchantAnalytics />} />
          <Route path="payouts" element={<MerchantPayouts />} />
          <Route path="settings" element={<MerchantSettings />} />
          <Route path="notifications" element={<MerchantNotifications />} />
          <Route path="profile" element={<MerchantProfile />} />
        </Route>
      </Route>

      {/* Admin Dashboard Routes */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route
          path="/admin"
          element={
            <DashboardLayout
              title="Admin Console"
              subtitle="SKY STORE Governance"
              navItems={ADMIN_NAV}
            />
          }
        >
          <Route index element={<AdminOverview />} />
          <Route path="approvals" element={<AdminMerchants pendingOnly />} />
          <Route path="merchants" element={<AdminMerchants />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="coupons" element={<AdminCoupons />} />
          <Route path="transactions" element={<AdminTransactions />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
