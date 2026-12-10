import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import { adminAPI } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import StatusBadge from '../../components/common/StatusBadge';
import { formatCurrency, formatDate } from '../../utils/formatters';

export function AdminCoupons() {
  const [coupons, setCoupons] = useState([]);
  const toast = useToast();
  const { register, handleSubmit, reset } = useForm();

  const load = () => adminAPI.getCoupons().then((res) => setCoupons(res.data.data.coupons || []));

  useEffect(() => {
    load();
  }, []);

  const onCreate = async (data) => {
    try {
      await adminAPI.createCoupon(data);
      toast.success('Coupon created');
      reset();
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create coupon');
    }
  };

  const toggleActive = async (c) => {
    await adminAPI.updateCoupon(c._id, { isActive: !c.isActive });
    toast.info('Coupon status updated');
    load();
  };

  const handleDelete = async (id) => {
    await adminAPI.deleteCoupon(id);
    toast.info('Coupon deleted');
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-sky-text">Coupons & Promotions</h1>

      <form onSubmit={handleSubmit(onCreate)} className="sky-card p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div>
          <label className="block text-xs text-sky-muted mb-1">Code *</label>
          <input className="sky-input uppercase font-mono" placeholder="FLASH25" {...register('code', { required: true })} />
        </div>
        <div>
          <label className="block text-xs text-sky-muted mb-1">Type</label>
          <select className="sky-input" {...register('discountType')}>
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed Amount (₹)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-sky-muted mb-1">Value *</label>
          <input type="number" className="sky-input" placeholder="15" {...register('discountValue', { required: true })} />
        </div>
        <div>
          <label className="block text-xs text-sky-muted mb-1">Min Order (₹)</label>
          <input type="number" className="sky-input" defaultValue={0} {...register('minimumOrderValue')} />
        </div>
        <div>
          <label className="block text-xs text-sky-muted mb-1">Max Discount (₹)</label>
          <input type="number" className="sky-input" placeholder="2000" {...register('maximumDiscount')} />
        </div>
        <div>
          <label className="block text-xs text-sky-muted mb-1">Expiry Date *</label>
          <input type="date" className="sky-input" {...register('expiryDate', { required: true })} />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs text-sky-muted mb-1">Description</label>
          <input className="sky-input" placeholder="Seasonal hardware promotion" {...register('description')} />
        </div>
        <button type="submit" className="sky-btn-aqua">
          <Plus className="h-4 w-4" /> Create Coupon
        </button>
      </form>

      <div className="sky-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sky-border text-xs uppercase text-sky-muted bg-sky-surface/60">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Discount</th>
              <th className="px-4 py-3">Usage</th>
              <th className="px-4 py-3">Expires</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-border/60">
            {coupons.map((c) => (
              <tr key={c._id}>
                <td className="px-4 py-3 font-mono font-bold text-sky-glow">{c.code}</td>
                <td className="px-4 py-3 text-xs">
                  {c.discountType === 'percentage' ? `${c.discountValue}%` : formatCurrency(c.discountValue)}
                  <span className="block text-sky-muted">Min: {formatCurrency(c.minimumOrderValue)}</span>
                </td>
                <td className="px-4 py-3 text-xs text-sky-muted">{c.usedCount} / {c.usageLimit}</td>
                <td className="px-4 py-3 text-xs text-sky-muted">{formatDate(c.expiryDate)}</td>
                <td className="px-4 py-3">
                  <button type="button" onClick={() => toggleActive(c)}>
                    <StatusBadge status={c.isActive ? 'active' : 'archived'} />
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button type="button" onClick={() => handleDelete(c._id)} className="text-sky-muted hover:text-sky-error">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminTransactions() {
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    adminAPI.getTransactions().then((res) => setPayments(res.data.data.payments || []));
  }, []);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-sky-text">Transactions & Payments</h1>
      <div className="sky-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sky-border text-xs uppercase text-sky-muted bg-sky-surface/60">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Gateway</th>
              <th className="px-4 py-3">Gateway Payment ID</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-border/60">
            {payments.map((p) => (
              <tr key={p._id}>
                <td className="px-4 py-3 font-mono text-xs text-sky-glow">{p.orderId?.orderNumber}</td>
                <td className="px-4 py-3 text-xs">{p.customerId?.name}</td>
                <td className="px-4 py-3 uppercase text-xs text-sky-muted">{p.paymentGateway}</td>
                <td className="px-4 py-3 font-mono text-xs text-sky-muted">{p.gatewayPaymentId || '—'}</td>
                <td className="px-4 py-3 font-bold text-sky-text">{formatCurrency(p.amount)}</td>
                <td className="px-4 py-3"><StatusBadge status={p.paymentStatus} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminSettings() {
  const [settings, setSettings] = useState(null);
  const [logs, setLogs] = useState([]);
  const toast = useToast();
  const { register, handleSubmit, reset } = useForm();

  useEffect(() => {
    Promise.all([adminAPI.getSettings(), adminAPI.getAuditLogs()]).then(([sRes, lRes]) => {
      const s = sRes.data.data.settings;
      setSettings(s);
      reset(s);
      setLogs(lRes.data.data.logs || []);
    });
  }, [reset]);

  const onSave = async (data) => {
    await adminAPI.updateSettings({
      ...data,
      defaultCommissionRate: Number(data.defaultCommissionRate),
      shippingFee: Number(data.shippingFee),
      freeShippingThreshold: Number(data.freeShippingThreshold),
    });
    toast.success('Platform settings saved');
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-sky-text">Platform Settings & Commissions</h1>
        <p className="text-xs text-sky-muted mt-0.5">
          Configure global marketplace commission percentage, shipping rules, and governance policies
        </p>
      </div>

      {settings && (
        <form onSubmit={handleSubmit(onSave)} className="sky-card p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl">
          <div>
            <label className="block text-xs text-sky-muted mb-1">Default Commission Rate (%)</label>
            <input type="number" min="0" max="60" className="sky-input" {...register('defaultCommissionRate')} />
          </div>
          <div>
            <label className="block text-xs text-sky-muted mb-1">Standard Shipping Fee (₹)</label>
            <input type="number" min="0" className="sky-input" {...register('shippingFee')} />
          </div>
          <div>
            <label className="block text-xs text-sky-muted mb-1">Free Shipping Threshold (₹)</label>
            <input type="number" min="0" className="sky-input" {...register('freeShippingThreshold')} />
          </div>
          <div>
            <label className="block text-xs text-sky-muted mb-1">Support Email</label>
            <input type="email" className="sky-input" {...register('supportEmail')} />
          </div>
          <label className="flex items-center gap-2 text-xs text-sky-text cursor-pointer">
            <input type="checkbox" {...register('requireProductApproval')} className="rounded bg-sky-bg border-sky-border" />
            Require Admin approval before new products go live
          </label>
          <label className="flex items-center gap-2 text-xs text-sky-text cursor-pointer">
            <input type="checkbox" {...register('gstinRequired')} className="rounded bg-sky-bg border-sky-border" />
            Require GSTIN on merchant registration
          </label>
          <div className="sm:col-span-2 pt-2">
            <button type="submit" className="sky-btn-aqua">
              Save Platform Settings
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-bold text-sky-text">Admin Audit Logs</h2>
        <div className="sky-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-sky-border uppercase text-sky-muted bg-sky-surface/60">
              <tr>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Details</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-border/60">
              {logs.map((log) => (
                <tr key={log._id}>
                  <td className="px-4 py-2.5 font-mono text-sky-aqua">{log.action}</td>
                  <td className="px-4 py-2.5 text-sky-text">{log.actorId?.email}</td>
                  <td className="px-4 py-2.5 text-sky-muted">{log.targetType}</td>
                  <td className="px-4 py-2.5 font-mono text-sky-muted truncate max-w-xs">
                    {JSON.stringify(log.details)}
                  </td>
                  <td className="px-4 py-2.5 text-sky-muted">{formatDate(log.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
