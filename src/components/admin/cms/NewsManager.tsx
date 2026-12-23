'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Plus, Edit3, Trash2, ExternalLink, X, Eye, EyeOff } from 'lucide-react';
import { useToast } from '@/components/Toast';
import { NEWS_CATEGORIES, type NewsArticleRecord } from '@/lib/siteContentTypes';

interface NewsFormState {
  title: string;
  category: string;
  dateLabel: string;
  excerpt: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  isPublished: boolean;
}

const makeEmptyForm = (): NewsFormState => ({
  title: '',
  category: 'Admissions',
  dateLabel: new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: '2-digit',
    year: 'numeric',
  }),
  excerpt: '',
  body: '',
  ctaLabel: 'Learn More',
  ctaHref: '/admissions',
  isPublished: true,
});

export default function NewsManager() {
  const { showToast } = useToast();
  const [articles, setArticles] = useState<NewsArticleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<NewsFormState>(makeEmptyForm());

  const loadArticles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/news?includeAll=true', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        setArticles(json.articles || []);
      }
    } catch {
      showToast('Failed to load news announcements.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  const openCreate = () => {
    setEditingId(null);
    setForm(makeEmptyForm());
    setModalOpen(true);
  };

  const openEdit = (art: NewsArticleRecord) => {
    setEditingId(art.id);
    setForm({
      title: art.title,
      category: art.category,
      dateLabel: art.dateLabel,
      excerpt: art.excerpt,
      body: art.body,
      ctaLabel: art.ctaLabel,
      ctaHref: art.ctaHref,
      isPublished: art.isPublished,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingId ? `/api/news/${editingId}` : '/api/news';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Could not save announcement.', 'error');
        return;
      }
      showToast(editingId ? 'Announcement updated!' : 'Announcement published!', 'success');
      setModalOpen(false);
      setEditingId(null);
      loadArticles();
    } catch {
      showToast('Network error while saving announcement.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (art: NewsArticleRecord) => {
    const res = await fetch(`/api/news/${art.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPublished: !art.isPublished }),
    });
    if (res.ok) {
      showToast(art.isPublished ? 'Moved to draft.' : 'Published live on /news!', 'success');
      loadArticles();
    } else {
      showToast('Failed to change visibility.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/news/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Announcement deleted.', 'success');
      loadArticles();
    } else {
      showToast('Failed to delete announcement.', 'error');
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
            News &amp; Announcements Manager
          </h2>
          <p style={{ fontSize: '13.5px', color: 'var(--text-light)', margin: 0 }}>
            Post new intake announcements, exam notices, workshops, or drafts shown on /news.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Link href="/news" target="_blank" className="btn btn-secondary nav-compact-btn">
            <span>Preview /news</span>
            <ExternalLink size={13} />
          </Link>
          <button type="button" className="btn btn-primary nav-compact-btn" onClick={openCreate}>
            <Plus size={14} />
            <span>New Announcement</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '28px', textAlign: 'center', color: 'var(--text-light)' }}>
          Loading announcements...
        </div>
      ) : articles.length === 0 ? (
        <div className="empty-state-panel">
          <p style={{ marginBottom: '12px' }}>No news announcements yet.</p>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={15} />
            <span>Create First Announcement</span>
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {articles.map((art) => (
            <div
              key={art.id}
              style={{
                border: '1px solid var(--border-light)',
                borderRadius: 'var(--radius-md)',
                padding: '16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '16px',
                flexWrap: 'wrap',
                background: art.isPublished ? 'var(--bg-card)' : 'var(--bg-main)',
              }}
            >
              <div style={{ flex: 1, minWidth: '240px' }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', background: 'var(--primary-light)', color: 'var(--primary-blue)' }}>
                    {art.category}
                  </span>
                  <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>{art.dateLabel}</span>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: art.isPublished ? 'rgba(16,185,129,0.12)' : 'rgba(100,116,139,0.15)',
                      color: art.isPublished ? '#047857' : '#475569',
                    }}
                  >
                    {art.isPublished ? 'Published' : 'Draft / Hidden'}
                  </span>
                </div>
                <h3 style={{ fontSize: '16px', color: 'var(--primary-navy)', marginBottom: '4px' }}>
                  {art.title}
                </h3>
                <p style={{ fontSize: '13.5px', color: 'var(--text-main)', margin: 0, lineHeight: 1.5 }}>
                  {art.excerpt}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary nav-compact-btn"
                  title={art.isPublished ? 'Hide from public site' : 'Publish live'}
                  onClick={() => togglePublish(art)}
                >
                  {art.isPublished ? <EyeOff size={13} /> : <Eye size={13} />}
                  <span>{art.isPublished ? 'Hide' : 'Publish'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary nav-compact-btn"
                  onClick={() => openEdit(art)}
                >
                  <Edit3 size={13} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  className="btn btn-danger nav-compact-btn"
                  onClick={() => handleDelete(art.id)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setModalOpen(false)}>
          <div className="modal-panel" style={{ maxWidth: '680px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: '19px', color: 'var(--primary-navy)' }}>
                {editingId ? 'Edit Announcement' : 'Publish New Announcement'}
              </h2>
              <button type="button" className="modal-close-btn" onClick={() => setModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="tender-modal-body" style={{ paddingTop: '14px' }}>
              <div className="form-group">
                <label className="form-label">Headline *</label>
                <input
                  required
                  className="form-input"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. January 2027 Intake Reporting Dates Released"
                />
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-input"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    {NEWS_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Display Date</label>
                  <input
                    className="form-input"
                    value={form.dateLabel}
                    onChange={(e) => setForm({ ...form, dateLabel: e.target.value })}
                    placeholder="e.g. September 02, 2026"
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Summary / Excerpt *</label>
                <textarea
                  required
                  rows={3}
                  className="form-input"
                  value={form.excerpt}
                  onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Full Notice Details (optional)</label>
                <textarea
                  rows={4}
                  className="form-input"
                  value={form.body}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
                  placeholder="Additional details shown below the excerpt on the News page..."
                />
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Action Button Text</label>
                  <input
                    className="form-input"
                    value={form.ctaLabel}
                    onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
                    placeholder="e.g. Apply Online"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Action Link (/path or https://...)</label>
                  <input
                    className="form-input"
                    value={form.ctaHref}
                    onChange={(e) => setForm({ ...form, ctaHref: e.target.value })}
                    placeholder="/register or /tenders"
                  />
                </div>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', fontSize: '14px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  style={{ width: '16px', height: '16px' }}
                />
                <span>Publish immediately on public News page</span>
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
