import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { categoryAPI, merchantAPI, productAPI } from '../../services/api';
import ProductCard from '../../components/products/ProductCard';
import { ProductGridSkeleton } from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';

export default function ProductListingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filters = {
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    brand: searchParams.get('brand') || '',
    merchantId: searchParams.get('merchantId') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    rating: searchParams.get('rating') || '',
    onSale: searchParams.get('onSale') || '',
    sort: searchParams.get('sort') || 'newest',
    page: Number(searchParams.get('page')) || 1,
  };

  useEffect(() => {
    Promise.all([categoryAPI.getAll(), merchantAPI.getPublic({ limit: 24 })])
      .then(([catRes, merchRes]) => {
        setCategories(catRes.data.data.categories || []);
        setMerchants(merchRes.data.data.merchants || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = {};
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== '' && v !== null) params[k] = v;
    });
    params.limit = 12;

    productAPI
      .getAll(params)
      .then((res) => {
        setProducts(res.data.data.products || []);
        setBrands(res.data.data.brands || []);
        setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [searchParams]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams({});
  };

  const filterPanel = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-sky-text uppercase tracking-wider">Filters</h3>
        <button
          type="button"
          onClick={clearAllFilters}
          className="text-xs text-sky-aqua hover:text-sky-glow"
        >
          Reset all
        </button>
      </div>

      {/* Category */}
      <div>
        <label className="block text-xs font-semibold text-sky-muted mb-2">Category</label>
        <select
          value={filters.category}
          onChange={(e) => updateParam('category', e.target.value)}
          className="sky-input text-xs"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div>
        <label className="block text-xs font-semibold text-sky-muted mb-2">Price Range (₹)</label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={filters.minPrice}
            onChange={(e) => updateParam('minPrice', e.target.value)}
            className="sky-input text-xs"
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={filters.maxPrice}
            onChange={(e) => updateParam('maxPrice', e.target.value)}
            className="sky-input text-xs"
          />
        </div>
      </div>

      {/* Brand */}
      <div>
        <label className="block text-xs font-semibold text-sky-muted mb-2">Brand</label>
        <select
          value={filters.brand}
          onChange={(e) => updateParam('brand', e.target.value)}
          className="sky-input text-xs"
        >
          <option value="">All Brands</option>
          {brands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      {/* Merchant */}
      <div>
        <label className="block text-xs font-semibold text-sky-muted mb-2">Merchant Store</label>
        <select
          value={filters.merchantId}
          onChange={(e) => updateParam('merchantId', e.target.value)}
          className="sky-input text-xs"
        >
          <option value="">All Verified Merchants</option>
          {merchants.map((m) => (
            <option key={m._id} value={m._id}>
              {m.storeName}
            </option>
          ))}
        </select>
      </div>

      {/* Minimum Rating */}
      <div>
        <label className="block text-xs font-semibold text-sky-muted mb-2">Minimum Rating</label>
        <select
          value={filters.rating}
          onChange={(e) => updateParam('rating', e.target.value)}
          className="sky-input text-xs"
        >
          <option value="">Any Rating</option>
          <option value="4">4★ & above</option>
          <option value="3">3★ & above</option>
        </select>
      </div>

      {/* On Sale */}
      <label className="flex items-center gap-2.5 text-xs text-sky-text cursor-pointer">
        <input
          type="checkbox"
          checked={filters.onSale === 'true'}
          onChange={(e) => updateParam('onSale', e.target.checked ? 'true' : '')}
          className="rounded border-sky-border bg-sky-bg text-sky-aqua focus:ring-sky-aqua"
        />
        Discounted Deals Only
      </label>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-sky-text">
            {filters.search ? `Results for "${filters.search}"` : 'Marketplace Catalog'}
          </h1>
          <p className="text-xs text-sky-muted mt-1">{pagination.total} products available</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden sky-btn-ghost py-2 px-3 text-xs"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>

          <select
            value={filters.sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="sky-input w-48 py-2 text-xs bg-sky-surface"
          >
            <option value="newest">Newest Arrivals</option>
            <option value="popular">Popularity / Best Selling</option>
            <option value="rating">Highest Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sky-card p-5 sticky top-28">{filterPanel}</div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : products.length === 0 ? (
            <EmptyState
              title="No matching products found"
              description="Try clearing some filters or searching for a different keyword."
              action={
                <button type="button" onClick={clearAllFilters} className="sky-btn-aqua text-xs">
                  Clear All Filters
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={(p) => updateParam('page', String(p))}
              />
            </>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 w-80 max-w-full bg-sky-surface border-l border-sky-border p-5 overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-sky-border">
              <span className="text-sm font-bold text-sky-text">Filter Catalog</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1 text-sky-muted hover:text-sky-text"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
