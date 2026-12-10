import { useEffect, useState } from 'react';
import { Save, AlertTriangle } from 'lucide-react';
import { productAPI } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import StatusBadge from '../../components/common/StatusBadge';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';

export default function MerchantInventory() {
  const [products, setProducts] = useState([]);
  const [stockDrafts, setStockDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await productAPI.getMerchantOwn();
      const list = res.data.data.products || [];
      setProducts(list);
      setStockDrafts(Object.fromEntries(list.map((p) => [p._id, p.stock])));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleStockSave = async (productId) => {
    try {
      const fd = new FormData();
      fd.append('stock', Number(stockDrafts[productId]));
      await productAPI.update(productId, fd);
      toast.success('Inventory updated');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-sky-text">Inventory Management</h1>
        <p className="text-xs text-sky-muted mt-0.5">
          Monitor low-stock alerts and adjust available unit counts directly
        </p>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : (
        <div className="sky-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sky-border text-xs uppercase text-sky-muted bg-sky-surface/60">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Threshold</th>
                <th className="px-4 py-3">Available Stock</th>
                <th className="px-4 py-3 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-border/60">
              {products.map((p) => {
                const isLow = p.stock <= (p.lowStockThreshold ?? 5);
                return (
                  <tr key={p._id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img src={p.images?.[0]?.url} alt="" className="h-9 w-9 rounded-lg object-cover border border-sky-border" />
                        <div>
                          <p className="font-semibold text-sky-text">{p.name}</p>
                          {isLow && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-amber-600">
                              <AlertTriangle className="h-3 w-3" /> Low Stock
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                    <td className="px-4 py-3 text-xs text-sky-muted">{p.lowStockThreshold ?? 5} units</td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min="0"
                        value={stockDrafts[p._id] ?? 0}
                        onChange={(e) =>
                          setStockDrafts((prev) => ({ ...prev, [p._id]: e.target.value }))
                        }
                        className="sky-input w-24 py-1.5 text-xs"
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleStockSave(p._id)}
                        className="sky-btn-ghost py-1.5 px-3 text-xs"
                      >
                        <Save className="h-3.5 w-3.5 text-sky-aqua" />
                        Save
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
