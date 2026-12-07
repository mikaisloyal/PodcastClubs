import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/Layouts';
import { Button, ErrorBox } from '../components/ui';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/clubs';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Could not log in. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Log in">
      <form className="auth-form" onSubmit={submit}>
        <label htmlFor="email">Email Address</label>
        <input id="email" type="email" autoComplete="email" required value={email}
          onChange={(e) => setEmail(e.target.value)} placeholder="jasmine@gmail.com" />
        <label htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete="current-password" required value={password}
          onChange={(e) => setPassword(e.target.value)} placeholder="•••••••" />
        <Button type="submit" size="lg" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</Button>
        <ErrorBox>{error}</ErrorBox>
      </form>
      <div className="auth-links">
        <Link to="/reset-password">Reset Password</Link>
        <Link to="/register">Create Account</Link>
      </div>
    </AuthLayout>
  );
}
