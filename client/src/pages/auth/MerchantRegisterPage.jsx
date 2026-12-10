import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Store, Upload, ArrowRight, ShieldCheck } from 'lucide-react';
import { registerMerchant } from '../../store/slices/authSlice';
import { useToast } from '../../hooks/useToast';
import DotGridBackdrop from '../../components/reactbits/DotGridBackdrop';
import BlurText from '../../components/reactbits/BlurText';

export default function MerchantRegisterPage() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const { loading, error } = useSelector((state) => state.auth);

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const onSubmit = async (data) => {
    const formData = new FormData();
    Object.entries(data).forEach(([k, v]) => {
      if (v !== undefined && v !== null) formData.append(k, v);
    });
    if (logoFile) formData.append('logo', logoFile);

    try {
      await dispatch(registerMerchant(formData)).unwrap();
      toast.success('Merchant application submitted! Awaiting Admin review.');
      navigate('/merchant');
    } catch (err) {
      toast.error(err || 'Registration failed');
    }
  };

  return (
    <div className="relative py-12 px-4 overflow-hidden">
      <DotGridBackdrop />
      <div className="relative z-10 max-w-3xl mx-auto sky-card p-6 sm:p-9 shadow-card">
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-aqua/30 bg-sky-aqua/10 px-3 py-1 text-xs font-medium text-sky-glow mb-4">
          <Store className="h-3.5 w-3.5" />
          SKY STORE Seller Partner Onboarding
        </div>
        <BlurText text="Launch your storefront on SKY STORE" className="text-2xl sm:text-3xl font-bold text-sky-text mb-2" />
        <p className="text-sm text-sky-muted mb-7">
          Register your brand, configure payout credentials, and reach thousands of tech buyers once verified.
        </p>

        {error && (
          <div className="mb-5 rounded-lg border border-sky-error/40 bg-sky-error/10 px-4 py-3 text-xs text-sky-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-7">
          {/* Owner Details */}
          <div>
            <h3 className="text-sm font-semibold text-sky-glow uppercase tracking-wider mb-3">
              1. Account Owner Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-sky-muted mb-1">Full Name *</label>
                <input
                  className="sky-input"
                  placeholder="Vikram Nair"
                  {...register('name', { required: 'Full name is required' })}
                />
                {errors.name && <p className="text-xs text-sky-error mt-1">{errors.name.message}</p>}
              </div>
              <div>
                <label className="block text-xs text-sky-muted mb-1">Business Email *</label>
                <input
                  type="email"
                  className="sky-input"
                  placeholder="founder@brand.com"
                  {...register('email', { required: 'Email is required' })}
                />
                {errors.email && <p className="text-xs text-sky-error mt-1">{errors.email.message}</p>}
              </div>
              <div>
                <label className="block text-xs text-sky-muted mb-1">Phone Number *</label>
                <input
                  className="sky-input"
                  placeholder="+91 98111 22233"
                  {...register('phone', { required: 'Phone is required' })}
                />
                {errors.phone && <p className="text-xs text-sky-error mt-1">{errors.phone.message}</p>}
              </div>
              <div>
                <label className="block text-xs text-sky-muted mb-1">Password *</label>
                <input
                  type="password"
                  className="sky-input"
                  placeholder="Minimum 6 characters"
                  {...register('password', {
                    required: 'Password is required',
                    minLength: { value: 6, message: 'Minimum 6 characters' },
                  })}
                />
                {errors.password && <p className="text-xs text-sky-error mt-1">{errors.password.message}</p>}
              </div>
            </div>
          </div>

          {/* Store Profile */}
          <div className="pt-5 border-t border-sky-border">
            <h3 className="text-sm font-semibold text-sky-glow uppercase tracking-wider mb-3">
              2. Store Identity
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-sky-muted mb-1">Store Name *</label>
                <input
                  className="sky-input"
                  placeholder="AeroTech Audio"
                  {...register('storeName', { required: 'Store name is required' })}
                />
                {errors.storeName && <p className="text-xs text-sky-error mt-1">{errors.storeName.message}</p>}
              </div>
              <div>
                <label className="block text-xs text-sky-muted mb-1">GSTIN (Optional)</label>
                <input
                  className="sky-input uppercase font-mono"
                  placeholder="27AABCA1234F1Z5"
                  {...register('gstin')}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-sky-muted mb-1">Store Description</label>
                <textarea
                  rows={3}
                  className="sky-input"
                  placeholder="Describe your products, warranty standards, and brand story..."
                  {...register('description')}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-sky-muted mb-1.5">Store Logo</label>
                <div className="flex items-center gap-4">
                  {logoPreview && (
                    <img
                      src={logoPreview}
                      alt="Logo preview"
                      className="h-14 w-14 rounded-xl object-cover border border-sky-border"
                    />
                  )}
                  <label className="sky-btn-ghost cursor-pointer text-xs">
                    <Upload className="h-4 w-4 text-sky-aqua" />
                    {logoFile ? logoFile.name : 'Upload Store Logo (PNG/JPG/WEBP)'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleLogoChange}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Business Address */}
          <div className="pt-5 border-t border-sky-border">
            <h3 className="text-sm font-semibold text-sky-glow uppercase tracking-wider mb-3">
              3. Business Address
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs text-sky-muted mb-1">Street Address *</label>
                <input
                  className="sky-input"
                  placeholder="14 Tech Park, Bandra West"
                  {...register('street', { required: 'Street address is required' })}
                />
                {errors.street && <p className="text-xs text-sky-error mt-1">{errors.street.message}</p>}
              </div>
              <div>
                <label className="block text-xs text-sky-muted mb-1">City *</label>
                <input
                  className="sky-input"
                  placeholder="Mumbai"
                  {...register('city', { required: 'City is required' })}
                />
              </div>
              <div>
                <label className="block text-xs text-sky-muted mb-1">State *</label>
                <input
                  className="sky-input"
                  placeholder="Maharashtra"
                  {...register('state', { required: 'State is required' })}
                />
              </div>
              <div>
                <label className="block text-xs text-sky-muted mb-1">Postal Code *</label>
                <input
                  className="sky-input"
                  placeholder="400050"
                  {...register('postalCode', { required: 'Postal code is required' })}
                />
              </div>
              <div>
                <label className="block text-xs text-sky-muted mb-1">Country</label>
                <input className="sky-input" defaultValue="India" {...register('country')} />
              </div>
            </div>
          </div>

          {/* Bank / Payout Details */}
          <div className="pt-5 border-t border-sky-border">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-sky-glow uppercase tracking-wider">
                4. Settlement & Payout Details
              </h3>
              <span className="inline-flex items-center gap-1 text-[11px] text-sky-success">
                <ShieldCheck className="h-3.5 w-3.5" />
                Account number masked at rest
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-sky-muted mb-1">Account Holder Name</label>
                <input className="sky-input" placeholder="AeroTech Audio Pvt Ltd" {...register('accountHolderName')} />
              </div>
              <div>
                <label className="block text-xs text-sky-muted mb-1">Bank Name</label>
                <input className="sky-input" placeholder="HDFC Bank" {...register('bankName')} />
              </div>
              <div>
                <label className="block text-xs text-sky-muted mb-1">Bank Account Number</label>
                <input className="sky-input font-mono" placeholder="50200012344821" {...register('accountNumber')} />
              </div>
              <div>
                <label className="block text-xs text-sky-muted mb-1">IFSC Code</label>
                <input className="sky-input uppercase font-mono" placeholder="HDFC0001234" {...register('ifscCode')} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-sky-muted mb-1">UPI ID (Optional)</label>
                <input className="sky-input" placeholder="store@okhdfcbank" {...register('upiId')} />
              </div>
            </div>
          </div>

          <button type="submit" disabled={loading} className="sky-btn-aqua w-full py-3.5">
            {loading ? 'Submitting Application...' : 'Submit Merchant Application'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-sky-muted">
          Already registered as a seller?{' '}
          <Link to="/login" className="text-sky-glow hover:underline font-medium">
            Sign In to Seller Console
          </Link>
        </p>
      </div>
    </div>
  );
}
