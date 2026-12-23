'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';

interface Programme {
  id: string;
  name: string;
  code: string;
  level: string;
  duration: string;
  minGradeRequirement: {
    meanGrade: string;
    subjects: Record<string, string>;
  };
}

export default function ApplyPage() {
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [startingId, setStartingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const router = useRouter();

  const loadProgrammes = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/programmes', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoadError(data.error || 'Could not load available programmes. Please retry.');
        return;
      }
      setProgrammes(Array.isArray(data.programmes) ? data.programmes : []);
    } catch (err) {
      console.error('Failed to load programmes:', err);
      setLoadError('Network error while loading programmes. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProgrammes();
  }, [loadProgrammes]);

  const handleStartApplication = async (programmeId: string) => {
    if (startingId) return;
    setError('');
    setStartingId(programmeId);
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ programmeId }),
      });

      if (res.status === 401) {
        window.location.assign('/login?redirect=/dashboard/apply');
        return;
      }

      const data = await res.json().catch(() => ({}));

      if (res.ok || res.status === 409) {
        const id = data.applicationId;
        if (id) {
          router.push(`/dashboard/apply/${id}`);
          return;
        }
        setError(data.error || 'You already have an active application file.');
      } else {
        setError(data.error || 'Failed to start application draft.');
      }
    } catch (err) {
      console.error('Failed to instantiate application:', err);
      setError('A network error occurred. Please try again.');
    } finally {
      setStartingId(null);
    }
  };

  return (
    <div style={{ maxWidth: '850px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '28px' }}>Select a Programme of Study</h1>
        <p style={{ color: 'var(--text-light)', fontSize: '14px' }}>
          Choose the course you want to apply for. Any existing draft for the same course will reopen automatically.
        </p>
      </div>

      {error && (
        <div className="alert alert-danger" style={{ marginBottom: '16px' }}>
          <div>{error}</div>
        </div>
      )}

      {loadError ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <p style={{ color: 'var(--text-main)', marginBottom: '16px' }}>{loadError}</p>
          <button type="button" onClick={loadProgrammes} className="btn btn-primary">
            Retry Loading Courses
          </button>
        </div>
      ) : loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-light)' }}>
          Loading available college courses...
        </div>
      ) : programmes.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <p style={{ color: 'var(--text-light)', marginBottom: '14px' }}>
            No open programmes are currently listed. Please check back later or contact Admissions.
          </p>
          <button type="button" onClick={loadProgrammes} className="btn btn-secondary">
            Refresh List
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {programmes.map((prog) => {
            const isStarting = startingId === prog.id;
            return (
              <div
                key={prog.id}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-light)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '24px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '20px',
                }}
              >
                <div style={{ flex: '1 1 320px' }}>
                  <span
                    style={{
                      fontSize: '10px',
                      background: 'var(--primary-light)',
                      color: 'var(--primary-blue)',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontWeight: '700',
                      textTransform: 'uppercase',
                      display: 'inline-block',
                      marginBottom: '8px',
                    }}
                  >
                    {prog.level}
                  </span>
                  <h3 style={{ fontSize: '18px', color: 'var(--text-dark)' }}>{prog.name}</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-light)', marginTop: '4px' }}>
                    Course Code: <strong>{prog.code}</strong> | Duration: <strong>{prog.duration}</strong>
                  </p>
                  <div style={{ marginTop: '10px', fontSize: '12px', color: 'var(--text-main)' }}>
                    Minimum Mean Grade: <strong>{prog.minGradeRequirement?.meanGrade || 'See prospectus'}</strong>
                  </div>
                </div>
                <div style={{ flex: '0 0 auto', minWidth: '180px' }}>
                  <button
                    type="button"
                    disabled={Boolean(startingId)}
                    onClick={() => handleStartApplication(prog.id)}
                    className="btn btn-primary"
                    style={{ width: '100%', padding: '12px 16px' }}
                  >
                    {isStarting ? 'Opening Form...' : 'Start Application'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
