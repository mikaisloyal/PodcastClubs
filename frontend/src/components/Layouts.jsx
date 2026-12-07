import { Navigate, Outlet, useLocation } from 'react-router-dom';
import logo from '../assets/logo.png';
import { useAuth } from '../context/AuthContext';
import Navbar from './Navbar';
import { Spinner } from './ui';

/** Pages after login: navbar + page content. Sends logged-out users to /login. */
export function AppLayout() {
  const { user, checking } = useAuth();
  const location = useLocation();
  if (checking) return <div className="page-bg center"><Spinner /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return (
    <div className="page-bg">
      <Navbar />
      <main className="page"><Outlet /></main>
    </div>
  );
}

/** Log in / Create account / Reset password: big logo + octagon card. */
export function AuthLayout({ title, children }) {
  const { user, checking } = useAuth();
  if (!checking && user) return <Navigate to="/clubs" replace />;
  return (
    <div className="page-bg auth-page">
      <img className="auth-logo" src={logo} alt="Podcast Clubs" />
      <div className="octagon">
        <h1>{title}</h1>
        {children}
      </div>
    </div>
  );
}
