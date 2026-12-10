import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isLoggedIn, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-drop" aria-hidden="true" />
          Sweety
        </Link>

        {isLoggedIn && (
          <nav className="nav-links">
            <NavLink to="/" end>
              Readings
            </NavLink>
            <NavLink to="/reports">Reports</NavLink>
            <span className="nav-user">Hi, {user?.name?.split(' ')[0]}</span>
            <button type="button" className="btn btn-link" onClick={logout}>
              Log out
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}
