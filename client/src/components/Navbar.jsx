import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="nav">
      <NavLink to="/" className="brand">⚡ ChargeSmart</NavLink>
      <nav>
        <NavLink to="/">Stations</NavLink>
        {user ? (
          <>
            <NavLink to="/bookings">My Bookings</NavLink>
            <NavLink to="/vehicles">My Vehicles</NavLink>
            <span className="muted">Hi, {user.name.split(' ')[0]}</span>
            <button className="btn small ghost" onClick={() => { logout(); navigate('/login'); }}>Logout</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Login</NavLink>
            <NavLink to="/register" className="btn small">Register</NavLink>
          </>
        )}
      </nav>
    </header>
  );
}
