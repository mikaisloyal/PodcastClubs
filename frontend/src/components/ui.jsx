import { Link } from 'react-router-dom';
import cover from '../assets/cover-placeholder.svg';
import { CheckIcon } from './Icons';

/** Gradient panel with the offset "shadow card" behind it, as in the mockups. */
export function Card({ className = '', children, ...rest }) {
  return (
    <section className={`card ${className}`} {...rest}>
      <div className="card-inner">{children}</div>
    </section>
  );
}

export function Button({ size = 'md', className = '', ...rest }) {
  return <button className={`btn btn-${size} ${className}`} {...rest} />;
}

export function RoleBadge({ role, large = false }) {
  return <span className={`badge ${large ? 'badge-lg' : ''}`}>{role === 'admin' ? 'Admin' : 'Member'}</span>;
}

export function Cover({ src, alt = '', size = 96 }) {
  return <img className="cover" src={src || cover} alt={alt} width={size} height={size} style={{ width: size, height: size }} />;
}

export function ErrorBox({ children }) {
  if (!children) return null;
  return <div className="error-box" role="alert">{children}</div>;
}

export function SuccessToast({ children }) {
  if (!children) return null;
  return (
    <div className="success-toast" role="status">
      <CheckIcon className="success-icon" />
      <span>{children}</span>
    </div>
  );
}

export function Breadcrumb({ current }) {
  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <Link to="/clubs">My Clubs</Link> <span aria-hidden>&gt;</span> {current}
    </nav>
  );
}

export function PageTitle({ children }) {
  return <h1 className="page-title" data-text={children}>{children}</h1>;
}

export function Spinner({ label = 'Loading…' }) {
  return <div className="spinner" role="status">{label}</div>;
}
