import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MapPin, Store } from 'lucide-react';
import { merchantAPI } from '../../services/api';
import { PageLoader } from '../../components/common/LoadingSkeleton';
import RatingStars from '../../components/common/RatingStars';
import ProductCard from '../../components/products/ProductCard';
import EmptyState from '../../components/common/EmptyState';
import { formatDate } from '../../utils/formatters';

export default function MerchantStorePage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    merchantAPI
      .getStorefront(id, selectedCategory ? { category: selectedCategory } : {})
      .then((res) => setData(res.data.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [id, selectedCategory]);

  if (loading) return <PageLoader label="Loading merchant storefront..." />;
  if (!data?.merchant) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyState title="Storefront unavailable" description="This merchant store was not found." />
      </div>
    );
  }

  const { merchant, products, categories, reviews } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Banner & Store Header */}
      <div className="sky-card overflow-hidden">
        <div className="h-44 sm:h-56 bg-sky-surface relative">
          {merchant.banner?.url && (
            <img src={merchant.banner.url} alt={merchant.storeName} className="h-full w-full object-cover opacity-70" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-sky-card via-sky-card/30 to-transparent" />
        </div>
        <div className="p-6 -mt-12 relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-end gap-4">
            <div className="h-20 w-20 rounded-2xl border-2 border-sky-aqua bg-sky-surface overflow-hidden flex items-center justify-center shrink-0">
              {merchant.logo?.url ? (
                <img src={merchant.logo.url} alt={merchant.storeName} className="h-full w-full object-cover" />
              ) : (
                <Store className="h-8 w-8 text-sky-aqua" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-sky-text">{merchant.storeName}</h1>
              <div className="flex flex-wrap items-center gap-3 mt-1">
                <RatingStars rating={merchant.rating} count={merchant.totalReviews} />
                {merchant.businessAddress?.city && (
                  <span className="text-xs text-sky-muted inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-sky-aqua" />
                    {merchant.businessAddress.city}, {merchant.businessAddress.state}
                  </span>
                )}
              </div>
            </div>
          </div>
          <span className="text-xs px-3 py-1.5 rounded-full bg-sky-success/15 text-sky-success border border-sky-success/30 w-fit">
            Verified SKY STORE Seller
          </span>
        </div>
        {merchant.description && (
          <p className="px-6 pb-6 text-sm text-sky-muted max-w-3xl">{merchant.description}</p>
        )}
      </div>

      {/* Store Categories Filter */}
      {categories?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('')}
            className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              selectedCategory === ''
                ? 'bg-sky-aqua text-sky-bg border-sky-aqua'
                : 'bg-sky-surface text-sky-muted border-sky-border hover:text-sky-text'
            }`}
          >
            All Store Products
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => setSelectedCategory(cat._id)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                selectedCategory === cat._id
                  ? 'bg-sky-aqua text-sky-bg border-sky-aqua'
                  : 'bg-sky-surface text-sky-muted border-sky-border hover:text-sky-text'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {/* Products */}
      <section>
        <h2 className="text-xl font-bold text-sky-text mb-5">Available Products ({products.length})</h2>
        {products.length === 0 ? (
          <EmptyState title="No products listed in this category yet" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {products.map((p) => (
              <ProductCard key={p._id} product={{ ...p, merchantId: merchant }} />
            ))}
          </div>
        )}
      </section>

      {/* Store Reviews */}
      {reviews?.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-sky-text">Customer Feedback</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((rev) => (
              <div key={rev._id} className="sky-card p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-sky-text">{rev.customerId?.name}</span>
                  <RatingStars rating={rev.rating} />
                </div>
                <p className="text-xs text-sky-aqua">{rev.productId?.name}</p>
                <p className="text-sm text-sky-muted">{rev.comment}</p>
                <p className="text-[11px] text-sky-muted/70">{formatDate(rev.createdAt)}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
