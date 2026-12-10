import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { useDispatch, useSelector } from 'react-redux';
import { pushNotification } from '../store/slices/notificationSlice';
import { addToast } from '../store/slices/toastSlice';

export function useSocket() {
  const dispatch = useDispatch();
  const { accessToken, isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    if (!isAuthenticated || !accessToken) return;

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(socketUrl, {
      auth: { token: accessToken },
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socket.on('notification:new', (notification) => {
      dispatch(pushNotification(notification));
      dispatch(addToast({ message: notification.title, type: 'info' }));
    });

    return () => {
      socket.disconnect();
    };
  }, [isAuthenticated, accessToken, dispatch]);
}
