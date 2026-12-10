import { useEffect, useState } from 'react';
import { Truck, ShoppingBag } from 'lucide-react';
import { merchantAPI, orderAPI } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function MerchantOrders() {
  const [orders, setOrders] = useState([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusForm, setStatusForm] = useState({ status: 'confirmed', carrier: '', trackingNumber: '', note: '' });
  const toast = useToast();

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await merchantAPI.getOrders(filterStatus ? { status: filterStatus } : {});
      setOrders(res.data.data.orders || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [filterStatus]);

  const openModal = (order) => {
    setSelectedOrder(order);
    setStatusForm({
      status:
        order.merchantOrder.fulfillmentStatus === 'pending'
          ? 'confirmed'
          : order.merchantOrder.fulfillmentStatus,
      carrier: order.merchantOrder.carrier || '',
      trackingNumber: order.merchantOrder.trackingNumber || '',
      note: '',
    });
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    try {
      await orderAPI.updateStatus(selectedOrder._id, statusForm);
      toast.success('Order fulfillment updated');
      setSelectedOrder(null);
      loadOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-sky-text">Store Orders</h1>
          <p className="text-xs text-sky-muted mt-0.5">
            Orders scoped exclusively to your store&apos;s items and fulfillment
          </p>
        </div>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="sky-input w-44 text-xs bg-sky-surface"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : orders.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="No orders matching this filter" />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order._id} className="sky-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-sky-border">
                <div>
                  <span className="font-mono text-sm font-bold text-sky-glow">{order.orderNumber}</span>
                  <p className="text-xs text-sky-muted mt-0.5">
                    Customer: {order.customer?.name} · {formatDate(order.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <StatusBadge status={order.paymentStatus} />
                  <StatusBadge status={order.merchantOrder.fulfillmentStatus} />
                  {order.merchantOrder.fulfillmentStatus !== 'cancelled' &&
                    order.merchantOrder.fulfillmentStatus !== 'delivered' && (
                      <button
                        type="button"
                        onClick={() => openModal(order)}
                        className="sky-btn-aqua py-1.5 px-3 text-xs"
                      >
                        <Truck className="h-3.5 w-3.5" />
                        Update Fulfillment
                      </button>
                    )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-8 space-y-2">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-sm bg-sky-surface rounded-lg p-3 border border-sky-border/60">
                      <div className="flex items-center gap-3">
                        <img src={item.image} alt="" className="h-10 w-10 rounded-lg object-cover border border-sky-border" />
                        <div>
                          <p className="font-medium text-sky-text">{item.name}</p>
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

                <div className="md:col-span-4 rounded-xl bg-sky-surface border border-sky-border p-4 text-xs space-y-1.5">
                  <p className="font-semibold text-sky-text mb-1">Ship To</p>
                  <p className="text-sky-muted">
                    {order.shippingAddress?.fullName}, {order.shippingAddress?.street},{' '}
                    {order.shippingAddress?.city}, {order.shippingAddress?.state} -{' '}
                    {order.shippingAddress?.postalCode}
                  </p>
                  <div className="pt-2 border-t border-sky-border space-y-1">
                    <div className="flex justify-between">
                      <span className="text-sky-muted">Store Subtotal</span>
                      <span className="text-sky-text">{formatCurrency(order.merchantOrder.subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sky-muted">Commission ({order.merchantOrder.commissionRate}%)</span>
                      <span className="text-sky-error">-{formatCurrency(order.merchantOrder.commissionAmount)}</span>
                    </div>
                    <div className="flex justify-between font-bold">
                      <span className="text-sky-text">Net Payout</span>
                      <span className="text-sky-success">{formatCurrency(order.merchantOrder.netMerchantAmount)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Fulfillment — ${selectedOrder?.orderNumber || ''}`}
      >
        <form onSubmit={handleUpdateStatus} className="space-y-4">
          <div>
            <label className="block text-xs text-sky-muted mb-1">Fulfillment Status</label>
            <select
              value={statusForm.status}
              onChange={(e) => setStatusForm((p) => ({ ...p, status: e.target.value }))}
              className="sky-input"
            >
              <option value="confirmed">Confirmed</option>
              <option value="processing">Processing / Packing</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancel Items</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-sky-muted mb-1">Courier / Carrier</label>
            <input
              className="sky-input"
              placeholder="BlueDart / Delhivery"
              value={statusForm.carrier}
              onChange={(e) => setStatusForm((p) => ({ ...p, carrier: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-xs text-sky-muted mb-1">Tracking Number</label>
            <input
              className="sky-input font-mono"
              placeholder="AWB123456789"
              value={statusForm.trackingNumber}
              onChange={(e) => setStatusForm((p) => ({ ...p, trackingNumber: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-xs text-sky-muted mb-1">Note</label>
            <input
              className="sky-input"
              placeholder="Dispatched from Mumbai warehouse"
              value={statusForm.note}
              onChange={(e) => setStatusForm((p) => ({ ...p, note: e.target.value }))}
            />
          </div>
          <button type="submit" className="sky-btn-aqua w-full">
            Save Fulfillment Update
          </button>
        </form>
      </Modal>
    </div>
  );
}
