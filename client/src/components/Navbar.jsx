import { Link, NavLink } from 'react-router-dom';
import { homePath, useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, role, isLoggedIn, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to={isLoggedIn ? homePath(role) : '/login'} className="brand">
          <span className="brand-drop" aria-hidden="true" />
          Sweety
        </Link>

        {isLoggedIn && (
          <nav className="nav-links">
            {role === 'doctor' ? (
              <NavLink to="/patients">Patients</NavLink>
            ) : (
              <>
                <NavLink to="/" end>
                  Readings
                </NavLink>
                <NavLink to="/reports">Reports</NavLink>
                <NavLink to="/doctors">My doctors</NavLink>
              </>
            )}
            <span className="nav-user">
              {/* Doctors often sign up as "Dr. X", so show their full name */}
              Hi, {role === 'doctor' ? user?.name : user?.name?.split(' ')[0]}
              {role === 'doctor' && <span className="role-tag">Doctor</span>}
            </span>
            <button type="button" className="btn btn-link" onClick={logout}>
              Log out
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}
