import { useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Lock, ArrowRight } from 'lucide-react';
import { registerCustomer } from '../../store/slices/authSlice';
import { useToast } from '../../hooks/useToast';
import DotGridBackdrop from '../../components/reactbits/DotGridBackdrop';
import BlurText from '../../components/reactbits/BlurText';

export default function RegisterPage() {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const { loading, error } = useSelector((state) => state.auth);

  const onSubmit = async (data) => {
    try {
      await dispatch(
        registerCustomer({
          name: data.name,
          email: data.email,
          phone: data.phone,
          password: data.password,
        })
      ).unwrap();
      toast.success('Account created! Welcome to SKY STORE.');
      navigate('/');
    } catch (err) {
      toast.error(err || 'Registration failed');
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 overflow-hidden">
      <DotGridBackdrop />
      <div className="relative z-10 w-full max-w-md sky-card p-7 sm:p-8 shadow-card">
        <BlurText text="Create your account" className="text-2xl font-bold text-sky-text mb-1" />
        <p className="text-sm text-sky-muted mb-6">
          Shop verified tech brands, track multi-vendor orders, and save favorites.
        </p>

        {error && (
          <div className="mb-4 rounded-lg border border-sky-error/40 bg-sky-error/10 px-3.5 py-2.5 text-xs text-sky-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-sky-muted mb-1.5">Full Name</label>
            <div className="relative">
              <User className="h-4 w-4 text-sky-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Aarav Sharma"
                className="sky-input pl-10"
                {...register('name', { required: 'Full name is required' })}
              />
            </div>
            {errors.name && <p className="text-xs text-sky-error mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-sky-muted mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="h-4 w-4 text-sky-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                placeholder="you@domain.com"
                className="sky-input pl-10"
                {...register('email', { required: 'Valid email is required' })}
              />
            </div>
            {errors.email && <p className="text-xs text-sky-error mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-sky-muted mb-1.5">Phone Number</label>
            <div className="relative">
              <Phone className="h-4 w-4 text-sky-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                placeholder="+91 98765 43210"
                className="sky-input pl-10"
                {...register('phone', {
                  required: 'Phone number is required',
                  minLength: { value: 8, message: 'Enter a valid phone number' },
                })}
              />
            </div>
            {errors.phone && <p className="text-xs text-sky-error mt-1">{errors.phone.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-sky-muted mb-1.5">Password</label>
            <div className="relative">
              <Lock className="h-4 w-4 text-sky-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                placeholder="Minimum 6 characters"
                className="sky-input pl-10"
                {...register('password', {
                  required: 'Password is required',
                  minLength: { value: 6, message: 'At least 6 characters' },
                })}
              />
            </div>
            {errors.password && (
              <p className="text-xs text-sky-error mt-1">{errors.password.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-sky-muted mb-1.5">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-sky-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                placeholder="Re-enter password"
                className="sky-input pl-10"
                {...register('confirmPassword', {
                  validate: (val) => val === watch('password') || 'Passwords do not match',
                })}
              />
            </div>
            {errors.confirmPassword && (
              <p className="text-xs text-sky-error mt-1">{errors.confirmPassword.message}</p>
            )}
          </div>

          <button type="submit" disabled={loading} className="sky-btn-aqua w-full py-3">
            {loading ? 'Creating Account...' : 'Create Account'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-sky-muted">
          Already have an account?{' '}
          <Link to="/login" className="text-sky-glow hover:underline font-medium">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
