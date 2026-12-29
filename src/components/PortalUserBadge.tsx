'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { getInitials } from '@/lib/studentProfileTypes';

interface PortalUserBadgeProps {
  initialName: string;
}

export default function PortalUserBadge({ initialName }: PortalUserBadgeProps) {
  const [fullName, setFullName] = useState(initialName);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  const loadSummary = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/profile', {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.user?.fullName) {
        setFullName(data.user.fullName);
      }
      setAvatarUrl(data?.user?.avatarUrl || null);
      setImgError(false);
    } catch {
      // Keep current displayed name silently on transient errors
    }
  }, []);

  useEffect(() => {
    loadSummary();
    const handler = () => {
      void loadSummary();
    };
    window.addEventListener('bttc-profile-updated', handler);
    return () => {
      window.removeEventListener('bttc-profile-updated', handler);
    };
  }, [loadSummary]);

  const showImage = Boolean(avatarUrl && !imgError);

  return (
    <Link
      href="/dashboard/settings"
      title="View & update my profile"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '9px',
        textDecoration: 'none',
        color: 'var(--text-dark)',
        padding: '4px 10px 4px 4px',
        borderRadius: '999px',
        border: '1px solid var(--border-light)',
        background: 'var(--bg-main)',
      }}
    >
      <div
        style={{
          width: '32px',
          height: '32px',
          borderRadius: '50%',
          overflow: 'hidden',
          background: 'var(--primary-navy, #0f294a)',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '12px',
          fontWeight: '700',
          flexShrink: 0,
        }}
      >
        {showImage ? (
          <img
            src={avatarUrl!}
            alt={`${fullName} profile photo`}
            onError={() => setImgError(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <span>{getInitials(fullName)}</span>
        )}
      </div>
      <span
        className="portal-user-welcome"
        style={{ fontSize: '13px', fontWeight: '600', maxWidth: '170px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
      >
        {fullName}
      </span>
    </Link>
  );
}
