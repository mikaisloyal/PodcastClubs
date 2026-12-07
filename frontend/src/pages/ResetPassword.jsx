import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../components/Layouts';
import { Button } from '../components/ui';

// The backend reset flow is not built yet. This page collects the email so the
// link from Log in works; hook it to a Django endpoint (e.g. /api/password-reset/) later.
export default function ResetPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  return (
    <AuthLayout title="Reset Password">
      {sent ? (
        <p className="auth-message">If an account exists for <b>{email}</b>, a reset link will be sent to it.</p>
      ) : (
        <form className="auth-form" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
          <label htmlFor="email">Email Address</label>
          <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jasmine@gmail.com" />
          <Button type="submit" size="lg">Send link</Button>
        </form>
      )}
      <div className="auth-links"><Link to="/login">Back to Log in</Link></div>
    </AuthLayout>
  );
}
