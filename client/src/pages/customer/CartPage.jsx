import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Minus, Plus, Trash2, Tag, ArrowRight, ShoppingBag, X } from 'lucide-react';
import {
  applyCoupon,
  fetchCart,
  removeCoupon,
  removeFromCart,
  updateCartItem,
} from '../../store/slices/cartSlice';
import { useToast } from '../../hooks/useToast';
import EmptyState from '../../components/common/EmptyState';
import { PageLoader } from '../../components/common/LoadingSkeleton';
import { formatCurrency } from '../../utils/formatters';

export default function CartPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();

  const { isAuthenticated } = useSelector((state) => state.auth);
  const { items, subtotal, shippingCharge, freeShippingThreshold, discount, coupon, totalAmount, loading } =
    useSelector((state) => state.cart);

  const [couponInput, setCouponInput] = useState('');
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchCart());
    }
  }, [isAuthenticated, dispatch]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-14">
        <EmptyState
          icon={ShoppingBag}
          title="Sign in to view your cart"
          description="Your cart syncs with your SKY STORE account across devices."
          action={
            <Link to="/login" className="sky-btn-aqua">
              Login to Continue
            </Link>
          }
        />
      </div>
    );
  }

  if (loading && items.length === 0) {
    return <PageLoader label="Loading your cart..." />;
  }

  const handleQty = async (itemId, nextQty) => {
    try {
      await dispatch(updateCartItem({ itemId, quantity: nextQty })).unwrap();
    } catch (err) {
      toast.error(err);
    }
  };

  const handleRemove = async (productId) => {
    try {
      await dispatch(removeFromCart(productId)).unwrap();
      toast.info('Item removed');
    } catch (err) {
      toast.error(err);
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    try {
      await dispatch(applyCoupon(couponInput.trim())).unwrap();
      toast.success('Coupon applied');
      setCouponInput('');
    } catch (err) {
      toast.error(err);
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-sky-text mb-6">
        Shopping Cart ({items.reduce((s, i) => s + i.quantity, 0)} items)
      </h1>

      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your shopping cart is empty"
          description="Explore electronics, audio gear, and verified merchant stores."
          action={
            <Link to="/products" className="sky-btn-aqua">
              Browse Marketplace
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Items */}
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => (
              <div
                key={item._id}
                className="sky-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <Link to={`/products/${item.slug || item.productId}`} className="shrink-0">
                  <img
                    src={item.image || 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=200'}
                    alt={item.name}
                    className="h-24 w-24 rounded-xl object-cover border border-sky-border"
                  />
                </Link>

                <div className="flex-1 min-w-0">
                  <p className="text-xs text-sky-aqua font-medium">
                    Sold by {item.merchant?.storeName}
                  </p>
                  <Link
                    to={`/products/${item.slug || item.productId}`}
                    className="text-base font-semibold text-sky-text hover:text-sky-glow line-clamp-1"
                  >
                    {item.name}
                  </Link>
                  {item.selectedVariants && Object.keys(item.selectedVariants).length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-1">
                      {Object.entries(item.selectedVariants).map(([k, v]) => (
                        <span
                          key={k}
                          className="text-[11px] px-2 py-0.5 rounded bg-sky-surface border border-sky-border text-sky-muted"
                        >
                          {k}: {v}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-sm font-bold text-sky-text">
                      {formatCurrency(item.effectivePrice)}
                    </span>
                    {item.discountPrice && item.discountPrice < item.price && (
                      <span className="text-xs text-sky-muted line-through">
                        {formatCurrency(item.price)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:flex-col sm:items-end gap-3">
                  <div className="flex items-center rounded-lg border border-sky-border bg-sky-surface">
                    <button
                      type="button"
                      onClick={() => handleQty(item._id, item.quantity - 1)}
                      className="p-2 text-sky-muted hover:text-sky-text"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-3 text-xs font-semibold text-sky-text">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQty(item._id, item.quantity + 1)}
                      className="p-2 text-sky-muted hover:text-sky-text"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-sky-glow">
                      {formatCurrency(item.lineTotal)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemove(item.productId)}
                      aria-label="Remove item"
                      className="p-1.5 rounded-lg text-sky-muted hover:text-sky-error hover:bg-sky-error/10 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="lg:col-span-4">
            <div className="sky-card p-6 sticky top-24 space-y-5">
              <h2 className="text-lg font-bold text-sky-text">Order Summary</h2>

              {/* Coupon Box */}
              {coupon ? (
                <div className="flex items-center justify-between rounded-lg border border-sky-success/40 bg-sky-success/10 px-3 py-2 text-xs">
                  <span className="font-mono font-bold text-sky-success">
                    {coupon.code} applied (-{formatCurrency(discount)})
                  </span>
                  <button
                    type="button"
                    onClick={() => dispatch(removeCoupon())}
                    className="text-sky-muted hover:text-sky-text"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="h-3.5 w-3.5 text-sky-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Coupon code (e.g. SKY10)"
                      className="sky-input pl-8 py-2 text-xs uppercase font-mono"
                    />
                  </div>
                  <button type="submit" disabled={applying} className="sky-btn-ghost py-2 px-3 text-xs">
                    Apply
                  </button>
                </form>
              )}

              <div className="space-y-2.5 text-sm border-t border-sky-border pt-4">
                <div className="flex justify-between text-sky-muted">
                  <span>Subtotal</span>
                  <span className="text-sky-text font-medium">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sky-muted">
                  <span>Shipping</span>
                  <span className="text-sky-text font-medium">
                    {shippingCharge === 0 ? (
                      <span className="text-sky-success">Free</span>
                    ) : (
                      formatCurrency(shippingCharge)
                    )}
                  </span>
                </div>
                {shippingCharge > 0 && (
                  <p className="text-[11px] text-sky-muted">
                    Add {formatCurrency(Math.max(0, freeShippingThreshold - subtotal))} more for free shipping
                  </p>
                )}
                {discount > 0 && (
                  <div className="flex justify-between text-sky-success">
                    <span>Coupon Discount</span>
                    <span>-{formatCurrency(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-sky-text border-t border-sky-border pt-3">
                  <span>Total Payable</span>
                  <span className="text-sky-glow">{formatCurrency(totalAmount)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="sky-btn-aqua w-full py-3"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
