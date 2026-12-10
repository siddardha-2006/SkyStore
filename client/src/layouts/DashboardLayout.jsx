import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Menu, X, Zap, LogOut, ExternalLink } from 'lucide-react';
import { logoutUser } from '../store/slices/authSlice';
import { resetCart } from '../store/slices/cartSlice';
import { resetWishlist } from '../store/slices/wishlistSlice';
import { resetNotifications } from '../store/slices/notificationSlice';
import NotificationBell from '../components/layout/NotificationBell';

export default function DashboardLayout({ title, subtitle, navItems = [] }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await dispatch(logoutUser());
    dispatch(resetCart());
    dispatch(resetWishlist());
    dispatch(resetNotifications());
    navigate('/login');
  };

  const renderLinks = (onSelect) => (
    <nav className="space-y-1 flex-1 overflow-y-auto px-3 py-4">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onSelect}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-sky-aqua/15 text-sky-glow border border-sky-aqua/30'
                  : 'text-sky-muted hover:text-sky-text hover:bg-sky-card/70'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-sky-bg text-sky-text flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-sky-surface border-r border-sky-border">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-sky-border">
          <Link to="/" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-sky-blue to-sky-aqua flex items-center justify-center">
              <Zap className="h-4 w-4 text-sky-bg fill-current" />
            </div>
            <div>
              <p className="text-sm font-bold text-sky-text">{title}</p>
              <p className="text-[10px] text-sky-muted uppercase tracking-wider">{subtitle}</p>
            </div>
          </Link>
        </div>

        {renderLinks()}

        <div className="p-3 border-t border-sky-border space-y-1">
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-sky-muted hover:text-sky-glow hover:bg-sky-card"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Storefront
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-sky-error hover:bg-sky-card text-left"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-64 bg-sky-surface border-r border-sky-border flex flex-col h-full">
            <div className="h-16 px-4 flex items-center justify-between border-b border-sky-border">
              <span className="text-sm font-bold text-sky-text">{title}</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="p-1.5 rounded-lg text-sky-muted hover:text-sky-text"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderLinks(() => setSidebarOpen(false))}
            <div className="p-3 border-t border-sky-border">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-sky-error hover:bg-sky-card"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-sky-bg/90 backdrop-blur border-b border-sky-border px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="lg:hidden p-2 rounded-lg border border-sky-border text-sky-muted hover:text-sky-text"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-sky-text">{title}</span>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell />
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-sky-border bg-sky-surface text-xs">
              <span className="h-2 w-2 rounded-full bg-sky-success" />
              <span className="text-sky-text font-medium">{user?.name}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
