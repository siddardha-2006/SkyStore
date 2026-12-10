import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { MapPin, CreditCard, Truck, Plus, ShieldCheck, Store } from 'lucide-react';
import { authAPI, orderAPI, paymentAPI } from '../../services/api';
import { fetchCart, resetCart } from '../../store/slices/cartSlice';
import { updateUserAddresses } from '../../store/slices/authSlice';
import { useToast } from '../../hooks/useToast';
import Modal from '../../components/common/Modal';
import { formatCurrency } from '../../utils/formatters';

export default function CheckoutPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const toast = useToast();

  const directItem = location.state?.directItem || null;
  const { user } = useSelector((state) => state.auth);
  const cart = useSelector((state) => state.cart);

  const [selectedAddressIdx, setSelectedAddressIdx] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [addressModalOpen, setAddressModalOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  useEffect(() => {
    if (!directItem) dispatch(fetchCart());
  }, [directItem, dispatch]);

  useEffect(() => {
    if (user?.addresses?.length) {
      const defIdx = user.addresses.findIndex((a) => a.isDefault);
      setSelectedAddressIdx(defIdx >= 0 ? defIdx : 0);
    }
  }, [user]);

  const checkoutItems = directItem
    ? [
        {
          productId: directItem.productId,
          name: directItem.name,
          image: directItem.image,
          effectivePrice: directItem.effectivePrice,
          quantity: directItem.quantity,
          lineTotal: directItem.effectivePrice * directItem.quantity,
          selectedVariants: directItem.selectedVariants,
          merchant: directItem.merchant,
        },
      ]
    : cart.items;

  const subtotal = directItem
    ? directItem.effectivePrice * directItem.quantity
    : cart.subtotal;
  const shippingCharge = directItem ? (subtotal >= 999 ? 0 : 99) : cart.shippingCharge;
  const discount = directItem ? 0 : cart.discount;
  const totalAmount = Math.max(0, subtotal + shippingCharge - discount);

  // Group preview by merchant
  const merchantGroups = Object.values(
    checkoutItems.reduce((acc, item) => {
      const mId = item.merchant?._id || 'store';
      if (!acc[mId]) {
        acc[mId] = { storeName: item.merchant?.storeName || 'Verified Store', items: [] };
      }
      acc[mId].items.push(item);
      return acc;
    }, {})
  );

  const handleSaveAddress = async (data) => {
    try {
      const res = await authAPI.addAddress({ ...data, isDefault: true });
      dispatch(updateUserAddresses(res.data.data.addresses));
      setSelectedAddressIdx(res.data.data.addresses.length - 1);
      setAddressModalOpen(false);
      reset();
      toast.success('Delivery address saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save address');
    }
  };

  const handlePlaceOrder = async () => {
    const selectedAddress = user?.addresses?.[selectedAddressIdx];
    if (!selectedAddress) {
      toast.error('Please add and select a delivery address');
      setAddressModalOpen(true);
      return;
    }

    setPlacingOrder(true);
    try {
      const payload = {
        shippingAddress: {
          fullName: selectedAddress.fullName,
          phone: selectedAddress.phone,
          street: selectedAddress.street,
          city: selectedAddress.city,
          state: selectedAddress.state,
          postalCode: selectedAddress.postalCode,
          country: selectedAddress.country || 'India',
        },
        paymentMethod,
        couponCode: directItem ? undefined : cart.coupon?.code,
        directItem: directItem
          ? {
              productId: directItem.productId,
              quantity: directItem.quantity,
              selectedVariants: directItem.selectedVariants,
            }
          : undefined,
      };

      const res = await orderAPI.create(payload);
      const { order, razorpayOrder } = res.data.data;

      if (paymentMethod === 'cod') {
        if (!directItem) dispatch(resetCart());
        toast.success('Order placed successfully!');
        return navigate(`/order-success/${order._id}`, { state: { order } });
      }

      if (!window.Razorpay) {
        toast.error('Razorpay Checkout SDK failed to load. Please refresh or choose COD.');
        setPlacingOrder(false);
        return;
      }

      const options = {
        key: razorpayOrder.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: 'SKY STORE',
        description: `Order ${order.orderNumber}`,
        order_id: razorpayOrder.id,
        prefill: {
          name: user.name,
          email: user.email,
          contact: user.phone,
        },
        theme: { color: '#0F766E' },
        handler: async (response) => {
          try {
            const verifyRes = await paymentAPI.verifyRazorpay({
              ...response,
              orderId: order._id,
            });
            if (!directItem) dispatch(resetCart());
            toast.success('Payment verified and order confirmed!');
            navigate(`/order-success/${order._id}`, {
              state: { order: verifyRes.data.data.order },
            });
          } catch (err) {
            toast.error(err.response?.data?.message || 'Payment verification failed');
          } finally {
            setPlacingOrder(false);
          }
        },
        modal: {
          ondismiss: async () => {
            await paymentAPI
              .reportFailure({
                orderId: order._id,
                razorpay_order_id: razorpayOrder.id,
                reason: 'Checkout modal closed before payment',
              })
              .catch(() => {});
            toast.error('Payment cancelled');
            setPlacingOrder(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (resp) => {
        await paymentAPI
          .reportFailure({
            orderId: order._id,
            razorpay_order_id: razorpayOrder.id,
            reason: resp.error?.description || 'Payment failed',
          })
          .catch(() => {});
        toast.error(resp.error?.description || 'Payment failed');
        setPlacingOrder(false);
      });
      rzp.open();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to place order');
      setPlacingOrder(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-sky-text mb-6">Secure Checkout</h1>

      {checkoutItems.length === 0 ? (
        <div className="sky-card p-8 text-center">
          <p className="text-sky-muted mb-4">No items selected for checkout.</p>
          <button type="button" onClick={() => navigate('/products')} className="sky-btn-aqua">
            Browse Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            {/* Step 1: Delivery Address */}
            <div className="sky-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-sky-text flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-sky-aqua" />
                  1. Delivery Address
                </h2>
                <button
                  type="button"
                  onClick={() => setAddressModalOpen(true)}
                  className="sky-btn-ghost py-1.5 px-3 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add New Address
                </button>
              </div>

              {user?.addresses?.length ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {user.addresses.map((addr, idx) => (
                    <button
                      key={addr._id || idx}
                      type="button"
                      onClick={() => setSelectedAddressIdx(idx)}
                      className={`text-left p-4 rounded-xl border transition-colors ${
                        selectedAddressIdx === idx
                          ? 'border-sky-aqua bg-sky-aqua/10'
                          : 'border-sky-border bg-sky-surface hover:border-sky-muted'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold uppercase text-sky-glow">
                          {addr.label || 'Address'}
                        </span>
                        {addr.isDefault && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-blue/20 text-sky-glow">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-sky-text">{addr.fullName}</p>
                      <p className="text-xs text-sky-muted mt-0.5">
                        {addr.street}, {addr.city}, {addr.state} - {addr.postalCode}
                      </p>
                      <p className="text-xs text-sky-muted mt-1">{addr.phone}</p>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-sky-muted">
                  No saved addresses yet. Click &ldquo;Add New Address&rdquo; to continue.
                </p>
              )}
            </div>

            {/* Step 2: Multi-Merchant Split Preview */}
            <div className="sky-card p-6 space-y-4">
              <h2 className="text-base font-bold text-sky-text flex items-center gap-2">
                <Store className="h-4 w-4 text-sky-aqua" />
                2. Shipment Breakdown ({merchantGroups.length} merchant
                {merchantGroups.length > 1 ? 's' : ''})
              </h2>
              <div className="space-y-4">
                {merchantGroups.map((group, gIdx) => (
                  <div key={gIdx} className="rounded-xl border border-sky-border bg-sky-surface p-4 space-y-3">
                    <p className="text-xs font-semibold text-sky-aqua">
                      Fulfilled by {group.storeName}
                    </p>
                    {group.items.map((item, iIdx) => (
                      <div key={iIdx} className="flex items-center justify-between gap-3 text-sm">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={item.image}
                            alt=""
                            className="h-11 w-11 rounded-lg object-cover border border-sky-border shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-sky-text font-medium truncate">{item.name}</p>
                            <p className="text-xs text-sky-muted">Qty: {item.quantity}</p>
                          </div>
                        </div>
                        <span className="font-semibold text-sky-text">
                          {formatCurrency(item.lineTotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Step 3: Payment Method */}
            <div className="sky-card p-6 space-y-4">
              <h2 className="text-base font-bold text-sky-text flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-sky-aqua" />
                3. Payment Method
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('razorpay')}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    paymentMethod === 'razorpay'
                      ? 'border-sky-aqua bg-sky-aqua/10'
                      : 'border-sky-border bg-sky-surface'
                  }`}
                >
                  <p className="text-sm font-bold text-sky-text">Razorpay Online</p>
                  <p className="text-xs text-sky-muted mt-1">
                    UPI, Credit/Debit Cards, NetBanking & Wallets
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    paymentMethod === 'cod'
                      ? 'border-sky-aqua bg-sky-aqua/10'
                      : 'border-sky-border bg-sky-surface'
                  }`}
                >
                  <p className="text-sm font-bold text-sky-text">Cash on Delivery (COD)</p>
                  <p className="text-xs text-sky-muted mt-1">
                    Pay at doorstep upon multi-merchant delivery
                  </p>
                </button>
              </div>
            </div>
          </div>

          {/* Right Summary */}
          <div className="lg:col-span-4">
            <div className="sky-card p-6 sticky top-24 space-y-4">
              <h2 className="text-lg font-bold text-sky-text">Payable Summary</h2>
              <div className="space-y-2.5 text-sm border-t border-sky-border pt-4">
                <div className="flex justify-between text-sky-muted">
                  <span>Items Subtotal</span>
                  <span className="text-sky-text">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sky-muted">
                  <span>Shipping</span>
                  <span className="text-sky-text">
                    {shippingCharge === 0 ? 'Free' : formatCurrency(shippingCharge)}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-sky-success">
                    <span>Coupon Discount</span>
                    <span>-{formatCurrency(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold text-sky-text border-t border-sky-border pt-3">
                  <span>Grand Total</span>
                  <span className="text-sky-glow">{formatCurrency(totalAmount)}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={placingOrder}
                onClick={handlePlaceOrder}
                className="sky-btn-aqua w-full py-3.5"
              >
                {placingOrder
                  ? 'Processing Order...'
                  : paymentMethod === 'razorpay'
                  ? `Pay ${formatCurrency(totalAmount)} with Razorpay`
                  : `Place COD Order (${formatCurrency(totalAmount)})`}
              </button>

              <p className="text-[11px] text-sky-muted flex items-center justify-center gap-1.5 pt-1">
                <ShieldCheck className="h-3.5 w-3.5 text-sky-success" />
                Totals & inventory verified server-side
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Add Address Modal */}
      <Modal
        isOpen={addressModalOpen}
        onClose={() => setAddressModalOpen(false)}
        title="Add Delivery Address"
      >
        <form onSubmit={handleSubmit(handleSaveAddress)} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-sky-muted mb-1">Label</label>
              <input className="sky-input" defaultValue="Home" {...register('label')} />
            </div>
            <div>
              <label className="block text-xs text-sky-muted mb-1">Recipient Name *</label>
              <input
                className="sky-input"
                {...register('fullName', { required: 'Name is required' })}
              />
              {errors.fullName && (
                <p className="text-xs text-sky-error mt-1">{errors.fullName.message}</p>
              )}
            </div>
          </div>
          <div>
            <label className="block text-xs text-sky-muted mb-1">Phone *</label>
            <input className="sky-input" {...register('phone', { required: 'Phone is required' })} />
          </div>
          <div>
            <label className="block text-xs text-sky-muted mb-1">Street Address *</label>
            <input className="sky-input" {...register('street', { required: 'Street is required' })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-sky-muted mb-1">City *</label>
              <input className="sky-input" {...register('city', { required: 'City is required' })} />
            </div>
            <div>
              <label className="block text-xs text-sky-muted mb-1">State *</label>
              <input className="sky-input" {...register('state', { required: 'State is required' })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-sky-muted mb-1">Postal Code *</label>
              <input
                className="sky-input"
                {...register('postalCode', { required: 'Postal code is required' })}
              />
            </div>
            <div>
              <label className="block text-xs text-sky-muted mb-1">Country</label>
              <input className="sky-input" defaultValue="India" {...register('country')} />
            </div>
          </div>
          <button type="submit" className="sky-btn-aqua w-full mt-2">
            Save Address
          </button>
        </form>
      </Modal>
    </div>
  );
}
