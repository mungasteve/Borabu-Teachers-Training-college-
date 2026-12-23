'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Trash2, Save, Upload, ExternalLink, UserRound } from 'lucide-react';
import { useToast } from '@/components/Toast';
import type { LeadershipMember } from '@/lib/siteContentTypes';
import { uploadAdminFile } from '@/components/admin/cms/uploadHelper';

interface Props {
  initialData: LeadershipMember[];
  onSaved: (next: LeadershipMember[]) => void;
}

const TIER_OPTIONS = [
  'Executive Governance',
  'Senior Management',
  'Academic, Welfare & Support Offices',
];

export default function LeadershipEditor({ initialData, onSaved }: Props) {
  const { showToast } = useToast();
  const [items, setItems] = useState<LeadershipMember[]>(initialData);
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const updateItem = (idx: number, patch: Partial<LeadershipMember>) => {
    const next = [...items];
    next[idx] = { ...next[idx], ...patch };
    setItems(next);
  };

  const addMember = () => {
    const id = `ldr-${Date.now()}`;
    setItems([
      ...items,
      {
        id,
        tier: 'Academic, Welfare & Support Offices',
        office: 'New Office / HoD',
        personName: '',
        statusNote: 'Name & Portrait Pending Official Release',
        unit: '',
        bio: '',
        photoUrl: '',
      },
    ]);
  };

  const removeMember = (idx: number) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  const handlePhotoUpload = async (idx: number, id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingId(id);
    try {
      const asset = await uploadAdminFile(file);
      updateItem(idx, { photoUrl: asset.url });
      showToast('Portrait uploaded. Click Save Hierarchy to publish.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploadingId(null);
      e.target.value = '';
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/site-content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section: 'leadership_directory', data: items }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to save leadership hierarchy.', 'error');
        return;
      }
      onSaved(json.data);
      showToast('Administrative hierarchy updated live on /about!', 'success');
    } catch {
      showToast('Network error while saving leadership directory.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card" style={{ padding: '24px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div>
          <h2 style={{ fontSize: '20px', color: 'var(--primary-navy)', marginBottom: '4px' }}>
            Leadership &amp; Administrative Hierarchy
          </h2>
          <p style={{ fontSize: '13.5px', color: 'var(--text-light)', margin: 0 }}>
            Add the Chief Principal, Deputy Principals, Registrar, Bursar, and HoDs names and upload official portraits.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Link href="/about" target="_blank" className="btn btn-secondary nav-compact-btn">
            <span>Preview /about</span>
            <ExternalLink size={13} />
          </Link>
          <button type="button" className="btn btn-secondary nav-compact-btn" onClick={addMember}>
            <Plus size={14} />
            <span>Add Office</span>
          </button>
          <button type="button" className="btn btn-primary nav-compact-btn" disabled={saving} onClick={handleSave}>
            <Save size={14} />
            <span>{saving ? 'Saving...' : 'Save Hierarchy'}</span>
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {items.map((member, idx) => (
          <div
            key={member.id}
            style={{
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-md)',
              padding: '16px',
              background: 'var(--bg-main)',
            }}
          >
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', width: '96px', flexShrink: 0 }}>
                <div
                  style={{
                    width: '78px',
                    height: '78px',
                    borderRadius: '50%',
                    overflow: 'hidden',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-light)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--primary-blue)',
                  }}
                >
                  {member.photoUrl ? (
                    <img
                      src={member.photoUrl}
                      alt={member.personName || member.office}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <UserRound size={30} />
                  )}
                </div>
                <label className="btn btn-secondary nav-compact-btn" style={{ cursor: 'pointer', fontSize: '11.5px', padding: '4px 8px' }}>
                  <Upload size={12} />
                  <span>{uploadingId === member.id ? '...' : 'Photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handlePhotoUpload(idx, member.id, e)}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>

              <div style={{ flex: 1, minWidth: '240px' }}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Office / Title</label>
                    <input
                      className="form-input"
                      value={member.office}
                      onChange={(e) => updateItem(idx, { office: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Full Name (leave blank if pending)</label>
                    <input
                      className="form-input"
                      placeholder="e.g. Mr. / Mrs. / Dr. Full Name"
                      value={member.personName}
                      onChange={(e) => updateItem(idx, { personName: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Hierarchy Tier</label>
                    <select
                      className="form-input"
                      value={member.tier}
                      onChange={(e) => updateItem(idx, { tier: e.target.value })}
                    >
                      {TIER_OPTIONS.map((tier) => (
                        <option key={tier} value={tier}>{tier}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit / Mandate</label>
                    <input
                      className="form-input"
                      value={member.unit}
                      onChange={(e) => updateItem(idx, { unit: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Portrait URL (auto-filled on upload)</label>
                    <input
                      className="form-input"
                      value={member.photoUrl}
                      placeholder="/api/media/... or https://..."
                      onChange={(e) => updateItem(idx, { photoUrl: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Fallback Note (shown if name is blank)</label>
                    <input
                      className="form-input"
                      value={member.statusNote}
                      onChange={(e) => updateItem(idx, { statusNote: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Role Description</label>
                  <textarea
                    rows={2}
                    className="form-input"
                    value={member.bio}
                    onChange={(e) => updateItem(idx, { bio: e.target.value })}
                  />
                </div>
              </div>

              <button
                type="button"
                className="btn btn-danger nav-compact-btn"
                aria-label={`Remove ${member.office}`}
                onClick={() => removeMember(idx)}
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
        <button type="button" className="btn btn-secondary" onClick={addMember}>
          <Plus size={15} />
          <span>Add Office</span>
        </button>
        <button type="button" className="btn btn-primary" disabled={saving} onClick={handleSave}>
          <Save size={15} />
          <span>{saving ? 'Saving...' : 'Save Hierarchy'}</span>
        </button>
      </div>
    </div>
  );
}
