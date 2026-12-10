import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { PageLoader } from '../components/common/LoadingSkeleton';

export function ProtectedRoute({ allowedRoles }) {
  const { isAuthenticated, user, initializing } = useSelector((state) => state.auth);
  const location = useLocation();

  if (initializing) {
    return <PageLoader label="Verifying session..." />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    if (user.role === 'merchant') return <Navigate to="/merchant" replace />;
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
