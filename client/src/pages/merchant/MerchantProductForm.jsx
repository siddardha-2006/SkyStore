import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Upload, Plus, Trash2, ArrowLeft } from 'lucide-react';
import { categoryAPI, productAPI } from '../../services/api';
import { useToast } from '../../hooks/useToast';

export default function MerchantProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  const [categories, setCategories] = useState([]);
  const [files, setFiles] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [specs, setSpecs] = useState([{ key: '', value: '' }]);
  const [variants, setVariants] = useState([{ name: 'Color', optionsText: 'Obsidian Black, Arctic Silver' }]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    categoryAPI.getAll().then((res) => setCategories(res.data.data.categories || []));
    if (isEdit) {
      productAPI.getById(id).then((res) => {
        const p = res.data.data.product;
        reset({
          name: p.name,
          description: p.description,
          categoryId: p.categoryId?._id || p.categoryId,
          brand: p.brand,
          price: p.price,
          discountPrice: p.discountPrice || '',
          stock: p.stock,
          lowStockThreshold: p.lowStockThreshold ?? 5,
        });
        setExistingImages(p.images || []);
        setSpecs(p.specifications?.length ? p.specifications : [{ key: '', value: '' }]);
        setVariants(
          p.variants?.length
            ? p.variants.map((v) => ({ name: v.name, optionsText: (v.options || []).join(', ') }))
            : []
        );
      });
    }
  }, [id, isEdit, reset]);

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(data).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') fd.append(k, v);
      });

      const cleanSpecs = specs.filter((s) => s.key.trim() && s.value.trim());
      const cleanVariants = variants
        .filter((v) => v.name.trim() && v.optionsText.trim())
        .map((v) => ({
          name: v.name.trim(),
          options: v.optionsText
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean),
        }));

      fd.append('specifications', JSON.stringify(cleanSpecs));
      fd.append('variants', JSON.stringify(cleanVariants));

      if (isEdit) {
        fd.append('existingImages', JSON.stringify(existingImages));
      }
      files.forEach((f) => fd.append('images', f));

      if (isEdit) {
        await productAPI.update(id, fd);
        toast.success('Product updated');
      } else {
        await productAPI.create(fd);
        toast.success('Product published to SKY STORE');
      }
      navigate('/merchant/products');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save product');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => navigate(-1)} className="sky-btn-ghost p-2">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-sky-text">
            {isEdit ? 'Edit Product' : 'Add New Product'}
          </h1>
          <p className="text-xs text-sky-muted">
            Configure pricing, multi-image gallery, stock, and technical specifications
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="sky-card p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs text-sky-muted mb-1">Product Name *</label>
            <input
              className="sky-input"
              placeholder="AeroPulse Pro Studio Headphones"
              {...register('name', { required: 'Name is required' })}
            />
            {errors.name && <p className="text-xs text-sky-error mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-xs text-sky-muted mb-1">Category *</label>
            <select className="sky-input" {...register('categoryId', { required: 'Category is required' })}>
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-sky-muted mb-1">Brand</label>
            <input className="sky-input" placeholder="AeroTech" {...register('brand')} />
          </div>

          <div>
            <label className="block text-xs text-sky-muted mb-1">Regular Price (₹) *</label>
            <input
              type="number"
              min="1"
              className="sky-input"
              {...register('price', { required: 'Price is required' })}
            />
          </div>

          <div>
            <label className="block text-xs text-sky-muted mb-1">Discounted Price (₹)</label>
            <input type="number" min="0" className="sky-input" {...register('discountPrice')} />
          </div>

          <div>
            <label className="block text-xs text-sky-muted mb-1">Available Stock *</label>
            <input
              type="number"
              min="0"
              className="sky-input"
              {...register('stock', { required: 'Stock is required' })}
            />
          </div>

          <div>
            <label className="block text-xs text-sky-muted mb-1">Low-Stock Alert Threshold</label>
            <input type="number" min="0" defaultValue={5} className="sky-input" {...register('lowStockThreshold')} />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs text-sky-muted mb-1">Description *</label>
            <textarea
              rows={4}
              className="sky-input"
              {...register('description', { required: 'Description is required' })}
            />
          </div>
        </div>

        {/* Images */}
        <div className="pt-4 border-t border-sky-border space-y-3">
          <label className="block text-xs font-semibold text-sky-glow uppercase tracking-wider">
            Product Images
          </label>
          <div className="flex flex-wrap gap-3">
            {existingImages.map((img, i) => (
              <div key={i} className="relative h-20 w-20 rounded-xl overflow-hidden border border-sky-border">
                <img src={img.url} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setExistingImages((prev) => prev.filter((_, idx) => idx !== i))}
                  className="absolute top-1 right-1 bg-black/70 rounded p-0.5 text-sky-error"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
            {files.map((f, i) => (
              <div key={i} className="relative h-20 w-20 rounded-xl overflow-hidden border border-sky-aqua">
                <img src={URL.createObjectURL(f)} alt="" className="h-full w-full object-cover" />
              </div>
            ))}
            <label className="h-20 px-4 rounded-xl border border-dashed border-sky-border hover:border-sky-aqua flex items-center gap-2 text-xs text-sky-muted cursor-pointer">
              <Upload className="h-4 w-4 text-sky-aqua" />
              Upload Images
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setFiles((prev) => [...prev, ...Array.from(e.target.files || [])])}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Specifications */}
        <div className="pt-4 border-t border-sky-border space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-sky-glow uppercase tracking-wider">
              Specifications
            </label>
            <button
              type="button"
              onClick={() => setSpecs((prev) => [...prev, { key: '', value: '' }])}
              className="text-xs text-sky-aqua inline-flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" /> Add Spec
            </button>
          </div>
          {specs.map((spec, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2">
              <input
                className="sky-input col-span-5 text-xs"
                placeholder="Key (e.g. Battery)"
                value={spec.key}
                onChange={(e) =>
                  setSpecs((prev) =>
                    prev.map((s, i) => (i === idx ? { ...s, key: e.target.value } : s))
                  )
                }
              />
              <input
                className="sky-input col-span-6 text-xs"
                placeholder="Value (e.g. 55 Hours)"
                value={spec.value}
                onChange={(e) =>
                  setSpecs((prev) =>
                    prev.map((s, i) => (i === idx ? { ...s, value: e.target.value } : s))
                  )
                }
              />
              <button
                type="button"
                onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                className="col-span-1 flex items-center justify-center text-sky-muted hover:text-sky-error"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        {/* Variants */}
        <div className="pt-4 border-t border-sky-border space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-sky-glow uppercase tracking-wider">
              Variants (Comma-separated options)
            </label>
            <button
              type="button"
              onClick={() => setVariants((prev) => [...prev, { name: '', optionsText: '' }])}
              className="text-xs text-sky-aqua inline-flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" /> Add Variant
            </button>
          </div>
          {variants.map((v, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2">
              <input
                className="sky-input col-span-4 text-xs"
                placeholder="Name (Color / Size)"
                value={v.name}
                onChange={(e) =>
                  setVariants((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                  )
                }
              />
              <input
                className="sky-input col-span-7 text-xs"
                placeholder="Options (Black, Silver, Blue)"
                value={v.optionsText}
                onChange={(e) =>
                  setVariants((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, optionsText: e.target.value } : item
                    )
                  )
                }
              />
              <button
                type="button"
                onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                className="col-span-1 flex items-center justify-center text-sky-muted hover:text-sky-error"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={() => navigate(-1)} className="sky-btn-ghost">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="sky-btn-aqua px-6">
            {submitting ? 'Saving...' : isEdit ? 'Update Product' : 'Publish Product'}
          </button>
        </div>
      </form>
    </div>
  );
}
