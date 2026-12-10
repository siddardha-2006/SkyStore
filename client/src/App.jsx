import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { configureAxiosAuth } from './services/axiosClient';
import { clearSession, fetchCurrentUser, setRefreshedSession } from './store/slices/authSlice';
import { fetchCart } from './store/slices/cartSlice';
import { fetchWishlist } from './store/slices/wishlistSlice';
import { fetchNotifications } from './store/slices/notificationSlice';
import { useSocket } from './hooks/useSocket';
import AppRoutes from './routes/AppRoutes';
import ToastContainer from './components/common/ToastContainer';

function AppBootstrapper() {
  const dispatch = useDispatch();
  const { accessToken, isAuthenticated } = useSelector((state) => state.auth);

  useSocket();

  useEffect(() => {
    configureAxiosAuth({
      getToken: () => localStorage.getItem('sky_access_token'),
      onRefreshed: (payload) => dispatch(setRefreshedSession(payload)),
      onExpired: () => dispatch(clearSession()),
    });

    if (accessToken) {
      dispatch(fetchCurrentUser());
    }
  }, [dispatch]);

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchCart());
      dispatch(fetchWishlist());
      dispatch(fetchNotifications());
    }
  }, [isAuthenticated, dispatch]);

  return (
    <>
      <AppRoutes />
      <ToastContainer />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppBootstrapper />
    </BrowserRouter>
  );
}
