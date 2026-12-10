import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, CreditCard, ArrowRight } from 'lucide-react';
import { publicAPI } from '../../services/api';
import { useToast } from '../../hooks/useToast';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      await publicAPI.subscribeNewsletter(email.trim());
      toast.success('Subscribed to SKY STORE editorial releases');
      setEmail('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Subscription failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="relative bg-sky-surface border-t border-sky-border mt-24 overflow-hidden">
      {/* Monumental Editorial Watermark (Privé .mega pattern) */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none text-center pt-12 pb-2 overflow-hidden"
      >
        <span className="font-wide font-extrabold text-[14vw] sm:text-[11vw] leading-[0.85] tracking-tight text-sky-text/[0.045] block">
          SKY STORE
        </span>
      </div>

      {/* Trust Strip */}
      <div className="border-y border-sky-border/70 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-sky-card border border-sky-border flex items-center justify-center text-sky-aqua">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="font-wide text-xs font-bold uppercase tracking-wider text-sky-text">
                Verified Merchants
              </p>
              <p className="text-xs text-sky-muted">Every seller vetted by SKY STORE governance</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-sky-card border border-sky-border flex items-center justify-center text-sky-aqua">
              <CreditCard className="h-4 w-4" />
            </div>
            <div>
              <p className="font-wide text-xs font-bold uppercase tracking-wider text-sky-text">
                Encrypted Razorpay Checkout
              </p>
              <p className="text-xs text-sky-muted">UPI, Cards, NetBanking & Cash on Delivery</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-sky-card border border-sky-border flex items-center justify-center text-sky-aqua">
              <Truck className="h-4 w-4" />
            </div>
            <div>
              <p className="font-wide text-xs font-bold uppercase tracking-wider text-sky-text">
                Multi-Vendor Split
              </p>
              <p className="text-xs text-sky-muted">Track every merchant shipment independently</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-3">
          <div className="flex items-baseline gap-1.5">
            <span className="font-serif italic font-black text-2xl text-sky-text">Sky</span>
            <span className="font-thinDisplay uppercase tracking-[0.26em] text-xs text-sky-aqua">
              Store
            </span>
          </div>
          <p className="text-xs text-sky-muted leading-relaxed">
            Bespoke multi-vendor hardware marketplace shaped with restraint, verified merchants, and transparent fulfillment.
          </p>
        </div>

        <div>
          <h4 className="font-wide text-xs font-bold uppercase tracking-wider text-sky-text mb-3">
            Catalog
          </h4>
          <ul className="space-y-2 text-xs text-sky-muted">
            <li><Link to="/products" className="hover:text-sky-glow">All Products</Link></li>
            <li><Link to="/products?onSale=true" className="hover:text-sky-glow">Active Offers</Link></li>
            <li><Link to="/products?sort=popular" className="hover:text-sky-glow">Best Sellers</Link></li>
            <li><Link to="/cart" className="hover:text-sky-glow">Shopping Bag</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-wide text-xs font-bold uppercase tracking-wider text-sky-text mb-3">
            Sell & Account
          </h4>
          <ul className="space-y-2 text-xs text-sky-muted">
            <li><Link to="/merchant/register" className="hover:text-sky-glow">Become a Merchant</Link></li>
            <li><Link to="/merchant" className="hover:text-sky-glow">Merchant Console</Link></li>
            <li><Link to="/profile?tab=orders" className="hover:text-sky-glow">Order Tracking</Link></li>
            <li><Link to="/profile" className="hover:text-sky-glow">Account Profile</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-wide text-xs font-bold uppercase tracking-wider text-sky-text mb-3">
            Editorial Dispatch
          </h4>
          <p className="text-xs text-sky-muted mb-3">
            Receive new brand launches and private promo codes.
          </p>
          <form onSubmit={handleSubscribe} className="flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="sky-input rounded-full py-2 px-4 text-xs"
            />
            <button
              type="submit"
              disabled={submitting}
              aria-label="Subscribe to newsletter"
              className="sky-btn-aqua px-3.5 py-2 shrink-0"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

      <div className="relative z-10 border-t border-sky-border/70 py-5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-sky-muted">
          <p>© {new Date().getFullYear()} SKY STORE Marketplace.</p>
          <div className="flex items-center gap-4 font-wide text-[10px] uppercase tracking-widest">
            <span>Privacy</span>
            <span>Terms</span>
            <span>Seller Policy</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
