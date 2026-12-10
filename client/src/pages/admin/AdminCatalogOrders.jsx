import { useEffect, useState } from 'react';
import { Check, X, Star, Plus, Trash2 } from 'lucide-react';
import { adminAPI, categoryAPI, orderAPI } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import StatusBadge from '../../components/common/StatusBadge';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { formatCurrency, formatDate } from '../../utils/formatters';

export function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getProducts();
      setProducts(res.data.data.products || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const moderate = async (id, payload) => {
    await adminAPI.moderateProduct(id, payload);
    toast.success('Product moderation updated');
    load();
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-sky-text">Product Moderation</h1>
      {loading ? (
        <TableSkeleton />
      ) : (
        <div className="sky-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sky-border text-xs uppercase text-sky-muted bg-sky-surface/60">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Merchant</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Featured</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Moderate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-border/60">
              {products.map((p) => (
                <tr key={p._id}>
                  <td className="px-4 py-3 font-semibold text-sky-text">{p.name}</td>
                  <td className="px-4 py-3 text-xs text-sky-muted">{p.merchantId?.storeName}</td>
                  <td className="px-4 py-3">{formatCurrency(p.discountPrice || p.price)}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => moderate(p._id, { isFeatured: !p.isFeatured })}
                      className={`p-1.5 rounded-lg border ${
                        p.isFeatured
                          ? 'border-amber-400/50 bg-amber-400/15 text-amber-400'
                          : 'border-sky-border text-sky-muted'
                      }`}
                    >
                      <Star className={`h-4 w-4 ${p.isFeatured ? 'fill-current' : ''}`} />
                    </button>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        onClick={() => moderate(p._id, { status: 'approved' })}
                        className="p-1.5 rounded-lg border border-sky-border text-sky-success hover:bg-sky-success/10"
                        title="Approve"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moderate(p._id, { status: 'rejected' })}
                        className="p-1.5 rounded-lg border border-sky-border text-sky-error hover:bg-sky-error/10"
                        title="Reject"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const toast = useToast();

  const load = () => {
    categoryAPI.getAll({ includeInactive: true }).then((res) => setCategories(res.data.data.categories || []));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('name', name);
    fd.append('description', description);
    await categoryAPI.create(fd);
    toast.success('Category added');
    setName('');
    setDescription('');
    load();
  };

  const handleDelete = async (id) => {
    await categoryAPI.remove(id);
    toast.info('Category deleted');
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-sky-text">Category Management</h1>
      <form onSubmit={handleCreate} className="sky-card p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div>
          <label className="block text-xs text-sky-muted mb-1">Category Name</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="sky-input" />
        </div>
        <div>
          <label className="block text-xs text-sky-muted mb-1">Description</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} className="sky-input" />
        </div>
        <button type="submit" className="sky-btn-aqua">
          <Plus className="h-4 w-4" /> Create Category
        </button>
      </form>

      <div className="sky-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sky-border text-xs uppercase text-sky-muted bg-sky-surface/60">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Delete</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-border/60">
            {categories.map((c) => (
              <tr key={c._id}>
                <td className="px-4 py-3 font-semibold text-sky-text">{c.name}</td>
                <td className="px-4 py-3 font-mono text-xs text-sky-muted">{c.slug}</td>
                <td className="px-4 py-3"><StatusBadge status={c.isActive ? 'active' : 'archived'} /></td>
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

export function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getOrders();
      setOrders(res.data.data.orders || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdminCancel = async (orderId) => {
    await orderAPI.cancel(orderId, 'Cancelled & refunded by Admin');
    toast.success('Order cancelled / refund processed');
    load();
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-sky-text">Order & Dispute Management</h1>
      {loading ? (
        <TableSkeleton />
      ) : (
        <div className="sky-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sky-border text-xs uppercase text-sky-muted bg-sky-surface/60">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Merchants</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Override</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-border/60">
              {orders.map((o) => (
                <tr key={o._id}>
                  <td className="px-4 py-3 font-mono text-xs text-sky-glow">
                    <p>{o.orderNumber}</p>
                    <p className="text-sky-muted">{formatDate(o.createdAt)}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-semibold text-sky-text">{o.customerId?.name}</p>
                    <p className="text-sky-muted">{o.customerId?.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-sky-muted">
                    {o.merchantOrders?.map((m) => m.storeName).join(', ')}
                  </td>
                  <td className="px-4 py-3 font-bold text-sky-text">{formatCurrency(o.totalAmount)}</td>
                  <td className="px-4 py-3"><StatusBadge status={o.paymentStatus} /></td>
                  <td className="px-4 py-3"><StatusBadge status={o.orderStatus} /></td>
                  <td className="px-4 py-3 text-right">
                    {o.orderStatus !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => handleAdminCancel(o._id)}
                        className="text-xs text-sky-error hover:underline"
                      >
                        Cancel & Refund
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
