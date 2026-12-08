import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  async function handleLogout() {
    const confirmed = window.confirm('Are you sure you want to log out?');
    if (!confirmed) return;

    try {
      await logout();
      window.alert('You have been logged out successfully.');
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      setMenuOpen(false);
      navigate('/');
    }
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="navbar-brand" onClick={closeMenu}>
          <div className="brand-logo" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
          <span>Sudoku Challenge</span>
        </Link>

        <button
          type="button"
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation menu"
        >
          {menuOpen ? '✕' : '☰'}
        </button>

        <div className={`navbar-collapse ${menuOpen ? 'open' : ''}`}>
          <nav className="navbar-links">
            <NavLink to="/" end className="nav-link" onClick={closeMenu}>
              Home
            </NavLink>
            {user && (
              <>
                <NavLink to="/dashboard" className="nav-link" onClick={closeMenu}>
                  Dashboard
                </NavLink>
                <NavLink to="/game" className="nav-link" onClick={closeMenu}>
                  Play
                </NavLink>
                <NavLink to="/history" className="nav-link" onClick={closeMenu}>
                  History
                </NavLink>
              </>
            )}
          </nav>

          <div className="navbar-actions">
            {user ? (
              <>
                <span className="navbar-user">Hi, {user.name}</span>
                <button type="button" className="btn btn-outline-light btn-sm" onClick={handleLogout}>
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline-light btn-sm" onClick={closeMenu}>
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm" onClick={closeMenu}>
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
