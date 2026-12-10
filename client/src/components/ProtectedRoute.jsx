import { Navigate, Outlet } from 'react-router-dom';
import { homePath, useAuth } from '../context/AuthContext';

// Only for logged in users. If `role` is given, other roles are sent to their own home page.
export default function ProtectedRoute({ role }) {
  const { isLoggedIn, role: userRole } = useAuth();

  if (!isLoggedIn) return <Navigate to="/login" replace />;
  if (role && userRole !== role) return <Navigate to={homePath(userRole)} replace />;
  return <Outlet />;
}
