import { Navigate, Outlet } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';

interface Props {
  allowedRoles?: string[];
}

export default function ProtectedRoute({ allowedRoles }: Props) {
  const { isAuthenticated, user } = useAuthStore();
  const toastShown = useRef(false);

  const isDenied = allowedRoles && user && !allowedRoles.includes(user.role);

  useEffect(() => {
    if (isDenied && !toastShown.current) {
      toastShown.current = true;
      toast.error('Access denied. You do not have permission to view that page.');
    }
  }, [isDenied]);

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (isDenied) return <Navigate to="/" replace />;

  return <Outlet />;
}
