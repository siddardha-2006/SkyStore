import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { notificationAPI } from '../../services/api';

export const fetchNotifications = createAsyncThunk('notifications/fetch', async () => {
  const res = await notificationAPI.getAll();
  return res.data.data;
});

export const markNotificationRead = createAsyncThunk('notifications/markRead', async (id) => {
  await notificationAPI.markRead(id);
  return id;
});

export const markAllNotificationsRead = createAsyncThunk('notifications/markAll', async () => {
  await notificationAPI.markAllRead();
});

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: {
    items: [],
    unreadCount: 0,
  },
  reducers: {
    pushNotification: (state, action) => {
      state.items = [action.payload, ...state.items].slice(0, 40);
      state.unreadCount += 1;
    },
    resetNotifications: (state) => {
      state.items = [];
      state.unreadCount = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.items = action.payload?.notifications || [];
        state.unreadCount = action.payload?.unreadCount || 0;
      })
      .addCase(markNotificationRead.fulfilled, (state, action) => {
        const target = state.items.find((n) => n._id === action.payload);
        if (target && !target.isRead) {
          target.isRead = true;
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
      })
      .addCase(markAllNotificationsRead.fulfilled, (state) => {
        state.items.forEach((n) => {
          n.isRead = true;
        });
        state.unreadCount = 0;
      });
  },
});

export const { pushNotification, resetNotifications } = notificationSlice.actions;
export default notificationSlice.reducer;
