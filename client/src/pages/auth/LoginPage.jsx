import { useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight, Zap } from 'lucide-react';
import { loginUser } from '../../store/slices/authSlice';
import { fetchCart } from '../../store/slices/cartSlice';
import { fetchWishlist } from '../../store/slices/wishlistSlice';
import { fetchNotifications } from '../../store/slices/notificationSlice';
import { useToast } from '../../hooks/useToast';
import DotGridBackdrop from '../../components/reactbits/DotGridBackdrop';
import BlurText from '../../components/reactbits/BlurText';

export default function LoginPage() {
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { loading, error } = useSelector((state) => state.auth);

  const onSubmit = async (data) => {
    try {
      const res = await dispatch(loginUser(data)).unwrap();
      dispatch(fetchCart());
      dispatch(fetchWishlist());
      dispatch(fetchNotifications());
      toast.success(`Welcome back, ${res.user.name}`);

      const from = location.state?.from?.pathname;
      if (from) return navigate(from, { replace: true });
      if (res.user.role === 'admin') return navigate('/admin', { replace: true });
      if (res.user.role === 'merchant') return navigate('/merchant', { replace: true });
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(err || 'Invalid credentials');
    }
  };

  const fillDemo = (email, password) => {
    setValue('email', email);
    setValue('password', password);
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 overflow-hidden">
      <DotGridBackdrop />
      <div className="relative z-10 w-full max-w-md sky-card p-7 sm:p-8 shadow-card">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-sky-blue to-sky-aqua flex items-center justify-center">
            <Zap className="h-5 w-5 text-sky-bg fill-current" />
          </div>
          <span className="text-xs font-semibold uppercase tracking-widest text-sky-glow">
            SKY STORE Account
          </span>
        </div>

        <BlurText text="Welcome back" className="text-2xl font-bold text-sky-text mb-1" />
        <p className="text-sm text-sky-muted mb-6">
          Sign in to manage orders, storefronts, or marketplace operations.
        </p>

        {error && (
          <div className="mb-4 rounded-lg border border-sky-error/40 bg-sky-error/10 px-3.5 py-2.5 text-xs text-sky-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-sky-muted mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="h-4 w-4 text-sky-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                placeholder="you@domain.com"
                className="sky-input pl-10"
                {...register('email', { required: 'Email is required' })}
              />
            </div>
            {errors.email && <p className="text-xs text-sky-error mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-sky-muted mb-1.5">Password</label>
            <div className="relative">
              <Lock className="h-4 w-4 text-sky-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                placeholder="••••••••"
                className="sky-input pl-10"
                {...register('password', { required: 'Password is required' })}
              />
            </div>
            {errors.password && (
              <p className="text-xs text-sky-error mt-1">{errors.password.message}</p>
            )}
          </div>

          <button type="submit" disabled={loading} className="sky-btn-aqua w-full py-3">
            {loading ? 'Signing in...' : 'Sign In'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Seed Demo Helper */}
        <div className="mt-6 pt-5 border-t border-sky-border">
          <p className="text-[11px] uppercase tracking-wider text-sky-muted mb-2.5">
            Seed Demo Quick Fill (Dev)
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('customer@skystore.com', 'Customer@123456')}
              className="sky-btn-ghost py-1.5 px-2 text-[11px]"
            >
              Customer
            </button>
            <button
              type="button"
              onClick={() => fillDemo('aerotech@skystore.com', 'Merchant@123456')}
              className="sky-btn-ghost py-1.5 px-2 text-[11px]"
            >
              Merchant
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@skystore.com', 'Admin@123456')}
              className="sky-btn-ghost py-1.5 px-2 text-[11px]"
            >
              Admin
            </button>
          </div>
        </div>

        <div className="mt-6 text-center text-xs text-sky-muted space-y-1.5">
          <p>
            New to SKY STORE?{' '}
            <Link to="/register" className="text-sky-glow hover:underline font-medium">
              Create Customer Account
            </Link>
          </p>
          <p>
            Want to sell products?{' '}
            <Link to="/merchant/register" className="text-sky-aqua hover:underline font-medium">
              Register as a Merchant
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
