'use client';

import { useState } from 'react';
import { LogOut } from 'lucide-react';

interface LogoutButtonProps {
  className?: string;
  label?: string;
  style?: React.CSSProperties;
}

export default function LogoutButton({
  className = 'btn btn-danger',
  label = 'Sign Out',
  style,
}: LogoutButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });
      if (res.ok) {
        window.dispatchEvent(new Event('bttc-auth-change'));
        window.location.assign('/');
        return;
      }
      setLoading(false);
    } catch (err) {
      console.error('Logout error:', err);
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className={className}
      style={style}
      aria-label={label}
    >
      <LogOut size={14} />
      <span>{loading ? 'Signing out...' : label}</span>
    </button>
  );
}
