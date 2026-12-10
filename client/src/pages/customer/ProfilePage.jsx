import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import {
  User,
  MapPin,
  Package,
  Heart,
  Star,
  Bell,
  Trash2,
  Plus,
  Upload,
  Truck,
} from 'lucide-react';
import { authAPI, orderAPI, reviewAPI } from '../../services/api';
import { setUserData, updateUserAddresses } from '../../store/slices/authSlice';
import { fetchWishlist } from '../../store/slices/wishlistSlice';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../store/slices/notificationSlice';
import { useToast } from '../../hooks/useToast';
import ProductCard from '../../components/products/ProductCard';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import RatingStars from '../../components/common/RatingStars';
import Modal from '../../components/common/Modal';
import { formatCurrency, formatDate } from '../../utils/formatters';

const TABS = [
  { id: 'orders', label: 'My Orders', icon: Package },
  { id: 'profile', label: 'Personal Info', icon: User },
  { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'reviews', label: 'My Reviews', icon: Star },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

export default function ProfilePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'orders';

  const dispatch = useDispatch();
  const toast = useToast();
  const { user } = useSelector((state) => state.auth);
  const wishlistProducts = useSelector((state) => state.wishlist.products);
  const notifications = useSelector((state) => state.notifications.items);

  const [orders, setOrders] = useState([]);
  const [myReviews, setMyReviews] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);

  const { register: regProfile, handleSubmit: handleProfileSubmit } = useForm({
    values: { name: user?.name || '', phone: user?.phone || '' },
  });
  const { register: regAddr, handleSubmit: handleAddrSubmit, reset: resetAddr } = useForm();

  const loadOrders = async () => {
    setLoadingOrders(true);
    try {
      const res = await orderAPI.getMyOrders();
      setOrders(res.data.data.orders || []);
    } catch {
      setOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'orders') loadOrders();
    if (activeTab === 'wishlist') dispatch(fetchWishlist());
    if (activeTab === 'reviews') {
      reviewAPI.getMyReviews().then((r) => setMyReviews(r.data.data.reviews || [])).catch(() => {});
    }
    if (activeTab === 'notifications') dispatch(fetchNotifications());
  }, [activeTab, dispatch]);

  const handleUpdateProfile = async (data) => {
    const fd = new FormData();
    fd.append('name', data.name);
    fd.append('phone', data.phone);
    if (data.newPassword) {
      fd.append('currentPassword', data.currentPassword || '');
      fd.append('newPassword', data.newPassword);
    }
    if (avatarFile) fd.append('profileImage', avatarFile);

    try {
      const res = await authAPI.updateProfile(fd);
      dispatch(setUserData(res.data.data.user));
      setAvatarFile(null);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  const handleAddAddress = async (data) => {
    try {
      const res = await authAPI.addAddress(data);
      dispatch(updateUserAddresses(res.data.data.addresses));
      setAddressModalOpen(false);
      resetAddr();
      toast.success('Address added');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add address');
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      const res = await authAPI.deleteAddress(id);
      dispatch(updateUserAddresses(res.data.data.addresses));
      toast.info('Address deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove address');
    }
  };

  const handleCancelOrder = async (orderId) => {
    try {
      await orderAPI.cancel(orderId, 'Cancelled by customer');
      toast.success('Order cancelled');
      loadOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to cancel order');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3">
          <div className="sky-card p-5 space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-sky-border">
              <div className="h-12 w-12 rounded-full bg-sky-blue/25 border border-sky-aqua/40 overflow-hidden flex items-center justify-center text-sky-glow font-bold text-lg shrink-0">
                {user?.profileImage?.url ? (
                  <img src={user.profileImage.url} alt="" className="h-full w-full object-cover" />
                ) : (
                  user?.name?.charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-sky-text truncate">{user?.name}</p>
                <p className="text-xs text-sky-muted truncate">{user?.email}</p>
              </div>
            </div>

            <nav className="space-y-1">
              {TABS.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSearchParams({ tab: t.id })}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? 'bg-sky-aqua/15 text-sky-glow border border-sky-aqua/30'
                        : 'text-sky-muted hover:text-sky-text hover:bg-sky-surface'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {t.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-9 space-y-6">
          {/* ORDERS TAB */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <h1 className="text-xl font-bold text-sky-text">My Orders</h1>
              {loadingOrders ? (
                <div className="sky-card p-8 text-center text-sm text-sky-muted">Loading orders...</div>
              ) : orders.length === 0 ? (
                <EmptyState
                  icon={Package}
                  title="No orders yet"
                  description="Your purchases and real-time multi-merchant delivery tracking will appear here."
                  action={
                    <Link to="/products" className="sky-btn-aqua text-xs">
                      Start Shopping
                    </Link>
                  }
                />
              ) : (
                orders.map((order) => {
                  const canCancel =
                    order.orderStatus !== 'cancelled' &&
                    !order.merchantOrders?.some((m) =>
                      ['shipped', 'delivered'].includes(m.fulfillmentStatus)
                    );

                  return (
                    <div key={order._id} className="sky-card p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-sky-border">
                        <div>
                          <span className="font-mono text-sm font-bold text-sky-glow">
                            {order.orderNumber}
                          </span>
                          <p className="text-xs text-sky-muted mt-0.5">
                            Placed on {formatDate(order.createdAt)} · {order.paymentMethod.toUpperCase()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <StatusBadge status={order.paymentStatus} />
                          <StatusBadge status={order.orderStatus} />
                          <span className="text-base font-bold text-sky-text ml-2">
                            {formatCurrency(order.totalAmount)}
                          </span>
                        </div>
                      </div>

                      {/* Multi-merchant groups */}
                      <div className="space-y-3">
                        {order.merchantOrders?.map((group, idx) => {
                          const groupItems = order.items.filter(
                            (i) =>
                              i.merchantId?.toString() ===
                              (group.merchantId?._id || group.merchantId)?.toString()
                          );
                          return (
                            <div
                              key={idx}
                              className="rounded-xl bg-sky-surface border border-sky-border p-4 space-y-3"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-sky-aqua">
                                  Store: {group.storeName}
                                </span>
                                <div className="flex items-center gap-2">
                                  {group.trackingNumber && (
                                    <span className="text-[11px] font-mono text-sky-muted inline-flex items-center gap-1">
                                      <Truck className="h-3.5 w-3.5 text-sky-aqua" />
                                      {group.carrier ? `${group.carrier}: ` : ''}
                                      {group.trackingNumber}
                                    </span>
                                  )}
                                  <StatusBadge status={group.fulfillmentStatus} />
                                </div>
                              </div>

                              <div className="space-y-2">
                                {groupItems.map((item, iIdx) => (
                                  <div key={iIdx} className="flex items-center justify-between gap-3 text-sm">
                                    <div className="flex items-center gap-3 min-w-0">
                                      <img
                                        src={item.image}
                                        alt=""
                                        className="h-11 w-11 rounded-lg object-cover border border-sky-border"
                                      />
                                      <div className="min-w-0">
                                        <p className="text-sky-text font-medium truncate">{item.name}</p>
                                        <p className="text-xs text-sky-muted">
                                          Qty {item.quantity} × {formatCurrency(item.effectivePrice)}
                                        </p>
                                      </div>
                                    </div>
                                    <span className="font-semibold text-sky-text">
                                      {formatCurrency(item.effectivePrice * item.quantity)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {canCancel && (
                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            onClick={() => handleCancelOrder(order._id)}
                            className="text-xs text-sky-error hover:underline font-medium"
                          >
                            Cancel Order
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <div className="sky-card p-6 space-y-5">
              <h1 className="text-xl font-bold text-sky-text">Personal Information & Security</h1>
              <form onSubmit={handleProfileSubmit(handleUpdateProfile)} className="space-y-4 max-w-xl">
                <div>
                  <label className="block text-xs text-sky-muted mb-1">Full Name</label>
                  <input className="sky-input" {...regProfile('name', { required: true })} />
                </div>
                <div>
                  <label className="block text-xs text-sky-muted mb-1">Phone Number</label>
                  <input className="sky-input" {...regProfile('phone', { required: true })} />
                </div>
                <div>
                  <label className="block text-xs text-sky-muted mb-1.5">Profile Photo</label>
                  <label className="sky-btn-ghost cursor-pointer text-xs w-fit">
                    <Upload className="h-4 w-4 text-sky-aqua" />
                    {avatarFile ? avatarFile.name : 'Choose new avatar'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="pt-4 border-t border-sky-border space-y-3">
                  <p className="text-xs font-semibold text-sky-glow uppercase tracking-wider">
                    Change Password (Optional)
                  </p>
                  <input
                    type="password"
                    placeholder="Current password"
                    className="sky-input"
                    {...regProfile('currentPassword')}
                  />
                  <input
                    type="password"
                    placeholder="New password (min 6 characters)"
                    className="sky-input"
                    {...regProfile('newPassword')}
                  />
                </div>

                <button type="submit" className="sky-btn-aqua">
                  Save Changes
                </button>
              </form>
            </div>
          )}

          {/* ADDRESSES TAB */}
          {activeTab === 'addresses' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h1 className="text-xl font-bold text-sky-text">Saved Delivery Addresses</h1>
                <button
                  type="button"
                  onClick={() => setAddressModalOpen(true)}
                  className="sky-btn-aqua text-xs"
                >
                  <Plus className="h-4 w-4" />
                  Add Address
                </button>
              </div>
              {!user?.addresses?.length ? (
                <EmptyState icon={MapPin} title="No saved addresses" />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {user.addresses.map((addr) => (
                    <div key={addr._id} className="sky-card p-5 flex justify-between gap-4">
                      <div>
                        <span className="text-xs font-bold uppercase text-sky-aqua">
                          {addr.label} {addr.isDefault ? '· Default' : ''}
                        </span>
                        <p className="text-sm font-bold text-sky-text mt-1">{addr.fullName}</p>
                        <p className="text-xs text-sky-muted mt-1">
                          {addr.street}, {addr.city}, {addr.state} - {addr.postalCode}
                        </p>
                        <p className="text-xs text-sky-muted mt-1">{addr.phone}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr._id)}
                        aria-label="Delete address"
                        className="text-sky-muted hover:text-sky-error h-fit"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* WISHLIST TAB */}
          {activeTab === 'wishlist' && (
            <div className="space-y-4">
              <h1 className="text-xl font-bold text-sky-text">My Wishlist</h1>
              {wishlistProducts.length === 0 ? (
                <EmptyState
                  icon={Heart}
                  title="Your wishlist is empty"
                  action={
                    <Link to="/products" className="sky-btn-aqua text-xs">
                      Explore Products
                    </Link>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {wishlistProducts.map((p) => (
                    <ProductCard key={p._id} product={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* REVIEWS TAB */}
          {activeTab === 'reviews' && (
            <div className="space-y-4">
              <h1 className="text-xl font-bold text-sky-text">My Product Reviews</h1>
              {myReviews.length === 0 ? (
                <EmptyState icon={Star} title="You haven't reviewed any purchases yet" />
              ) : (
                myReviews.map((rev) => (
                  <div key={rev._id} className="sky-card p-5 flex items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <Link
                        to={`/products/${rev.productId?.slug || rev.productId?._id}`}
                        className="text-sm font-bold text-sky-glow hover:underline"
                      >
                        {rev.productId?.name}
                      </Link>
                      <div>
                        <RatingStars rating={rev.rating} />
                      </div>
                      <p className="text-sm text-sky-text">{rev.comment}</p>
                      <p className="text-xs text-sky-muted">{formatDate(rev.createdAt)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* NOTIFICATIONS TAB */}
          {activeTab === 'notifications' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h1 className="text-xl font-bold text-sky-text">Notifications</h1>
                <button
                  type="button"
                  onClick={() => dispatch(markAllNotificationsRead())}
                  className="text-xs text-sky-aqua hover:text-sky-glow"
                >
                  Mark all as read
                </button>
              </div>
              {notifications.length === 0 ? (
                <EmptyState icon={Bell} title="No notifications yet" />
              ) : (
                <div className="sky-card divide-y divide-sky-border">
                  {notifications.map((n) => (
                    <div
                      key={n._id}
                      onClick={() => !n.isRead && dispatch(markNotificationRead(n._id))}
                      className={`p-4 cursor-pointer hover:bg-sky-surface/50 ${
                        !n.isRead ? 'bg-sky-aqua/5' : ''
                      }`}
                    >
                      <div className="flex justify-between">
                        <p className="text-sm font-semibold text-sky-text">{n.title}</p>
                        <span className="text-xs text-sky-muted">{formatDate(n.createdAt)}</span>
                      </div>
                      <p className="text-xs text-sky-muted mt-1">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={addressModalOpen}
        onClose={() => setAddressModalOpen(false)}
        title="Add New Delivery Address"
      >
        <form onSubmit={handleAddrSubmit(handleAddAddress)} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input className="sky-input" placeholder="Label (Home/Work)" defaultValue="Home" {...regAddr('label')} />
            <input className="sky-input" placeholder="Full Name *" {...regAddr('fullName', { required: true })} />
          </div>
          <input className="sky-input" placeholder="Phone *" {...regAddr('phone', { required: true })} />
          <input className="sky-input" placeholder="Street Address *" {...regAddr('street', { required: true })} />
          <div className="grid grid-cols-2 gap-3">
            <input className="sky-input" placeholder="City *" {...regAddr('city', { required: true })} />
            <input className="sky-input" placeholder="State *" {...regAddr('state', { required: true })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input className="sky-input" placeholder="Postal Code *" {...regAddr('postalCode', { required: true })} />
            <input className="sky-input" defaultValue="India" {...regAddr('country')} />
          </div>
          <button type="submit" className="sky-btn-aqua w-full">
            Save Address
          </button>
        </form>
      </Modal>
    </div>
  );
}
