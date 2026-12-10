export const formatCurrency = (amount = 0) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
};

export const calcDiscountPercent = (price, discountPrice) => {
  if (!discountPrice || discountPrice >= price || price <= 0) return 0;
  return Math.round(((price - discountPrice) / price) * 100);
};

export const getEffectivePrice = (product) => {
  if (!product) return 0;
  return product.discountPrice && product.discountPrice < product.price
    ? product.discountPrice
    : product.price;
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const STATUS_STYLES = {
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  captured: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  created: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-teal-50 text-teal-800 border-teal-200',
  processing: 'bg-teal-50 text-teal-800 border-teal-200',
  partially_shipped: 'bg-teal-50 text-teal-800 border-teal-200',
  shipped: 'bg-sky-surface text-sky-text border-sky-border',

  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  suspended: 'bg-rose-50 text-rose-700 border-rose-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
  archived: 'bg-stone-100 text-stone-600 border-stone-200',
  refunded: 'bg-purple-50 text-purple-700 border-purple-200',
};
