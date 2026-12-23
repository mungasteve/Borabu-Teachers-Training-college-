'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Trash2, Save, Upload, ExternalLink } from 'lucide-react';
import { useToast } from '@/components/Toast';
import type { GalleryEntry } from '@/lib/siteContentTypes';
import { uploadAdminFile } from '@/components/admin/cms/uploadHelper';

interface Props {
  initialData: GalleryEntry[];
  onSaved: (next: GalleryEntry[]) => void;
}

const GALLERY_CATEGORIES = [
  'Actual Campus',
  'Classrooms & Pedagogy',
  'Graduation',
  'Academic Facility',
  'Digital Learning',
  'Academics',
  'Student Life',
  'Sports & Culture',
];

export default function GalleryEditor({ initialData, onSaved }: Props) {
  const { showToast } = useToast();
  const [items, setItems] = useState<GalleryEntry[]>(initialData);
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const updateItem = (idx: number, patch: Partial<GalleryEntry>) => {
    const next = [...items];
    next[idx] = { ...next[idx], ...patch };
    setItems(next);
  };

  const addItem = () => {
    setItems([
      {
        id: `gal-${Date.now()}`,
        title: 'New Campus Photo',
        category: 'Classrooms & Pedagogy',
        description: '',
        imageUrl: '',
      },
      ...items,
    ]);
  };

  const removeItem = (idx: number) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  const handleUpload = async (idx: number, id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingId(id);
    try {
      const asset = await uploadAdminFile(file);
      updateItem(idx, { imageUrl: asset.url });
      showToast('Photo uploaded! Click Save Gallery to publish.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploadingId(null);
      e.target.value = '';
    }
  };

  const handleSave = async () => {
    const valid = items.filter((i) => i.title.trim() && i.imageUrl.trim());
    setSaving(true);
    try {
      const res = await fetch('/api/site-content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section: 'gallery_items', data: valid }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to save gallery.', 'error');
        return;
      }
      setItems(json.data);
      onSaved(json.data);
      showToast('Campus gallery updated live on /gallery!', 'success');
    } catch {
      showToast('Network error while saving gallery.', 'error');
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
            Campus, Classroom &amp; Graduation Gallery
          </h2>
          <p style={{ fontSize: '13.5px', color: 'var(--text-light)', margin: 0 }}>
            Upload new graduation, classroom, or facility photographs and edit captions shown on /gallery.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Link href="/gallery" target="_blank" className="btn btn-secondary nav-compact-btn">
            <span>Preview /gallery</span>
            <ExternalLink size={13} />
          </Link>
          <button type="button" className="btn btn-secondary nav-compact-btn" onClick={addItem}>
            <Plus size={14} />
            <span>Add Photo</span>
          </button>
          <button type="button" className="btn btn-primary nav-compact-btn" disabled={saving} onClick={handleSave}>
            <Save size={14} />
            <span>{saving ? 'Saving...' : 'Save Gallery'}</span>
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {items.map((item, idx) => (
          <div
            key={item.id}
            style={{
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-md)',
              padding: '16px',
              display: 'flex',
              gap: '16px',
              flexWrap: 'wrap',
              alignItems: 'flex-start',
              background: 'var(--bg-main)',
            }}
          >
            <div style={{ width: '140px', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div
                style={{
                  width: '140px',
                  height: '92px',
                  borderRadius: '6px',
                  overflow: 'hidden',
                  border: '1px solid var(--border-light)',
                  background: 'var(--bg-card)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px',
                  color: 'var(--text-light)',
                }}
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  'No photo'
                )}
              </div>
              <label className="btn btn-secondary nav-compact-btn" style={{ cursor: 'pointer', justifyContent: 'center' }}>
                <Upload size={13} />
                <span>{uploadingId === item.id ? 'Uploading...' : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleUpload(idx, item.id, e)}
                  style={{ display: 'none' }}
                />
              </label>
            </div>

            <div style={{ flex: 1, minWidth: '240px' }}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Photo Title</label>
                  <input
                    className="form-input"
                    value={item.title}
                    onChange={(e) => updateItem(idx, { title: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-input"
                    value={item.category}
                    onChange={(e) => updateItem(idx, { category: e.target.value })}
                  >
                    {GALLERY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Image URL</label>
                <input
                  className="form-input"
                  value={item.imageUrl}
                  placeholder="/api/media/... or https://..."
                  onChange={(e) => updateItem(idx, { imageUrl: e.target.value })}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Caption / Description</label>
                <textarea
                  rows={2}
                  className="form-input"
                  value={item.description}
                  onChange={(e) => updateItem(idx, { description: e.target.value })}
                />
              </div>
            </div>

            <button
              type="button"
              className="btn btn-danger nav-compact-btn"
              aria-label={`Remove ${item.title}`}
              onClick={() => removeItem(idx)}
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
        <button type="button" className="btn btn-secondary" onClick={addItem}>
          <Plus size={15} />
          <span>Add Photo</span>
        </button>
        <button type="button" className="btn btn-primary" disabled={saving} onClick={handleSave}>
          <Save size={15} />
          <span>{saving ? 'Saving...' : 'Save Gallery'}</span>
        </button>
      </div>
    </div>
  );
}
