import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ShoppingCart,
  Zap,
  Heart,
  Store,
  CheckCircle2,
  AlertTriangle,
  Minus,
  Plus,
  Star,
} from 'lucide-react';
import { productAPI, reviewAPI } from '../../services/api';
import { addToCart } from '../../store/slices/cartSlice';
import { addToWishlist, removeFromWishlist } from '../../store/slices/wishlistSlice';
import { useToast } from '../../hooks/useToast';
import { PageLoader } from '../../components/common/LoadingSkeleton';
import RatingStars from '../../components/common/RatingStars';
import ProductCard from '../../components/products/ProductCard';
import { calcDiscountPercent, formatCurrency, formatDate, getEffectivePrice } from '../../utils/formatters';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const toast = useToast();

  const { isAuthenticated } = useSelector((state) => state.auth);
  const wishlistProducts = useSelector((state) => state.wishlist.products);

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariants, setSelectedVariants] = useState({});
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);

  // Review form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await productAPI.getById(id);
      const prod = res.data.data.product;
      setProduct(prod);
      setRelated(res.data.data.relatedProducts || []);
      setSelectedImage(0);

      const defaults = {};
      (prod.variants || []).forEach((v) => {
        if (v.options?.[0]) defaults[v.name] = v.options[0];
      });
      setSelectedVariants(defaults);

      const revRes = await reviewAPI.getForProduct(prod._id);
      setReviews(revRes.data.data.reviews || []);
    } catch {
      setProduct(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  if (loading) return <PageLoader label="Loading product specifications..." />;

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-3">
        <h2 className="text-xl font-bold text-sky-text">Product not found</h2>
        <Link to="/products" className="sky-btn-aqua inline-flex">
          Back to Catalog
        </Link>
      </div>
    );
  }

  const effectivePrice = getEffectivePrice(product);
  const discountPct = calcDiscountPercent(product.price, product.discountPrice);
  const isWishlisted = wishlistProducts.some((p) => (p._id || p) === product._id);

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      toast.info('Please sign in to add items to your cart');
      return navigate('/login');
    }
    try {
      await dispatch(
        addToCart({ productId: product._id, quantity, selectedVariants })
      ).unwrap();
      toast.success('Added to shopping cart');
    } catch (err) {
      toast.error(err);
    }
  };

  const handleBuyNow = async () => {
    if (!isAuthenticated) {
      toast.info('Please sign in to proceed to checkout');
      return navigate('/login');
    }
    navigate('/checkout', {
      state: {
        directItem: {
          productId: product._id,
          name: product.name,
          image: product.images?.[0]?.url || '',
          effectivePrice,
          quantity,
          selectedVariants,
          merchant: product.merchantId,
        },
      },
    });
  };

  const handleWishlist = async () => {
    if (!isAuthenticated) return navigate('/login');
    try {
      if (isWishlisted) {
        await dispatch(removeFromWishlist(product._id)).unwrap();
        toast.info('Removed from wishlist');
      } else {
        await dispatch(addToWishlist(product._id)).unwrap();
        toast.success('Saved to wishlist');
      }
    } catch (err) {
      toast.error(err);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) return navigate('/login');
    setSubmittingReview(true);
    try {
      const fd = new FormData();
      fd.append('productId', product._id);
      fd.append('rating', rating);
      fd.append('comment', comment);
      await reviewAPI.create(fd);
      toast.success('Review published');
      setComment('');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-14">
      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Image Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="aspect-square rounded-2xl overflow-hidden bg-sky-surface border border-sky-border">
            <img
              src={product.images?.[selectedImage]?.url || product.images?.[0]?.url}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>
          {product.images?.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  className={`h-20 w-20 rounded-xl overflow-hidden border-2 shrink-0 transition-colors ${
                    selectedImage === idx ? 'border-sky-aqua' : 'border-sky-border opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Buy Box */}
        <div className="lg:col-span-6 space-y-5">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <Link
              to={`/products?category=${product.categoryId?.slug}`}
              className="px-2.5 py-1 rounded-full bg-sky-surface border border-sky-border text-sky-aqua"
            >
              {product.categoryId?.name}
            </Link>
            <span className="text-sky-muted">Brand: <strong className="text-sky-text">{product.brand}</strong></span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-sky-text">{product.name}</h1>

          <div className="flex flex-wrap items-center gap-4">
            <RatingStars rating={product.averageRating} count={product.totalReviews} size="lg" />
            <span className="text-xs text-sky-muted">{product.soldCount} sold</span>
          </div>

          {/* Price Block */}
          <div className="sky-card p-4 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold text-sky-text">{formatCurrency(effectivePrice)}</span>
            {discountPct > 0 && (
              <>
                <span className="text-base text-sky-muted line-through">
                  {formatCurrency(product.price)}
                </span>
                <span className="rounded-full bg-sky-aqua/15 border border-sky-aqua/30 px-2.5 py-0.5 text-xs font-bold text-sky-glow">
                  Save {discountPct}%
                </span>
              </>
            )}
          </div>

          {/* Stock Status */}
          <div className="flex items-center gap-2 text-sm">
            {product.stock > 0 ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-sky-success" />
                <span className="text-sky-success font-medium">
                  In Stock ({product.stock} units available)
                </span>
              </>
            ) : (
              <>
                <AlertTriangle className="h-4 w-4 text-sky-error" />
                <span className="text-sky-error font-medium">Currently Out of Stock</span>
              </>
            )}
          </div>

          <p className="text-sm text-sky-muted leading-relaxed">{product.description}</p>

          {/* Variants */}
          {product.variants?.length > 0 && (
            <div className="space-y-3 pt-2">
              {product.variants.map((variant) => (
                <div key={variant.name}>
                  <p className="text-xs font-semibold text-sky-muted mb-2">{variant.name}</p>
                  <div className="flex flex-wrap gap-2">
                    {(variant.options || []).map((opt) => {
                      const active = selectedVariants[variant.name] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setSelectedVariants((prev) => ({ ...prev, [variant.name]: opt }))
                          }
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                            active
                              ? 'border-sky-aqua bg-sky-aqua/15 text-sky-glow'
                              : 'border-sky-border bg-sky-surface text-sky-muted hover:text-sky-text'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center rounded-lg border border-sky-border bg-sky-surface">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-3 text-sky-muted hover:text-sky-text"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="px-4 text-sm font-semibold text-sky-text">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stock || 1, q + 1))}
                className="p-3 text-sky-muted hover:text-sky-text"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={handleAddToCart}
              className="sky-btn-ghost flex-1 py-3"
            >
              <ShoppingCart className="h-4 w-4 text-sky-aqua" />
              Add to Cart
            </button>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={handleBuyNow}
              className="sky-btn-aqua flex-1 py-3"
            >
              <Zap className="h-4 w-4" />
              Buy Now
            </button>

            <button
              type="button"
              onClick={handleWishlist}
              aria-label="Toggle wishlist"
              className={`p-3 rounded-lg border transition-colors ${
                isWishlisted
                  ? 'border-sky-error/50 bg-sky-error/15 text-sky-error'
                  : 'border-sky-border bg-sky-surface text-sky-muted hover:text-sky-glow'
              }`}
            >
              <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Merchant Info Card */}
          {product.merchantId && (
            <Link
              to={`/store/${product.merchantId.storeSlug || product.merchantId._id}`}
              className="sky-surface p-4 flex items-center justify-between gap-4 hover:border-sky-aqua/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-xl bg-sky-card border border-sky-border flex items-center justify-center overflow-hidden">
                  {product.merchantId.logo?.url ? (
                    <img src={product.merchantId.logo.url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Store className="h-5 w-5 text-sky-aqua" />
                  )}
                </div>
                <div>
                  <p className="text-xs text-sky-muted">Sold & Fulfilled by</p>
                  <p className="text-sm font-bold text-sky-text">{product.merchantId.storeName}</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-sky-aqua">Visit Store →</span>
            </Link>
          )}
        </div>
      </div>

      {/* Specifications */}
      {product.specifications?.length > 0 && (
        <section className="sky-card p-6">
          <h2 className="text-lg font-bold text-sky-text mb-4">Technical Specifications</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {product.specifications.map((spec, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between rounded-lg bg-sky-surface border border-sky-border/70 px-4 py-2.5 text-sm"
              >
                <span className="text-sky-muted">{spec.key}</span>
                <span className="font-medium text-sky-text">{spec.value}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Verified Customer Reviews */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 sky-card p-6 h-fit">
          <h2 className="text-lg font-bold text-sky-text mb-1">Write a Review</h2>
          <p className="text-xs text-sky-muted mb-4">
            Verified buyers who have purchased this product can submit ratings and feedback.
          </p>
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div>
              <label className="block text-xs text-sky-muted mb-1.5">Your Rating</label>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        star <= rating ? 'fill-amber-400 text-amber-400' : 'text-sky-border'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs text-sky-muted mb-1.5">Review Comment</label>
              <textarea
                rows={4}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share build quality, performance, and delivery experience..."
                className="sky-input"
              />
            </div>
            <button type="submit" disabled={submittingReview} className="sky-btn-aqua w-full">
              {submittingReview ? 'Submitting...' : 'Submit Verified Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-lg font-bold text-sky-text">Customer Reviews ({reviews.length})</h2>
          {reviews.length === 0 ? (
            <div className="sky-card p-6 text-sm text-sky-muted">
              No reviews yet for this product.
            </div>
          ) : (
            reviews.map((rev) => (
              <div key={rev._id} className="sky-card p-5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-full bg-sky-blue/25 text-sky-glow text-xs font-bold flex items-center justify-center">
                      {rev.customerId?.name?.charAt(0) || 'U'}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-sky-text">
                        {rev.customerId?.name || 'Verified Buyer'}
                      </p>
                      <p className="text-[11px] text-sky-muted">{formatDate(rev.createdAt)}</p>
                    </div>
                  </div>
                  <RatingStars rating={rev.rating} />
                </div>
                <p className="text-sm text-sky-text/90">{rev.comment}</p>
                {rev.merchantReply?.comment && (
                  <div className="mt-2 rounded-lg bg-sky-surface border border-sky-border p-3 text-xs">
                    <p className="font-semibold text-sky-aqua mb-0.5">Merchant Reply</p>
                    <p className="text-sky-muted">{rev.merchantReply.comment}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-sky-text mb-5">Related Products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
