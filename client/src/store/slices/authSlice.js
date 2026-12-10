import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authAPI, merchantAPI } from '../../services/api';

const storedToken = localStorage.getItem('sky_access_token');

export const fetchCurrentUser = createAsyncThunk('auth/fetchMe', async (_, { rejectWithValue }) => {
  try {
    const res = await authAPI.me();
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Session invalid');
  }
});

export const loginUser = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const res = await authAPI.login(credentials);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Login failed');
  }
});

export const registerCustomer = createAsyncThunk(
  'auth/registerCustomer',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await authAPI.register(payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Registration failed');
    }
  }
);

export const registerMerchant = createAsyncThunk(
  'auth/registerMerchant',
  async (formData, { rejectWithValue }) => {
    try {
      const res = await merchantAPI.register(formData);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Merchant registration failed');
    }
  }
);

export const logoutUser = createAsyncThunk('auth/logout', async () => {
  try {
    const refreshToken = localStorage.getItem('sky_refresh_token');
    await authAPI.logout({ refreshToken });
  } catch {
    // Ignore logout error
  }
});

const persistTokens = (payload) => {
  if (payload?.accessToken) localStorage.setItem('sky_access_token', payload.accessToken);
  if (payload?.refreshToken) localStorage.setItem('sky_refresh_token', payload.refreshToken);
};

const clearTokens = () => {
  localStorage.removeItem('sky_access_token');
  localStorage.removeItem('sky_refresh_token');
};

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    merchant: null,
    accessToken: storedToken || null,
    isAuthenticated: false,
    initializing: Boolean(storedToken),
    loading: false,
    error: null,
  },
  reducers: {
    setRefreshedSession: (state, action) => {
      const { accessToken, refreshToken, user, merchant } = action.payload;
      state.accessToken = accessToken;
      state.user = user || state.user;
      state.merchant = merchant !== undefined ? merchant : state.merchant;
      state.isAuthenticated = true;
      persistTokens({ accessToken, refreshToken });
    },
    clearSession: (state) => {
      state.user = null;
      state.merchant = null;
      state.accessToken = null;
      state.isAuthenticated = false;
      state.initializing = false;
      clearTokens();
    },
    updateUserAddresses: (state, action) => {
      if (state.user) state.user.addresses = action.payload;
    },
    setMerchantData: (state, action) => {
      state.merchant = action.payload;
    },
    setUserData: (state, action) => {
      state.user = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.initializing = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.initializing = false;
        state.user = action.payload.user;
        state.merchant = action.payload.merchant;
        state.isAuthenticated = true;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.initializing = false;
        state.user = null;
        state.merchant = null;
        state.accessToken = null;
        state.isAuthenticated = false;
        clearTokens();
      })
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.merchant = action.payload.merchant;
        state.accessToken = action.payload.accessToken;
        state.isAuthenticated = true;
        persistTokens(action.payload);
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(registerCustomer.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerCustomer.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.merchant = null;
        state.accessToken = action.payload.accessToken;
        state.isAuthenticated = true;
        persistTokens(action.payload);
      })
      .addCase(registerCustomer.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(registerMerchant.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerMerchant.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.merchant = action.payload.merchant;
        state.accessToken = action.payload.accessToken;
        state.isAuthenticated = true;
        persistTokens(action.payload);
      })
      .addCase(registerMerchant.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.merchant = null;
        state.accessToken = null;
        state.isAuthenticated = false;
        clearTokens();
      });
  },
});

export const {
  setRefreshedSession,
  clearSession,
  updateUserAddresses,
  setMerchantData,
  setUserData,
} = authSlice.actions;
export default authSlice.reducer;
