import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { cartAPI } from '../../services/api';

export const fetchCart = createAsyncThunk('cart/fetch', async (_, { rejectWithValue }) => {
  try {
    const res = await cartAPI.get();
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to load cart');
  }
});

export const addToCart = createAsyncThunk('cart/add', async (payload, { rejectWithValue }) => {
  try {
    const res = await cartAPI.add(payload);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Could not add to cart');
  }
});

export const updateCartItem = createAsyncThunk('cart/update', async (payload, { rejectWithValue }) => {
  try {
    const res = await cartAPI.update(payload);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Could not update cart');
  }
});

export const removeFromCart = createAsyncThunk(
  'cart/remove',
  async (productId, { rejectWithValue }) => {
    try {
      const res = await cartAPI.remove(productId);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Could not remove item');
    }
  }
);

export const applyCoupon = createAsyncThunk(
  'cart/applyCoupon',
  async (code, { rejectWithValue }) => {
    try {
      const res = await cartAPI.applyCoupon(code);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Invalid coupon');
    }
  }
);

export const removeCoupon = createAsyncThunk('cart/removeCoupon', async (_, { rejectWithValue }) => {
  try {
    const res = await cartAPI.removeCoupon();
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to remove coupon');
  }
});

const initialState = {
  items: [],
  subtotal: 0,
  shippingCharge: 0,
  freeShippingThreshold: 999,
  discount: 0,
  coupon: null,
  totalAmount: 0,
  loading: false,
};

const applyCartPayload = (state, payload) => {
  if (!payload) return;
  state.items = payload.items || [];
  state.subtotal = payload.subtotal || 0;
  state.shippingCharge = payload.shippingCharge || 0;
  state.freeShippingThreshold = payload.freeShippingThreshold ?? 999;
  state.discount = payload.discount || 0;
  state.coupon = payload.coupon || null;
  state.totalAmount = payload.totalAmount || 0;
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    resetCart: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.loading = false;
        applyCartPayload(state, action.payload);
      })
      .addCase(fetchCart.rejected, (state) => {
        state.loading = false;
      })
      .addCase(addToCart.fulfilled, (state, action) => {
        applyCartPayload(state, action.payload);
      })
      .addCase(updateCartItem.fulfilled, (state, action) => {
        applyCartPayload(state, action.payload);
      })
      .addCase(removeFromCart.fulfilled, (state, action) => {
        applyCartPayload(state, action.payload);
      })
      .addCase(applyCoupon.fulfilled, (state, action) => {
        applyCartPayload(state, action.payload);
      })
      .addCase(removeCoupon.fulfilled, (state, action) => {
        applyCartPayload(state, action.payload);
      });
  },
});

export const { resetCart } = cartSlice.actions;
export default cartSlice.reducer;
