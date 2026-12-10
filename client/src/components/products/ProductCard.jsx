import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Heart, ShoppingCart } from 'lucide-react';
import SpotlightCard from '../reactbits/SpotlightCard';
import RatingStars from '../common/RatingStars';
import { addToCart } from '../../store/slices/cartSlice';
import { addToWishlist, removeFromWishlist } from '../../store/slices/wishlistSlice';
import { useToast } from '../../hooks/useToast';
import { calcDiscountPercent, formatCurrency, getEffectivePrice } from '../../utils/formatters';

export default function ProductCard({ product }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();

  const { isAuthenticated } = useSelector((state) => state.auth);
  const wishlistProducts = useSelector((state) => state.wishlist.products);

  const isWishlisted = wishlistProducts.some((p) => (p._id || p) === product._id);
  const effectivePrice = getEffectivePrice(product);
  const discountPct = calcDiscountPercent(product.price, product.discountPrice);
  const imageUrl =
    product.images?.[0]?.url ||
    'https://images.unsplash.com/photo-1518770660439-4636190af475?w=600&auto=format&fit=crop';

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.info('Please sign in to save items to your wishlist');
      navigate('/login');
      return;
    }
    try {
      if (isWishlisted) {
        await dispatch(removeFromWishlist(product._id)).unwrap();
        toast.info('Removed from wishlist');
      } else {
        await dispatch(addToWishlist(product._id)).unwrap();
        toast.success('Added to wishlist');
      }
    } catch (err) {
      toast.error(err);
    }
  };

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.info('Please sign in to add items to your cart');
      navigate('/login');
      return;
    }
    const defaultVariants = {};
    (product.variants || []).forEach((v) => {
      if (v.options?.[0]) defaultVariants[v.name] = v.options[0];
    });
    try {
      await dispatch(
        addToCart({ productId: product._id, quantity: 1, selectedVariants: defaultVariants })
      ).unwrap();
      toast.success('Added to cart');
    } catch (err) {
      toast.error(err);
    }
  };

  return (
    <SpotlightCard className="group flex flex-col h-full">
      <Link to={`/products/${product.slug || product._id}`} className="flex flex-col h-full p-5">
        {/* Clean Minimal Product Frame */}
        <div className="relative aspect-[4/4.2] w-full overflow-hidden rounded-xl bg-sky-surface mb-4">
          <img
            src={imageUrl}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />

          {discountPct > 0 && (
            <span className="absolute top-3 left-3 rounded-full bg-white/90 backdrop-blur-sm border border-sky-border px-3 py-1 font-wide text-[10px] font-bold uppercase tracking-wider text-sky-aqua">
              -{discountPct}%
            </span>
          )}

          <button
            type="button"
            onClick={handleWishlist}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`absolute top-3 right-3 h-8 w-8 rounded-full border backdrop-blur-sm flex items-center justify-center transition-colors ${
              isWishlisted
                ? 'bg-rose-50 border-rose-200 text-sky-error'
                : 'bg-white/90 border-sky-border text-sky-muted hover:text-sky-aqua hover:border-sky-aqua'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
        </div>

        <p className="font-thinDisplay uppercase tracking-[0.12em] text-[11px] text-sky-muted truncate mb-1">
          {product.merchantId?.storeName || 'Verified Seller'}
        </p>

        <h3 className="text-sm font-semibold text-sky-text line-clamp-2 group-hover:text-sky-aqua transition-colors mb-2.5 leading-snug">
          {product.name}
        </h3>

        <div className="mb-4">
          <RatingStars rating={product.averageRating} count={product.totalReviews} />
        </div>

        <div className="mt-auto pt-3 flex items-center justify-between gap-3 border-t border-sky-border">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-bold text-sky-text">{formatCurrency(effectivePrice)}</span>
            {discountPct > 0 && (
              <span className="text-xs text-sky-muted line-through">
                {formatCurrency(product.price)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={handleAddToCart}
            className={`rounded-full px-4 py-2 font-wide text-[10px] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 transition-all ${
              product.stock > 0
                ? 'bg-sky-surface border border-sky-border hover:border-sky-aqua hover:bg-sky-aqua hover:text-white text-sky-text'
                : 'bg-sky-surface/60 border border-sky-border text-sky-muted cursor-not-allowed'
            }`}
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            {product.stock > 0 ? 'Add' : 'Sold Out'}
          </button>
        </div>
      </Link>
    </SpotlightCard>
  );
}
