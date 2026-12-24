'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { validateEmail, validateFullName, validatePassword, validatePhone } from '@/lib/validation';

export default function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusLabel, setStatusLabel] = useState('Creating account...');

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { cache: 'no-store', credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.user) {
          const dest = data.user.role === 'applicant' ? '/dashboard' : '/admin';
          window.location.assign(dest);
        }
      })
      .catch(() => {
        // stay on register page
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const nameCheck = validateFullName(fullName);
    if (!nameCheck.valid) {
      setError(nameCheck.error || 'Please enter your full name.');
      return;
    }

    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setError(emailCheck.error || 'Please enter a valid email address.');
      return;
    }

    const phoneCheck = validatePhone(phone, { label: 'Mobile phone number' });
    if (!phoneCheck.valid) {
      setError(phoneCheck.error || 'Please enter a valid phone number.');
      return;
    }

    const pwdCheck = validatePassword(password);
    if (!pwdCheck.valid) {
      setError(pwdCheck.error || 'Password must be at least 8 characters and include letters and numbers.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        cache: 'no-store',
        body: JSON.stringify({
          fullName: nameCheck.value,
          email: emailCheck.value,
          phone: phoneCheck.value,
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(
          res.status === 409
            ? 'An account with this email already exists. Please sign in instead.'
            : data.error || 'Registration failed. Please check your inputs.'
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
          'Your account was created, but your browser blocked the session cookie. Please allow cookies for this site or open the portal directly in a new tab and sign in.'
        );
        setLoading(false);
        return;
      }

      setStatusLabel('Opening your account...');
      // Broadcast auth change and perform full navigation so the fresh HttpOnly cookie
      // is guaranteed to reach server-rendered /dashboard layout.
      window.dispatchEvent(new Event('bttc-auth-change'));
      window.location.assign('/dashboard');
    } catch (err) {
      console.error('Registration submit error:', err);
      setError('A network error occurred. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-main)', padding: '20px' }}>
      <div className="form-card" style={{ margin: '0', maxWidth: '520px' }}>
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
            <div className="logo-icon">
              <img src="/images/bttc-badge.png?v=2" alt="Borabu TTC official badge" className="logo-badge-img" />
            </div>
            <span style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-dark)' }}>BORABU TTC</span>
          </Link>
        </div>

        <h1 className="form-title" style={{ fontSize: '24px' }}>Create Applicant Account</h1>
        <p className="form-subtitle">Register to begin your online application process.</p>

        {error && (
          <div className="alert alert-danger" style={{ padding: '12px 16px', fontSize: '13px' }}>
            <div>⚠️ {error}</div>
          </div>
        )}

        <form onSubmit={handleRegister}>
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              required
              placeholder="Enter your full official name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address *</label>
            <input
              type="email"
              required
              placeholder="Enter your valid email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Phone Number *</label>
            <input
              type="tel"
              required
              placeholder="Enter phone number (e.g. 0712345678)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="form-input"
            />
          </div>

          <div className="form-grid" style={{ marginBottom: '0' }}>
            <div className="form-group">
              <label className="form-label">Password *</label>
              <input
                type="password"
                required
                placeholder="Min 8 chars, letters & numbers"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="form-input"
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Confirm Password *</label>
              <input
                type="password"
                required
                placeholder="Confirm your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="form-input"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }}>
            {loading ? statusLabel : 'Register & Start Application'}
          </button>
        </form>

        <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '14px', color: 'var(--text-light)' }}>
          Already have an account?{' '}
          <Link href="/login" prefetch={false} className="form-link">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
