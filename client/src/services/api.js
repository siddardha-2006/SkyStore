import axiosClient from './axiosClient';

export const authAPI = {
  register: (data) => axiosClient.post('/auth/register', data),
  login: (data) => axiosClient.post('/auth/login', data),
  logout: (data) => axiosClient.post('/auth/logout', data),
  me: () => axiosClient.get('/auth/me'),
  updateProfile: (formData) => axiosClient.put('/auth/profile', formData),
  addAddress: (data) => axiosClient.post('/auth/addresses', data),
  updateAddress: (id, data) => axiosClient.put(`/auth/addresses/${id}`, data),
  deleteAddress: (id) => axiosClient.delete(`/auth/addresses/${id}`),
};

export const categoryAPI = {
  getAll: (params) => axiosClient.get('/categories', { params }),
  create: (formData) => axiosClient.post('/categories', formData),
  update: (id, formData) => axiosClient.put(`/categories/${id}`, formData),
  remove: (id) => axiosClient.delete(`/categories/${id}`),
};

export const productAPI = {
  getAll: (params) => axiosClient.get('/products', { params }),
  search: (q) => axiosClient.get('/products/search', { params: { q } }),
  getById: (id) => axiosClient.get(`/products/${id}`),
  getMerchantOwn: (params) => axiosClient.get('/products/merchant/me', { params }),
  create: (formData) => axiosClient.post('/products', formData),
  update: (id, formData) => axiosClient.put(`/products/${id}`, formData),
  remove: (id, permanent = false) =>
    axiosClient.delete(`/products/${id}`, { params: { permanent } }),
};

export const merchantAPI = {
  register: (formData) => axiosClient.post('/merchants/register', formData),
  getPublic: (params) => axiosClient.get('/merchants', { params }),
  getStorefront: (id, params) => axiosClient.get(`/merchants/${id}`, { params }),
  updateProfile: (formData) => axiosClient.put('/merchants/profile', formData),
  getDashboard: () => axiosClient.get('/merchants/dashboard'),
  getOrders: (params) => axiosClient.get('/merchants/orders', { params }),
  getAnalytics: () => axiosClient.get('/merchants/analytics'),
};

export const cartAPI = {
  get: () => axiosClient.get('/cart'),
  add: (data) => axiosClient.post('/cart/add', data),
  update: (data) => axiosClient.put('/cart/update', data),
  remove: (productId) => axiosClient.delete(`/cart/remove/${productId}`),
  applyCoupon: (code) => axiosClient.post('/cart/apply-coupon', { code }),
  removeCoupon: () => axiosClient.delete('/cart/remove-coupon'),
};

export const wishlistAPI = {
  get: () => axiosClient.get('/wishlist'),
  add: (productId) => axiosClient.post('/wishlist/add', { productId }),
  remove: (productId) => axiosClient.delete(`/wishlist/remove/${productId}`),
};

export const orderAPI = {
  create: (data) => axiosClient.post('/orders', data),
  getMyOrders: () => axiosClient.get('/orders/my-orders'),
  getById: (id) => axiosClient.get(`/orders/${id}`),
  cancel: (id, reason) => axiosClient.put(`/orders/${id}/cancel`, { reason }),
  updateStatus: (id, data) => axiosClient.put(`/orders/${id}/status`, data),
};

export const paymentAPI = {
  verifyRazorpay: (data) => axiosClient.post('/payments/razorpay/verify', data),
  reportFailure: (data) => axiosClient.post('/payments/razorpay/failure', data),
};

export const reviewAPI = {
  getForProduct: (productId) => axiosClient.get(`/reviews/${productId}`),
  getMyReviews: () => axiosClient.get('/reviews/my-reviews'),
  create: (formData) => axiosClient.post('/reviews', formData),
  update: (id, data) => axiosClient.put(`/reviews/${id}`, data),
  remove: (id) => axiosClient.delete(`/reviews/${id}`),
};

export const notificationAPI = {
  getAll: () => axiosClient.get('/notifications'),
  markRead: (id) => axiosClient.put(`/notifications/${id}/read`),
  markAllRead: () => axiosClient.put('/notifications/read-all'),
};

export const adminAPI = {
  getDashboard: () => axiosClient.get('/admin/dashboard'),
  getUsers: (params) => axiosClient.get('/admin/users', { params }),
  toggleUserStatus: (id) => axiosClient.put(`/admin/users/${id}/toggle-status`),
  getMerchants: (params) => axiosClient.get('/admin/merchants', { params }),
  approveMerchant: (id) => axiosClient.put(`/admin/merchants/${id}/approve`),
  rejectMerchant: (id, reason) => axiosClient.put(`/admin/merchants/${id}/reject`, { reason }),
  suspendMerchant: (id) => axiosClient.put(`/admin/merchants/${id}/suspend`),
  updateMerchantCommission: (id, commissionRate) =>
    axiosClient.put(`/admin/merchants/${id}/commission`, { commissionRate }),
  getProducts: (params) => axiosClient.get('/admin/products', { params }),
  moderateProduct: (id, data) => axiosClient.put(`/admin/products/${id}/status`, data),
  getOrders: (params) => axiosClient.get('/admin/orders', { params }),
  getCoupons: () => axiosClient.get('/admin/coupons'),
  createCoupon: (data) => axiosClient.post('/admin/coupons', data),
  updateCoupon: (id, data) => axiosClient.put(`/admin/coupons/${id}`, data),
  deleteCoupon: (id) => axiosClient.delete(`/admin/coupons/${id}`),
  getTransactions: () => axiosClient.get('/admin/transactions'),
  getAnalytics: () => axiosClient.get('/admin/analytics'),
  getSettings: () => axiosClient.get('/admin/settings'),
  updateSettings: (data) => axiosClient.put('/admin/settings', data),
  getAuditLogs: () => axiosClient.get('/admin/audit-logs'),
};

export const publicAPI = {
  subscribeNewsletter: (email) => axiosClient.post('/newsletter', { email }),
  getActiveOffers: () => axiosClient.get('/offers'),
};
