import { NavLink, useNavigate } from 'react-router-dom';
import logo from '../assets/logo.png';
import { useAuth } from '../context/AuthContext';
import { initials } from '../utils/format';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="navbar">
      <NavLink to="/clubs" className="navbar-logo" aria-label="Podcast Clubs home">
        <img src={logo} alt="Podcast Clubs" />
      </NavLink>
      <nav className="navbar-links">
        <NavLink to="/clubs">My Clubs</NavLink>
        <NavLink to="/search">Search Podcasts</NavLink>
      </nav>
      <div className="navbar-right">
        <button className="link-button" onClick={handleLogout}>Log out</button>
        <span className="avatar" title={user?.displayName}>{initials(user?.displayName)}</span>
      </div>
    </header>
  );
}
