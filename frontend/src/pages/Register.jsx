import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/Layouts';
import { Button, ErrorBox } from '../components/ui';
import { useAuth } from '../context/AuthContext';

// Same rule as the SRS: at least 8 characters, one number and one special character.
export const PASSWORD_RULE = /^(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ displayName: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!form.displayName.trim()) return setError('Please enter a display name.');
    if (!PASSWORD_RULE.test(form.password)) {
      return setError('Password must be at least 8 characters and include one number and one special character.');
    }
    setBusy(true);
    try {
      await register({ ...form, displayName: form.displayName.trim(), email: form.email.trim() });
      navigate('/clubs', { replace: true });
    } catch (err) {
      setError(/exist|taken|unique/i.test(err.message) ? 'An account with this email already exists.' : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Create Account">
      <form className="auth-form" onSubmit={submit}>
        <label htmlFor="name">Display Name</label>
        <input id="name" maxLength={50} required value={form.displayName} onChange={set('displayName')} placeholder="Jasmine" />
        <label htmlFor="email">Email Address</label>
        <input id="email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} placeholder="jasmine@gmail.com" />
        <label htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete="new-password" required value={form.password} onChange={set('password')} placeholder="•••••••" />
        <p className="hint">At least 8 characters including one number and one special character.</p>
        <Button type="submit" size="lg" disabled={busy}>{busy ? 'Creating…' : 'Create'}</Button>
        <ErrorBox>{error}</ErrorBox>
      </form>
      <div className="auth-links">
        <Link to="/login">Already have an account? Log in</Link>
      </div>
    </AuthLayout>
  );
}
