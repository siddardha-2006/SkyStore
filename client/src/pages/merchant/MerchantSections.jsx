import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Plus, Upload, MessageSquare, Bell, CheckCheck } from 'lucide-react';
import { authAPI, categoryAPI, merchantAPI, reviewAPI } from '../../services/api';
import { setMerchantData, setUserData } from '../../store/slices/authSlice';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../store/slices/notificationSlice';
import { useToast } from '../../hooks/useToast';
import RatingStars from '../../components/common/RatingStars';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency, formatDate } from '../../utils/formatters';

const CHART_COLORS = ['#0F766E', '#141413', '#B45309', '#0D9488', '#15803D', '#DC2626'];

export function MerchantCategories() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const toast = useToast();

  const load = () => {
    categoryAPI.getAll().then((res) => setCategories(res.data.data.categories || []));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('name', name);
      fd.append('description', description);
      await categoryAPI.create(fd);
      toast.success('Category created');
      setName('');
      setDescription('');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create category');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-sky-text">Product Categories</h1>
        <p className="text-xs text-sky-muted">Browse existing categories or propose a new store category</p>
      </div>

      <form onSubmit={handleCreate} className="sky-card p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div>
          <label className="block text-xs text-sky-muted mb-1">Category Name</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="sky-input" placeholder="Audio Interfaces" />
        </div>
        <div>
          <label className="block text-xs text-sky-muted mb-1">Description</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} className="sky-input" placeholder="Short description" />
        </div>
        <button type="submit" className="sky-btn-aqua">
          <Plus className="h-4 w-4" />
          Add Category
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((c) => (
          <div key={c._id} className="sky-card p-4">
            <h3 className="text-sm font-bold text-sky-text">{c.name}</h3>
            <p className="text-xs text-sky-muted mt-1">{c.description || 'Active marketplace category'}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MerchantReviews() {
  const [reviews, setReviews] = useState([]);
  const [replyDrafts, setReplyDrafts] = useState({});
  const toast = useToast();

  const load = () => {
    merchantAPI.getAnalytics().then((res) => setReviews(res.data.data.reviews || []));
  };

  useEffect(() => {
    load();
  }, []);

  const submitReply = async (reviewId) => {
    const reply = (replyDrafts[reviewId] || '').trim();
    if (!reply) return;
    try {
      await reviewAPI.update(reviewId, { merchantReply: reply });
      toast.success('Reply posted');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reply');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-sky-text">Customers & Reviews</h1>
        <p className="text-xs text-sky-muted">Respond to verified customer reviews on your products</p>
      </div>

      {reviews.length === 0 ? (
        <EmptyState icon={MessageSquare} title="No customer reviews yet" />
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <div key={rev._id} className="sky-card p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-sky-text">{rev.customerId?.name}</p>
                  <p className="text-xs text-sky-aqua">{rev.productId?.name}</p>
                </div>
                <RatingStars rating={rev.rating} />
              </div>
              <p className="text-sm text-sky-text/90">{rev.comment}</p>
              {rev.merchantReply?.comment ? (
                <div className="rounded-lg bg-sky-surface border border-sky-border p-3 text-xs">
                  <span className="font-semibold text-sky-glow">Your Reply: </span>
                  <span className="text-sky-muted">{rev.merchantReply.comment}</span>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    className="sky-input text-xs py-2"
                    placeholder="Write a helpful merchant reply..."
                    value={replyDrafts[rev._id] || ''}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [rev._id]: e.target.value }))
                    }
                  />
                  <button
                    type="button"
                    onClick={() => submitReply(rev._id)}
                    className="sky-btn-aqua py-2 px-4 text-xs shrink-0"
                  >
                    Reply
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function MerchantAnalytics() {
  const [data, setData] = useState(null);

  useEffect(() => {
    merchantAPI.getAnalytics().then((res) => setData(res.data.data));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-sky-text">Sales Analytics</h1>
        <p className="text-xs text-sky-muted">Daily revenue telemetry, order distribution, and category performance</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="sky-card p-5">
          <h2 className="text-base font-bold text-sky-text mb-4">Daily Revenue & Commission</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.dailySeries || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E2DA" />
                <XAxis dataKey="date" stroke="#6B6A65" fontSize={11} />
                <YAxis stroke="#6B6A65" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E6E2DA', color: '#141413' }} />
                <Bar dataKey="net" name="Net Payout (₹)" fill="#0F766E" radius={[4, 4, 0, 0]} />
                <Bar dataKey="commission" name="Commission (₹)" fill="#141413" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="sky-card p-5">
          <h2 className="text-base font-bold text-sky-text mb-4">Order Status Breakdown</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={(data?.statusDistribution || []).filter((d) => d.count > 0)}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  outerRadius={95}
                  label
                >
                  {(data?.statusDistribution || []).map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E6E2DA', color: '#141413' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MerchantPayouts() {
  const [payouts, setPayouts] = useState([]);

  useEffect(() => {
    merchantAPI.getAnalytics().then((res) => setPayouts(res.data.data.payoutHistory || []));
  }, []);

  const totalGross = payouts.reduce((s, p) => s + p.grossAmount, 0);
  const totalCommission = payouts.reduce((s, p) => s + p.commissionAmount, 0);
  const totalNet = payouts.reduce((s, p) => s + p.netAmount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-sky-text">Revenue & Payouts</h1>
        <p className="text-xs text-sky-muted">Detailed marketplace commission deductions and net store settlements</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sky-card p-5">
          <p className="text-xs text-sky-muted">Gross Order Volume</p>
          <p className="text-2xl font-bold text-sky-text mt-1">{formatCurrency(totalGross)}</p>
        </div>
        <div className="sky-card p-5">
          <p className="text-xs text-sky-muted">Platform Commission Deducted</p>
          <p className="text-2xl font-bold text-sky-error mt-1">-{formatCurrency(totalCommission)}</p>
        </div>
        <div className="sky-card p-5">
          <p className="text-xs text-sky-muted">Net Merchant Earnings</p>
          <p className="text-2xl font-bold text-sky-success mt-1">{formatCurrency(totalNet)}</p>
        </div>
      </div>

      <div className="sky-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sky-border text-xs uppercase text-sky-muted bg-sky-surface/60">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Gross</th>
              <th className="px-4 py-3">Commission</th>
              <th className="px-4 py-3">Net Payout</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Fulfillment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-border/60">
            {payouts.map((p, idx) => (
              <tr key={idx}>
                <td className="px-4 py-3 font-mono text-xs text-sky-glow">{p.orderNumber}</td>
                <td className="px-4 py-3 text-xs text-sky-muted">{formatDate(p.date)}</td>
                <td className="px-4 py-3 text-sky-text">{formatCurrency(p.grossAmount)}</td>
                <td className="px-4 py-3 text-sky-error">
                  -{formatCurrency(p.commissionAmount)} ({p.commissionRate}%)
                </td>
                <td className="px-4 py-3 font-bold text-sky-success">{formatCurrency(p.netAmount)}</td>
                <td className="px-4 py-3"><StatusBadge status={p.paymentStatus} /></td>
                <td className="px-4 py-3"><StatusBadge status={p.fulfillmentStatus} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function MerchantSettings() {
  const { merchant } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const toast = useToast();
  const [logoFile, setLogoFile] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);

  const { register, handleSubmit } = useForm({
    values: {
      storeName: merchant?.storeName || '',
      description: merchant?.description || '',
      gstin: merchant?.gstin || '',
      street: merchant?.businessAddress?.street || '',
      city: merchant?.businessAddress?.city || '',
      state: merchant?.businessAddress?.state || '',
      postalCode: merchant?.businessAddress?.postalCode || '',
      accountHolderName: merchant?.bankDetails?.accountHolderName || '',
      bankName: merchant?.bankDetails?.bankName || '',
      ifscCode: merchant?.bankDetails?.ifscCode || '',
      upiId: merchant?.bankDetails?.upiId || '',
    },
  });

  const onSubmit = async (data) => {
    const fd = new FormData();
    Object.entries(data).forEach(([k, v]) => {
      if (v !== undefined && v !== '') fd.append(k, v);
    });
    if (logoFile) fd.append('logo', logoFile);
    if (bannerFile) fd.append('banner', bannerFile);

    try {
      const res = await merchantAPI.updateProfile(fd);
      dispatch(setMerchantData(res.data.data.merchant));
      toast.success('Store settings saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update settings');
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-sky-text">Store Settings</h1>
        <p className="text-xs text-sky-muted">Customize storefront branding, GSTIN, and payout details</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="sky-card p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-sky-muted mb-1">Store Name</label>
            <input className="sky-input" {...register('storeName')} />
          </div>
          <div>
            <label className="block text-xs text-sky-muted mb-1">GSTIN</label>
            <input className="sky-input uppercase font-mono" {...register('gstin')} />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-sky-muted mb-1">Description</label>
            <textarea rows={3} className="sky-input" {...register('description')} />
          </div>
          <div>
            <label className="block text-xs text-sky-muted mb-1.5">Store Logo</label>
            <label className="sky-btn-ghost cursor-pointer text-xs">
              <Upload className="h-4 w-4 text-sky-aqua" />
              {logoFile ? logoFile.name : 'Upload New Logo'}
              <input type="file" accept="image/*" onChange={(e) => setLogoFile(e.target.files?.[0] || null)} className="hidden" />
            </label>
          </div>
          <div>
            <label className="block text-xs text-sky-muted mb-1.5">Storefront Banner</label>
            <label className="sky-btn-ghost cursor-pointer text-xs">
              <Upload className="h-4 w-4 text-sky-aqua" />
              {bannerFile ? bannerFile.name : 'Upload Store Banner'}
              <input type="file" accept="image/*" onChange={(e) => setBannerFile(e.target.files?.[0] || null)} className="hidden" />
            </label>
          </div>
        </div>

        <div className="pt-4 border-t border-sky-border grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs text-sky-muted mb-1">Business Street</label>
            <input className="sky-input" {...register('street')} />
          </div>
          <input className="sky-input" placeholder="City" {...register('city')} />
          <input className="sky-input" placeholder="State" {...register('state')} />
          <input className="sky-input" placeholder="Postal Code" {...register('postalCode')} />
          <input className="sky-input" placeholder="UPI ID" {...register('upiId')} />
        </div>

        <button type="submit" className="sky-btn-aqua">
          Save Store Settings
        </button>
      </form>
    </div>
  );
}

export function MerchantNotifications() {
  const dispatch = useDispatch();
  const items = useSelector((state) => state.notifications.items);

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-sky-text">Store Notifications</h1>
        <button
          type="button"
          onClick={() => dispatch(markAllNotificationsRead())}
          className="text-xs text-sky-aqua inline-flex items-center gap-1"
        >
          <CheckCheck className="h-4 w-4" /> Mark all read
        </button>
      </div>
      {items.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications yet" />
      ) : (
        <div className="sky-card divide-y divide-sky-border">
          {items.map((n) => (
            <div
              key={n._id}
              onClick={() => !n.isRead && dispatch(markNotificationRead(n._id))}
              className={`p-4 cursor-pointer ${!n.isRead ? 'bg-sky-aqua/5' : ''}`}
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
  );
}

export function MerchantProfile() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const toast = useToast();
  const { register, handleSubmit } = useForm({
    values: { name: user?.name || '', phone: user?.phone || '' },
  });

  const onSubmit = async (data) => {
    const fd = new FormData();
    fd.append('name', data.name);
    fd.append('phone', data.phone);
    if (data.newPassword) {
      fd.append('currentPassword', data.currentPassword || '');
      fd.append('newPassword', data.newPassword);
    }
    try {
      const res = await authAPI.updateProfile(fd);
      dispatch(setUserData(res.data.data.user));
      toast.success('Seller profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  return (
    <div className="max-w-xl space-y-5">
      <h1 className="text-2xl font-bold text-sky-text">Seller Account Profile</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="sky-card p-6 space-y-4">
        <div>
          <label className="block text-xs text-sky-muted mb-1">Owner Name</label>
          <input className="sky-input" {...register('name', { required: true })} />
        </div>
        <div>
          <label className="block text-xs text-sky-muted mb-1">Email</label>
          <input className="sky-input opacity-70" disabled value={user?.email || ''} />
        </div>
        <div>
          <label className="block text-xs text-sky-muted mb-1">Phone</label>
          <input className="sky-input" {...register('phone', { required: true })} />
        </div>
        <div className="pt-3 border-t border-sky-border space-y-3">
          <p className="text-xs text-sky-glow font-semibold uppercase">Update Password</p>
          <input type="password" placeholder="Current password" className="sky-input" {...register('currentPassword')} />
          <input type="password" placeholder="New password" className="sky-input" {...register('newPassword')} />
        </div>
        <button type="submit" className="sky-btn-aqua">
          Save Profile
        </button>
      </form>
    </div>
  );
}
