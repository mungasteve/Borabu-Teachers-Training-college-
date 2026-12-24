'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { validateEmail } from '@/lib/validation';

function getHomeForRole(role?: string) {
  return role && role !== 'applicant' ? '/admin' : '/dashboard';
}

function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusLabel, setStatusLabel] = useState('Signing in...');
  const searchParams = useSearchParams();

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { cache: 'no-store', credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.user) {
          window.location.assign(getHomeForRole(data.user.role));
        }
      })
      .catch(() => {
        // stay on login page
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setError(emailCheck.error || 'Please enter a valid email address.');
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    setStatusLabel('Signing in...');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        cache: 'no-store',
        body: JSON.stringify({ email: emailCheck.value, password }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(
          res.status === 401
            ? data.error ||
                'Invalid email or password. If you do not have an account yet, click Register / Apply Now below.'
            : data.error || 'Login failed. Please check credentials.'
        );
        setLoading(false);
        return;
      }

      // Confirm the browser accepted the session cookie before navigating
      const meRes = await fetch('/api/auth/me', {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      if (!meRes.ok) {
        setError(
          'Your sign-in succeeded, but your browser blocked the session cookie. Please allow cookies for this site or open the portal directly in a new tab and try again.'
        );
        setLoading(false);
        return;
      }

      setStatusLabel('Opening your account...');
      // Broadcast auth change and perform full navigation so the fresh HttpOnly cookie
      // is guaranteed to reach server-rendered /dashboard or /admin layouts.
      window.dispatchEvent(new Event('bttc-auth-change'));
      const role = data.user?.role;
      const redirectParam = searchParams.get('redirect');
      const isSafeInternalRedirect =
        typeof redirectParam === 'string' &&
        redirectParam.startsWith('/') &&
        !redirectParam.startsWith('//') &&
        !redirectParam.includes('\\') &&
        !redirectParam.startsWith('/login') &&
        !redirectParam.startsWith('/register');

      const destination =
        isSafeInternalRedirect && redirectParam
          ? redirectParam
          : getHomeForRole(role);

      window.location.assign(destination);
    } catch (err) {
      console.error('Login submit error:', err);
      setError('A network error occurred. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-main)', padding: '20px' }}>
      <div className="form-card" style={{ margin: '0' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
            <div className="logo-icon">
              <img src="/images/bttc-badge.png?v=2" alt="Borabu TTC official badge" className="logo-badge-img" />
            </div>
            <span style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-dark)' }}>BORABU TTC</span>
          </Link>
        </div>

        <h1 className="form-title">Account Login</h1>
        <p className="form-subtitle">Access your application dashboard or admin panel.</p>

        {error && (
          <div className="alert alert-danger" style={{ padding: '12px 16px', fontSize: '13px' }}>
            <div>⚠️ {error}</div>
          </div>
        )}

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              required
              placeholder="Enter your registered email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              required
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="form-input"
            />
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }}>
            {loading ? statusLabel : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '14px', color: 'var(--text-light)' }}>
          Don&apos;t have an account?{' '}
          <Link href="/register" prefetch={false} className="form-link">
            Register / Apply Now
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-main)' }}>
        <div style={{ color: 'var(--text-light)', fontSize: '16px' }}>Loading...</div>
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}

