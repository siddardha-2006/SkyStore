import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Store,
  Package,
  ShoppingBag,
  IndianRupee,
  TrendingUp,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { adminAPI } from '../../services/api';
import StatCard from '../../components/dashboard/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import { PageLoader } from '../../components/common/LoadingSkeleton';
import { formatCurrency, formatDate } from '../../utils/formatters';

const PIE_COLORS = ['#0F766E', '#141413', '#B45309', '#0D9488', '#15803D', '#DC2626'];

export default function AdminOverview() {
  const [dash, setDash] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([adminAPI.getDashboard(), adminAPI.getAnalytics()])
      .then(([dRes, aRes]) => {
        setDash(dRes.data.data);
        setAnalytics(aRes.data.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Loading marketplace telemetry..." />;

  const stats = dash?.stats || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-sky-text">Marketplace Command Center</h1>
          <p className="text-xs text-sky-muted mt-0.5">
            Live GMV, commissions, vendor growth, and governance activity
          </p>
        </div>
        {stats.pendingMerchants > 0 && (
          <Link to="/admin/approvals" className="sky-btn-aqua text-xs">
            <Clock className="h-4 w-4" />
            {stats.pendingMerchants} Pending Merchant Approval
          </Link>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard
          title="Gross Merchandise Value (GMV)"
          value={stats.gmv}
          prefix="₹"
          subtitle={`Platform Commissions: ${formatCurrency(stats.platformRevenue)}`}
          icon={IndianRupee}
        />
        <StatCard
          title="Platform Revenue (Commissions)"
          value={stats.platformRevenue}
          prefix="₹"
          subtitle={`${stats.totalOrders || 0} total orders`}
          icon={TrendingUp}
          accentClass="text-sky-success"
        />
        <StatCard
          title="Customers & Merchants"
          value={stats.totalCustomers}
          subtitle={`${stats.totalMerchants || 0} merchants (${stats.pendingMerchants || 0} pending)`}
          icon={Users}
        />
        <StatCard title="Active Catalog Products" value={stats.totalProducts} icon={Package} />
        <StatCard title="Total Orders" value={stats.totalOrders} icon={ShoppingBag} />
        <StatCard
          title="Registered Merchants"
          value={stats.totalMerchants}
          subtitle="Approved & pending storefronts"
          icon={Store}
          accentClass="text-sky-glow"
        />
      </div>

      {/* 5 Required Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="sky-card p-5">
          <h2 className="text-base font-bold text-sky-text mb-4">Monthly Revenue & Commission</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics?.monthlyRevenue || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E2DA" />
                <XAxis dataKey="month" stroke="#6B6A65" fontSize={12} />
                <YAxis stroke="#6B6A65" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E6E2DA', color: '#141413' }} />
                <Area type="monotone" dataKey="gmv" name="GMV (₹)" stroke="#0F766E" fill="#0F766E" fillOpacity={0.18} />
                <Area type="monotone" dataKey="commission" name="Commission (₹)" stroke="#141413" fill="#141413" fillOpacity={0.08} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="sky-card p-5">
          <h2 className="text-base font-bold text-sky-text mb-4">Order Statistics by Status</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.orderStats || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E2DA" />
                <XAxis dataKey="status" stroke="#6B6A65" fontSize={11} />
                <YAxis stroke="#6B6A65" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E6E2DA', color: '#141413' }} />
                <Bar dataKey="count" name="Orders" fill="#0F766E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="sky-card p-5">
          <h2 className="text-base font-bold text-sky-text mb-4">Customer & Merchant Growth</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={(analytics?.customerGrowth || []).map((c, idx) => ({
                  month: c.month,
                  customers: c.customers,
                  merchants: analytics?.merchantGrowth?.[idx]?.merchants || 0,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E2DA" />
                <XAxis dataKey="month" stroke="#6B6A65" fontSize={12} />
                <YAxis stroke="#6B6A65" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E6E2DA', color: '#141413' }} />
                <Line type="monotone" dataKey="customers" name="New Customers" stroke="#0F766E" strokeWidth={2} />
                <Line type="monotone" dataKey="merchants" name="New Merchants" stroke="#141413" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="sky-card p-5">
          <h2 className="text-base font-bold text-sky-text mb-4">Product Category Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics?.categoryDistribution || []}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={88}
                  label
                >
                  {(analytics?.categoryDistribution || []).map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E6E2DA', color: '#141413' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Orders & Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="sky-card p-5 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-bold text-sky-text">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs text-sky-aqua hover:underline">
              All Orders
            </Link>
          </div>
          <div className="space-y-2">
            {(dash?.recentOrders || []).slice(0, 5).map((o) => (
              <div key={o._id} className="flex items-center justify-between text-xs bg-sky-surface p-3 rounded-lg border border-sky-border/60">
                <div>
                  <span className="font-mono font-bold text-sky-glow">{o.orderNumber}</span>
                  <p className="text-sky-muted">{o.customerId?.name}</p>
                </div>
                <div className="text-right space-y-1">
                  <p className="font-bold text-sky-text">{formatCurrency(o.totalAmount)}</p>
                  <StatusBadge status={o.orderStatus} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="sky-card p-5 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-bold text-sky-text">Recent Admin Audit Logs</h2>
            <Link to="/admin/settings" className="text-xs text-sky-aqua hover:underline">
              View Logs
            </Link>
          </div>
          <div className="space-y-2">
            {(dash?.recentLogs || []).slice(0, 5).map((log) => (
              <div key={log._id} className="flex items-center justify-between text-xs bg-sky-surface p-3 rounded-lg border border-sky-border/60">
                <div>
                  <span className="font-mono text-sky-aqua">{log.action}</span>
                  <p className="text-sky-muted">By {log.actorId?.name || 'Admin'}</p>
                </div>
                <span className="text-sky-muted">{formatDate(log.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
