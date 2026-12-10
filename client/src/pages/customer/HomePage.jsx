import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Copy, Pause, Play, Store } from 'lucide-react';
import { categoryAPI, merchantAPI, productAPI, publicAPI } from '../../services/api';
import ProductCard from '../../components/products/ProductCard';
import { ProductGridSkeleton } from '../../components/common/LoadingSkeleton';
import RatingStars from '../../components/common/RatingStars';
import { useToast } from '../../hooks/useToast';
import { formatCurrency, formatDate, getEffectivePrice } from '../../utils/formatters';

export default function HomePage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [featured, setFeatured] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [newest, setNewest] = useState([]);
  const [categories, setCategories] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [offers, setOffers] = useState([]);

  // Editorial Showcase Carousel State (Privé by Helsi .wc pattern)
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const loadHome = async () => {
      try {
        const [featRes, bestRes, newRes, catRes, merchRes, offerRes] = await Promise.all([
          productAPI.getAll({ featured: 'true', limit: 8 }),
          productAPI.getAll({ sort: 'popular', limit: 4 }),
          productAPI.getAll({ sort: 'newest', limit: 4 }),
          categoryAPI.getAll(),
          merchantAPI.getPublic({ limit: 6 }),
          publicAPI.getActiveOffers(),
        ]);
        setFeatured(featRes.data.data.products || []);
        setBestSellers(bestRes.data.data.products || []);
        setNewest(newRes.data.data.products || []);
        setCategories(catRes.data.data.categories || []);
        setMerchants(merchRes.data.data.merchants || []);
        setOffers(offerRes.data.data.offers || []);
      } catch {
        // Handled cleanly if backend temporarily offline
      } finally {
        setLoading(false);
      }
    };
    loadHome();
  }, []);

  const carouselItems = featured.length > 0 ? featured : bestSellers;

  useEffect(() => {
    if (paused || carouselItems.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % carouselItems.length);
    }, 3800);
    return () => clearInterval(timer);
  }, [paused, carouselItems.length]);

  const copyCode = (code) => {
    navigator.clipboard?.writeText(code);
    toast.success(`Coupon ${code} copied to clipboard`);
  };

  const heroImgA =
    carouselItems[0]?.images?.[0]?.url ||
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900&auto=format&fit=crop';
  const heroImgB =
    carouselItems[1]?.images?.[0]?.url ||
    'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=900&auto=format&fit=crop';
  const heroImgC =
    carouselItems[2]?.images?.[0]?.url ||
    'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=900&auto=format&fit=crop';

  return (
    <div className="bg-sky-bg text-sky-text">
      {/* ================================================================
          1. MINIMAL & SPACIOUS EDITORIAL HERO
      ================================================================ */}
      <section className="relative min-h-[580px] h-[86svh] max-h-[820px] overflow-hidden border-b border-sky-border bg-sky-bg">
        {/* Soft ambient backdrop */}
        <div
          aria-hidden="true"
          className="absolute -inset-6 bg-cover bg-center opacity-[0.07] animate-editorial-zoom"
          style={{ backgroundImage: `url(${heroImgB})` }}
        />
        <div
          aria-hidden="true"
          className="absolute -top-24 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full blur-3xl opacity-25"
          style={{
            background:
              'radial-gradient(circle, rgba(15,118,110,0.18) 0%, rgba(20,20,19,0.04) 60%, transparent 75%)',
          }}
        />

        {/* 5 Architectural Vertical Column Hairlines */}
        <div aria-hidden="true" className="absolute inset-0 grid grid-cols-5 pointer-events-none">
          <div />
          <div className="border-l border-sky-border/80" />
          <div className="border-l border-sky-border/80" />
          <div className="border-l border-sky-border/80" />
          <div className="border-l border-sky-border/80" />
        </div>

        {/* Editorial Typography & Spacious Floating Pill Windows */}
        <div className="relative z-10 h-full max-w-7xl mx-auto px-5 sm:px-8 flex flex-col justify-between py-12 sm:py-16">
          {/* Mixed-Weight Typographic Lockup */}
          <div className="grid grid-cols-5 items-center gap-3">
            <div className="col-span-2 sm:col-span-1">
              <span className="font-serif font-black text-4xl sm:text-6xl lg:text-7xl leading-none text-sky-text tracking-tight">
                THE
              </span>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <span className="font-thinDisplay font-extralight text-4xl sm:text-6xl lg:text-7xl leading-none text-sky-muted">
                art
              </span>
            </div>
            <div className="col-span-1 flex justify-center">
              <span className="w-full max-w-[130px] py-1.5 sm:py-2 rounded-full border border-sky-aqua/50 bg-white/80 text-center font-serif font-bold text-lg sm:text-2xl text-sky-aqua">
                of
              </span>
            </div>
            <div className="col-span-5 sm:col-span-2 sm:text-right mt-1 sm:mt-0">
              <span className="font-wide font-extrabold text-2xl sm:text-4xl lg:text-5xl uppercase tracking-wide text-sky-text">
                commerce
              </span>
            </div>
          </div>

          {/* Floating Glass Pill Image Windows */}
          <div className="relative flex-1 my-6 min-h-[200px]">
            <Link
              to={`/products/${carouselItems[0]?.slug || ''}`}
              className="hidden sm:block absolute left-[61%] top-[6%] w-[24%] h-[36%] rounded-full border border-white bg-white p-1.5 overflow-hidden shadow-card group"
            >
              <img
                src={heroImgA}
                alt="Featured release"
                className="h-full w-full rounded-full object-cover animate-editorial-float"
              />
            </Link>

            <Link
              to={`/products/${carouselItems[1]?.slug || ''}`}
              className="absolute left-[4%] sm:left-[21%] top-[24%] sm:top-[30%] w-[92%] sm:w-[38%] h-[48%] rounded-full border border-white bg-white p-1.5 overflow-hidden shadow-card group"
            >
              <img
                src={heroImgB}
                alt="Creator hardware"
                className="h-full w-full rounded-full object-cover animate-editorial-float"
              />
            </Link>

            <Link
              to={`/products/${carouselItems[2]?.slug || ''}`}
              className="hidden md:block absolute left-[1%] bottom-[2%] w-[20%] h-[32%] rounded-full border border-white bg-white p-1.5 overflow-hidden shadow-card group"
            >
              <img
                src={heroImgC}
                alt="Peripherals"
                className="h-full w-full rounded-full object-cover animate-editorial-float"
              />
            </Link>
          </div>

          {/* Bottom Split: CTAs Left + Editorial Copy Right */}
          <div className="grid grid-cols-1 md:grid-cols-12 items-end gap-6">
            <div className="md:col-span-5 flex flex-wrap gap-3">
              <Link to="/products" className="sky-btn-aqua px-7 py-3.5">
                Shop Collection
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/merchant/register" className="sky-btn-ghost px-6 py-3.5">
                Become a Seller
              </Link>
            </div>

            <div className="md:col-span-7 flex flex-col md:items-end justify-end gap-1.5">
              <p className="font-wide text-[11px] leading-relaxed tracking-wider text-sky-muted max-w-md md:text-right">
                CURATED HARDWARE, AUDIO & LIVING ESSENTIALS FROM VERIFIED INDEPENDENT MERCHANTS — UNIFIED IN ONE SEAMLESS CHECKOUT.
              </p>
              <span className="font-script italic text-2xl text-sky-aqua">Sky Store</span>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          2. EDITORIAL 3D-FANNED FEATURED GALLERY CAROUSEL
      ================================================================ */}
      <section className="relative py-24 sm:py-32 overflow-hidden border-b border-sky-border">
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 mb-12">
            <h2 className="font-wide font-extrabold text-2xl sm:text-4xl leading-tight text-sky-text">
              Curated
              <br />
              featured releases
            </h2>
            <p className="font-script italic text-xl text-sky-muted max-w-xs">
              A calm gallery through flagship products, moving beyond crowded shopping lists.
            </p>
          </div>

          <div className="text-center space-y-3 mb-14">
            <h3 className="font-wide font-extrabold text-4xl sm:text-7xl lg:text-8xl tracking-wide text-sky-text">
              OUR CATALOG
            </h3>
            <p className="font-wide text-[11px] uppercase tracking-[0.22em] text-sky-muted max-w-md mx-auto">
              Thoughtful design and verified merchant craftsmanship.
            </p>
          </div>

          {/* 3D Fanned Carousel Stage */}
          {carouselItems.length > 0 && (
            <div className="relative">
              <div className="relative h-[370px] sm:h-[440px] flex items-center justify-center">
                {carouselItems.map((item, idx) => {
                  const total = carouselItems.length;
                  let offset = idx - activeSlide;
                  if (offset > total / 2) offset -= total;
                  if (offset < -total / 2) offset += total;

                  const abs = Math.abs(offset);
                  if (abs > 2) return null;

                  const translateX = offset * (typeof window !== 'undefined' && window.innerWidth < 640 ? 110 : 230);
                  const scale = offset === 0 ? 1 : abs === 1 ? 0.84 : 0.7;
                  const rotate = offset * 6;
                  const zIndex = 30 - abs * 10;
                  const opacity = offset === 0 ? 1 : abs === 1 ? 0.82 : 0.45;

                  return (
                    <Link
                      key={item._id}
                      to={`/products/${item.slug || item._id}`}
                      style={{
                        transform: `translateX(${translateX}px) scale(${scale}) rotate(${rotate}deg)`,
                        zIndex,
                        opacity,
                      }}
                      className="absolute w-[230px] sm:w-[290px] aspect-[3/4.1] rounded-[24px] overflow-hidden bg-white border border-sky-border shadow-card transition-all duration-700 ease-out group"
                    >
                      <img
                        src={item.images?.[0]?.url}
                        alt={item.name}
                        className="absolute inset-0 h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                      <span className="absolute top-3.5 left-3.5 z-10 px-3 py-1 rounded-full bg-white/90 backdrop-blur-md border border-sky-border font-wide text-[10px] font-semibold uppercase tracking-wider text-sky-text">
                        {item.merchantId?.storeName || 'Featured'}
                      </span>
                      <div className="absolute bottom-4 left-4 right-4 z-10 text-white">
                        <p className="font-thinDisplay uppercase tracking-[0.06em] text-sm line-clamp-1">
                          {item.name}
                        </p>
                        <p className="font-wide text-xs font-bold text-white/90 mt-1">
                          {formatCurrency(getEffectivePrice(item))}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Carousel Pill Controls */}
              <div className="flex items-center justify-center gap-3 mt-8">
                <button
                  type="button"
                  onClick={() =>
                    setActiveSlide((prev) => (prev - 1 + carouselItems.length) % carouselItems.length)
                  }
                  aria-label="Previous featured product"
                  className="h-12 px-5 rounded-full border border-sky-border bg-white hover:border-sky-aqua text-sky-text transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className="h-12 px-6 rounded-full border border-sky-border bg-white hover:border-sky-aqua font-wide text-xs uppercase tracking-wider text-sky-text inline-flex items-center gap-2 transition-colors"
                >
                  {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  {paused ? 'Play' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSlide((prev) => (prev + 1) % carouselItems.length)}
                  aria-label="Next featured product"
                  className="h-12 px-5 rounded-full border border-sky-border bg-white hover:border-sky-aqua text-sky-text transition-colors"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          <div className="flex justify-center mt-12">
            <Link to="/products" className="sky-btn-ghost px-8 py-3">
              View all products →
            </Link>
          </div>
        </div>
      </section>

      {/* ================================================================
          3. NUMBERED EDITORIAL CATEGORY DIRECTORY (.svc 01 / 02 / 03...)
      ================================================================ */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-24 border-b border-sky-border">
        <div className="flex items-end justify-between mb-10">
          <h2 className="font-wide font-extrabold text-xs uppercase tracking-[0.22em] text-sky-aqua">
            Categories Directory
          </h2>
          <Link to="/products" className="font-script italic text-lg text-sky-muted hover:text-sky-aqua">
            Browse full index →
          </Link>
        </div>

        <ul className="divide-y divide-sky-border border-y border-sky-border">
          {categories.map((cat, idx) => (
            <li key={cat._id}>
              <Link
                to={`/products?category=${cat.slug}`}
                className="group flex flex-wrap md:flex-nowrap items-baseline gap-4 md:gap-8 py-7 sm:py-9 transition-colors hover:bg-sky-surface/60 px-3"
              >
                <span className="font-wide text-xs tracking-[0.2em] text-sky-aqua w-8 shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3 className="font-wide font-extrabold text-2xl sm:text-4xl lg:text-5xl text-sky-text group-hover:text-sky-aqua transition-colors">
                  {cat.name}
                </h3>
                <p className="md:ml-auto font-wide text-[11px] text-sky-muted max-w-xs leading-relaxed">
                  {cat.description || 'Explore verified hardware & creator essentials'}
                </p>
                <ArrowRight className="h-5 w-5 text-sky-muted group-hover:text-sky-aqua group-hover:translate-x-1 transition-all shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ================================================================
          4. TRENDING & BEST SELLERS GALLERY GRID
      ================================================================ */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-24 space-y-10 border-b border-sky-border">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-script italic text-xl text-sky-aqua">Most Collected</p>
            <h2 className="font-wide font-extrabold text-2xl sm:text-4xl text-sky-text mt-1">
              Trending & Best Sellers
            </h2>
          </div>
          <Link to="/products?sort=popular" className="sky-btn-ghost py-2.5 px-6">
            See Top Sellers →
          </Link>
        </div>

        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            {bestSellers.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* ================================================================
          5. SPECIAL OFFERS & PROMO VOUCHERS
      ================================================================ */}
      {offers.length > 0 && (
        <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20">
          <div className="rounded-[28px] bg-sky-surface border border-sky-border p-8 sm:p-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="font-script italic text-xl text-sky-aqua">Private Privileges</p>
                <h2 className="font-wide font-extrabold text-2xl sm:text-3xl text-sky-text">
                  Active Marketplace Vouchers
                </h2>
              </div>
              <Link to="/products?onSale=true" className="sky-btn-aqua">
                Shop Discounted Deals
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {offers.map((offer) => (
                <div
                  key={offer._id}
                  className="rounded-2xl bg-white border border-dashed border-sky-aqua/40 p-6 flex flex-col justify-between gap-4 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-bold text-sky-aqua bg-teal-50 border border-teal-200 px-3.5 py-1 rounded-full">
                        {offer.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyCode(offer.code)}
                        className="text-xs text-sky-muted hover:text-sky-aqua inline-flex items-center gap-1"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </button>
                    </div>
                    <p className="text-xs text-sky-text mt-3.5 leading-relaxed">{offer.description}</p>
                  </div>
                  <p className="text-[11px] text-sky-muted">
                    Min order {formatCurrency(offer.minimumOrderValue)} · Valid until{' '}
                    {formatDate(offer.expiryDate)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================================================================
          6. FEATURED MERCHANTS & NEWLY ADDED
      ================================================================ */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-24 space-y-24">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-script italic text-xl text-sky-aqua">Independent Houses</p>
              <h2 className="font-wide font-extrabold text-2xl sm:text-4xl text-sky-text">
                Verified Merchant Storefronts
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {merchants.map((m) => (
              <Link
                key={m._id}
                to={`/store/${m.storeSlug || m._id}`}
                className="group rounded-[22px] bg-white border border-sky-border hover:border-sky-aqua/50 hover:shadow-card p-7 space-y-4 transition-all"
              >
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-2xl border border-sky-border overflow-hidden bg-sky-surface flex items-center justify-center shrink-0">
                    {m.logo?.url ? (
                      <img src={m.logo.url} alt={m.storeName} className="h-full w-full object-cover" />
                    ) : (
                      <Store className="h-6 w-6 text-sky-aqua" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-wide text-base font-bold text-sky-text group-hover:text-sky-aqua truncate">
                      {m.storeName}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <RatingStars rating={m.rating} count={m.totalReviews} />
                      <span className="text-xs text-sky-muted">· {m.productCount} items</span>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-sky-muted line-clamp-2 leading-relaxed">{m.description}</p>
                <span className="inline-flex items-center gap-1 font-wide text-[11px] uppercase tracking-wider text-sky-aqua">
                  Enter Storefront <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-script italic text-xl text-sky-aqua">Fresh Arrivals</p>
              <h2 className="font-wide font-extrabold text-2xl sm:text-4xl text-sky-text">
                Newly Added Hardware
              </h2>
            </div>
            <Link to="/products?sort=newest" className="sky-btn-ghost py-2.5 px-6">
              View All Arrivals →
            </Link>
          </div>
          {loading ? (
            <ProductGridSkeleton count={4} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
              {newest.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
