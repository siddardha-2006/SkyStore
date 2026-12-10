import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit3, Archive, Package } from 'lucide-react';
import { productAPI } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { formatCurrency } from '../../utils/formatters';

export default function MerchantProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const loadProducts = async () => {
    setLoading(true);
    try {
      const res = await productAPI.getMerchantOwn();
      setProducts(res.data.data.products || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleArchive = async (id) => {
    try {
      await productAPI.remove(id);
      toast.info('Product archived');
      loadProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-sky-text">My Products</h1>
          <p className="text-xs text-sky-muted mt-0.5">Manage your catalog, pricing, and stock</p>
        </div>
        <Link to="/merchant/products/new" className="sky-btn-aqua text-xs">
          <Plus className="h-4 w-4" />
          Add Product
        </Link>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : products.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products in your catalog yet"
          action={
            <Link to="/merchant/products/new" className="sky-btn-aqua text-xs">
              Create First Product
            </Link>
          }
        />
      ) : (
        <div className="sky-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sky-border text-xs uppercase text-sky-muted bg-sky-surface/60">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Sold</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-border/60">
              {products.map((p) => (
                <tr key={p._id} className="hover:bg-sky-surface/40">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.images?.[0]?.url}
                        alt=""
                        className="h-10 w-10 rounded-lg object-cover border border-sky-border"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-sky-text truncate max-w-[220px]">{p.name}</p>
                        <p className="text-xs text-sky-muted">{p.brand}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-sky-muted">{p.categoryId?.name}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-sky-text">
                      {formatCurrency(p.discountPrice || p.price)}
                    </p>
                    {p.discountPrice && (
                      <p className="text-[11px] text-sky-muted line-through">
                        {formatCurrency(p.price)}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`font-semibold ${
                        p.stock <= (p.lowStockThreshold ?? 5) ? 'text-amber-600' : 'text-sky-text'
                      }`}
                    >
                      {p.stock}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sky-muted">{p.soldCount}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        to={`/merchant/products/${p._id}/edit`}
                        className="p-1.5 rounded-lg border border-sky-border text-sky-muted hover:text-sky-glow"
                        title="Edit product"
                      >
                        <Edit3 className="h-4 w-4" />
                      </Link>
                      {p.status !== 'archived' && (
                        <button
                          type="button"
                          onClick={() => handleArchive(p._id)}
                          className="p-1.5 rounded-lg border border-sky-border text-sky-muted hover:text-sky-error"
                          title="Archive product"
                        >
                          <Archive className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
