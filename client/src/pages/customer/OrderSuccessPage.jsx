import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Package, ArrowRight } from 'lucide-react';
import { orderAPI } from '../../services/api';
import { PageLoader } from '../../components/common/LoadingSkeleton';
import StatusBadge from '../../components/common/StatusBadge';
import { formatCurrency } from '../../utils/formatters';

export default function OrderSuccessPage() {
  const { orderId } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);

  useEffect(() => {
    if (!order && orderId) {
      orderAPI
        .getById(orderId)
        .then((res) => setOrder(res.data.data.order))
        .finally(() => setLoading(false));
    }
  }, [order, orderId]);

  if (loading) return <PageLoader label="Loading order confirmation..." />;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="sky-card p-8 text-center space-y-5">
        <div className="h-16 w-16 rounded-2xl bg-sky-success/15 border border-sky-success/40 text-sky-success flex items-center justify-center mx-auto">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-sky-text">Order Confirmed!</h1>
        <p className="text-sm text-sky-muted">
          Order Reference:{' '}
          <span className="font-mono font-bold text-sky-glow">{order?.orderNumber}</span>
        </p>

        {order && (
          <div className="text-left space-y-3 pt-4 border-t border-sky-border">
            <div className="flex justify-between text-sm">
              <span className="text-sky-muted">Total Paid / Payable</span>
              <span className="font-bold text-sky-text">{formatCurrency(order.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-sky-muted">Payment Method</span>
              <span className="uppercase font-medium text-sky-text">{order.paymentMethod}</span>
            </div>

            <div className="pt-2 space-y-2">
              <p className="text-xs font-semibold text-sky-muted uppercase tracking-wider">
                Merchant Fulfillment Groups
              </p>
              {order.merchantOrders?.map((m, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-lg bg-sky-surface border border-sky-border px-4 py-2.5 text-xs"
                >
                  <span className="font-semibold text-sky-text flex items-center gap-2">
                    <Package className="h-3.5 w-3.5 text-sky-aqua" />
                    {m.storeName}
                  </span>
                  <StatusBadge status={m.fulfillmentStatus} />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3 pt-4">
          <Link to="/profile?tab=orders" className="sky-btn-aqua">
            Track My Orders
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/products" className="sky-btn-ghost">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
