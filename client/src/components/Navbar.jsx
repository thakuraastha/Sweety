import { Link, NavLink } from 'react-router-dom';
import { homePath, useAuth } from '../context/AuthContext';
import BrandMark from './BrandMark';
import ThemeToggle from './ThemeToggle';
import AlertBell from './AlertBell';

export default function Navbar() {
  const { user, role, isLoggedIn, logout } = useAuth();
  // Doctors often sign up as "Dr. X", so show their full name
  const displayName = role === 'doctor' ? user?.name : user?.name?.split(' ')[0];

  return (
    <header className="navbar-wrap">
      <div className="container">
        <div className="navbar">
          <Link to={isLoggedIn ? homePath(role) : '/login'} className="brand">
            <BrandMark />
            Sweety
          </Link>

          {isLoggedIn && (
            <nav className="nav-links" aria-label="Main">
              {role === 'doctor' ? (
                <>
                  <NavLink to="/patients">Patients</NavLink>
                  <AlertBell />
                  <NavLink to="/assistant">Assistant</NavLink>
                </>
              ) : (
                <>
                  <NavLink to="/" end>
                    Readings
                  </NavLink>
                  <NavLink to="/reports">Reports</NavLink>
                  <NavLink to="/assistant">Assistant</NavLink>
                  <NavLink to="/doctors">My doctors</NavLink>
                </>
              )}
            </nav>
          )}

          <div className="nav-right">
            <ThemeToggle />
            {isLoggedIn && (
              <div className="nav-user">
                <span className="nav-name">{displayName}</span>
                {role === 'doctor' && <span className="role-tag">Doctor</span>}
                <button type="button" className="btn btn-link" onClick={logout}>
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
