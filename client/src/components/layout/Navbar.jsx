import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Search,
  ShoppingCart,
  Heart,
  User,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  Store,
  ChevronDown,
} from 'lucide-react';
import { categoryAPI, productAPI } from '../../services/api';
import { logoutUser } from '../../store/slices/authSlice';
import { resetCart } from '../../store/slices/cartSlice';
import { resetWishlist } from '../../store/slices/wishlistSlice';
import { resetNotifications } from '../../store/slices/notificationSlice';
import { useDebounce } from '../../hooks/useDebounce';
import { formatCurrency } from '../../utils/formatters';
import NotificationBell from './NotificationBell';

export default function Navbar() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const cartItems = useSelector((state) => state.cart.items);
  const wishlistProducts = useSelector((state) => state.wishlist.products);

  const [categories, setCategories] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const searchRef = useRef(null);
  const userMenuRef = useRef(null);
  const debouncedQuery = useDebounce(searchQuery, 260);

  useEffect(() => {
    categoryAPI
      .getAll()
      .then((res) => setCategories(res.data.data.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setSuggestions([]);
      return;
    }
    productAPI
      .search(debouncedQuery)
      .then((res) => setSuggestions(res.data.data.suggestions || []))
      .catch(() => {});
  }, [debouncedQuery]);

  useEffect(() => {
    const onOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(`/products${searchQuery.trim() ? `?search=${encodeURIComponent(searchQuery.trim())}` : ''}`);
  };

  const handleLogout = async () => {
    await dispatch(logoutUser());
    dispatch(resetCart());
    dispatch(resetWishlist());
    dispatch(resetNotifications());
    setUserMenuOpen(false);
    navigate('/');
  };

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <header className="sticky top-0 z-40 bg-sky-bg/90 backdrop-blur-md border-b border-sky-border">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-4">
        {/* Left: Brand Wordmark */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 rounded-full border border-sky-border text-sky-muted hover:text-sky-text"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <Link to="/" className="flex items-baseline gap-1.5 group shrink-0">
            <span className="font-serif italic font-black text-xl tracking-tight text-sky-text group-hover:text-sky-glow transition-colors">
              Sky
            </span>
            <span className="font-thinDisplay uppercase tracking-[0.26em] text-xs text-sky-aqua">
              Store
            </span>
          </Link>
        </div>

        {/* Center: Pipe-delimited Editorial Navigation (Privé style) */}
        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-4 font-wide text-[11px] uppercase tracking-[0.16em] text-sky-muted"
        >
          <Link to="/" className="hover:text-sky-text transition-colors">
            Home
          </Link>
          <span aria-hidden="true" className="text-sky-border">
            |
          </span>
          <Link to="/products" className="hover:text-sky-text transition-colors">
            Catalog
          </Link>
          <span aria-hidden="true" className="text-sky-border">
            |
          </span>
          <Link to="/products?onSale=true" className="hover:text-sky-glow transition-colors">
            Offers
          </Link>
          <span aria-hidden="true" className="text-sky-border">
            |
          </span>
          <Link to="/merchant/register" className="hover:text-sky-aqua transition-colors">
            Sell
          </Link>
        </nav>

        {/* Right: Search Toggle, Wishlist, Cart, Account */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <div ref={searchRef} className="relative">
            <button
              type="button"
              onClick={() => setSearchOpen((p) => !p)}
              aria-label="Search marketplace"
              className="p-2 rounded-full border border-sky-border bg-sky-surface/70 text-sky-muted hover:text-sky-glow hover:border-sky-aqua transition-colors"
            >
              <Search className="h-4 w-4" />
            </button>

            {searchOpen && (
              <div className="absolute right-0 mt-3 w-80 sm:w-96 sky-card p-3 shadow-card z-50">
                <form onSubmit={handleSearchSubmit} className="flex gap-2">
                  <input
                    autoFocus
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search hardware, brands, stores..."
                    className="sky-input py-2 text-xs"
                  />
                  <button type="submit" className="sky-btn-aqua py-2 px-4 shrink-0">
                    Go
                  </button>
                </form>

                {suggestions.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-sky-border/70 divide-y divide-sky-border/50 max-h-72 overflow-y-auto">
                    {suggestions.map((s) => (
                      <button
                        key={s._id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate(`/products/${s.slug || s._id}`);
                        }}
                        className="w-full flex items-center gap-3 py-2 px-1.5 hover:bg-sky-surface/70 rounded-lg text-left transition-colors"
                      >
                        <img
                          src={s.image || 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=100'}
                          alt={s.name}
                          className="h-9 w-9 rounded-lg object-cover border border-sky-border"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-sky-text truncate">{s.name}</p>
                          <p className="text-[11px] text-sky-muted truncate">{s.storeName}</p>
                        </div>
                        <span className="text-xs font-semibold text-sky-glow">
                          {formatCurrency(s.price)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {isAuthenticated && <NotificationBell />}

          <Link
            to="/profile?tab=wishlist"
            aria-label="Wishlist"
            className="relative p-2.5 rounded-full border border-sky-border bg-white text-sky-muted hover:text-sky-aqua hover:border-sky-aqua transition-colors"
          >
            <Heart className="h-4 w-4" />
            {wishlistProducts.length > 0 && (
              <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-sky-blue text-white text-[10px] font-bold flex items-center justify-center">
                {wishlistProducts.length}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            aria-label="Shopping Cart"
            className="relative p-2.5 rounded-full border border-sky-border bg-white text-sky-muted hover:text-sky-aqua hover:border-sky-aqua transition-colors"
          >
            <ShoppingCart className="h-4 w-4" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-sky-aqua text-white text-[10px] font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>

          {isAuthenticated && user ? (
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((p) => !p)}
                className="flex items-center gap-2 rounded-full border border-sky-border bg-sky-surface px-3 py-1.5 text-xs hover:border-sky-aqua transition-colors"
              >
                <span className="h-5 w-5 rounded-full bg-sky-aqua/20 text-sky-glow text-[11px] font-bold flex items-center justify-center">
                  {user.name?.charAt(0).toUpperCase()}
                </span>
                <span className="hidden sm:inline max-w-[90px] truncate text-sky-text font-medium">
                  {user.name?.split(' ')[0]}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-sky-muted" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 sky-card shadow-card py-1.5 z-50">
                  <div className="px-4 py-2 border-b border-sky-border">
                    <p className="text-xs font-semibold text-sky-text truncate">{user.name}</p>
                    <p className="text-[11px] text-sky-muted truncate capitalize">{user.role} Account</p>
                  </div>

                  {user.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-sky-glow hover:bg-sky-surface"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      Admin Console
                    </Link>
                  )}

                  {user.role === 'merchant' && (
                    <Link
                      to="/merchant"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-sky-glow hover:bg-sky-surface"
                    >
                      <Store className="h-4 w-4" />
                      Merchant Console
                    </Link>
                  )}

                  <Link
                    to="/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-sky-text hover:bg-sky-surface"
                  >
                    <User className="h-4 w-4 text-sky-muted" />
                    Profile & Orders
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-sky-error hover:bg-sky-surface text-left"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link to="/login" className="sky-btn-ghost py-1.5 px-4 text-[11px]">
                Login
              </Link>
              <Link to="/register" className="sky-btn-aqua py-1.5 px-4 text-[11px]">
                Join
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-sky-border bg-sky-surface px-4 py-5 space-y-4">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search SKY STORE..."
              className="sky-input py-2 text-xs"
            />
            <button type="submit" className="sky-btn-aqua py-2 px-4 text-xs">
              Search
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/products"
              onClick={() => setMobileOpen(false)}
              className="px-3.5 py-1.5 rounded-full bg-sky-card border border-sky-border text-xs text-sky-glow"
            >
              All Catalog
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/products?category=${cat.slug}`}
                onClick={() => setMobileOpen(false)}
                className="px-3.5 py-1.5 rounded-full bg-sky-card border border-sky-border text-xs text-sky-muted"
              >
                {cat.name}
              </Link>
            ))}
          </div>

          {!isAuthenticated && (
            <div className="flex gap-2 pt-2 border-t border-sky-border">
              <Link to="/login" onClick={() => setMobileOpen(false)} className="sky-btn-ghost flex-1">
                Login
              </Link>
              <Link to="/register" onClick={() => setMobileOpen(false)} className="sky-btn-aqua flex-1">
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
