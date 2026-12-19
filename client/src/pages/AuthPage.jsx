import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isRegister) await register(form.name, form.email, form.password);
      else await login(form.email, form.password);
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card narrow" onSubmit={onSubmit}>
      <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>
      {error && <div className="alert error">{error}</div>}
      {isRegister && (
        <label>Name<input name="name" value={form.name} onChange={onChange} required minLength={2} /></label>
      )}
      <label>Email<input name="email" type="email" value={form.email} onChange={onChange} required /></label>
      <label>Password<input name="password" type="password" value={form.password} onChange={onChange} required minLength={6} /></label>
      <button className="btn" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Register' : 'Login'}</button>
      <p className="muted">
        {isRegister ? <>Already have an account? <Link to="/login">Login</Link></> : <>New here? <Link to="/register">Register</Link></>}
      </p>
    </form>
  );
}
