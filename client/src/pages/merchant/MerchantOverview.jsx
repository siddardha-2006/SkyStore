import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingBag,
  Clock,
  CheckCircle2,
  Package,
  AlertTriangle,
  TrendingUp,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { merchantAPI } from '../../services/api';
import StatCard from '../../components/dashboard/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import { PageLoader } from '../../components/common/LoadingSkeleton';
import { formatCurrency } from '../../utils/formatters';

export default function MerchantOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    merchantAPI
      .getDashboard()
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Loading merchant overview..." />;

  const { merchant, stats, lowStockProducts = [], bestSellingProducts = [], revenueChart = [] } =
    data || {};

  return (
    <div className="space-y-6">
      {/* Header & Approval Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-sky-text">{merchant?.storeName}</h1>
            <StatusBadge status={merchant?.approvalStatus} />
          </div>
          <p className="text-xs text-sky-muted mt-1">
            Real-time store performance, inventory health, and net earnings
          </p>
        </div>

        {merchant?.approvalStatus === 'approved' && (
          <Link to="/merchant/products/new" className="sky-btn-aqua text-xs w-fit">
            <Plus className="h-4 w-4" />
            Add New Product
          </Link>
        )}
      </div>

      {merchant?.approvalStatus !== 'approved' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Your merchant store status is currently{' '}
          <strong className="uppercase">{merchant?.approvalStatus}</strong>.
          {merchant?.rejectionReason && ` Reason: ${merchant.rejectionReason}. `}
          Product publishing is unlocked once an Admin approves your storefront.
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Gross Sales"
          value={stats?.totalSales}
          prefix="₹"
          subtitle={`Net after commission: ${formatCurrency(stats?.netRevenue)}`}
          icon={IndianRupee}
        />
        <StatCard
          title="Monthly Revenue"
          value={stats?.monthlyRevenue}
          prefix="₹"
          subtitle={`Growth vs last month: ${stats?.salesGrowth >= 0 ? '+' : ''}${stats?.salesGrowth || 0}%`}
          icon={TrendingUp}
          accentClass="text-sky-glow"
        />
        <StatCard
          title="Total Orders"
          value={stats?.totalOrders}
          subtitle={`${stats?.pendingOrders || 0} active · ${stats?.completedOrders || 0} completed`}
          icon={ShoppingBag}
        />
        <StatCard
          title="Active Products"
          value={stats?.totalProducts}
          subtitle={`${stats?.lowStockCount || 0} low-stock alerts`}
          icon={Package}
          accentClass={stats?.lowStockCount > 0 ? 'text-amber-400' : 'text-sky-success'}
        />
      </div>

      {/* Quick Order & Inventory Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sky-card p-4 flex items-center gap-3">
          <Clock className="h-5 w-5 text-amber-400" />
          <div>
            <p className="text-xs text-sky-muted">Pending Fulfillment</p>
            <p className="text-lg font-bold text-sky-text">{stats?.pendingOrders || 0}</p>
          </div>
        </div>
        <div className="sky-card p-4 flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-sky-success" />
          <div>
            <p className="text-xs text-sky-muted">Completed Orders</p>
            <p className="text-lg font-bold text-sky-text">{stats?.completedOrders || 0}</p>
          </div>
        </div>
        <div className="sky-card p-4 flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-sky-error" />
          <div>
            <p className="text-xs text-sky-muted">Low-Stock Products</p>
            <p className="text-lg font-bold text-sky-text">{stats?.lowStockCount || 0}</p>
          </div>
        </div>
      </div>

      {/* Revenue Chart + Best Selling */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 sky-card p-5">
          <h2 className="text-base font-bold text-sky-text mb-4">Monthly Revenue & Net Earnings</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueChart}>
                <defs>
                  <linearGradient id="skyRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F766E" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0F766E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E2DA" />
                <XAxis dataKey="month" stroke="#6B6A65" fontSize={12} />
                <YAxis stroke="#6B6A65" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E6E2DA',
                    color: '#141413',
                    borderRadius: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Gross Sales (₹)"
                  stroke="#0F766E"
                  fill="url(#skyRev)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="net"
                  name="Net Earnings (₹)"
                  stroke="#22C55E"
                  fillOpacity={0}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 sky-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-sky-text">Best-Selling Products</h2>
            <Link to="/merchant/products" className="text-xs text-sky-aqua hover:underline">
              View all
            </Link>
          </div>

          {bestSellingProducts.length === 0 ? (
            <p className="text-xs text-sky-muted">No product sales recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {bestSellingProducts.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center gap-3 rounded-lg bg-sky-surface border border-sky-border/70 p-2.5"
                >
                  <img
                    src={p.image}
                    alt=""
                    className="h-10 w-10 rounded-lg object-cover border border-sky-border shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-sky-text truncate">{p.name}</p>
                    <p className="text-[11px] text-sky-muted">
                      {p.soldCount} sold · {p.stock} left
                    </p>
                  </div>
                  <span className="text-xs font-bold text-sky-glow">
                    {formatCurrency(p.price)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {lowStockProducts.length > 0 && (
            <div className="pt-3 border-t border-sky-border">
              <p className="text-xs font-semibold text-amber-600 mb-2">Low-Stock Alerts</p>
              <div className="space-y-1.5">
                {lowStockProducts.slice(0, 3).map((lp) => (
                  <div key={lp._id} className="flex justify-between text-xs">
                    <span className="text-sky-text truncate pr-2">{lp.name}</span>
                    <span className="text-sky-error font-semibold shrink-0">{lp.stock} left</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
