'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Plus, Edit3, Trash2, ExternalLink, X } from 'lucide-react';
import { useToast } from '@/components/Toast';
import {
  DEFAULT_OPENING_VENUE,
  DEFAULT_SUBMISSION_INSTRUCTIONS,
  TENDER_CATEGORIES,
  type TenderRecord,
  type TenderStatus,
} from '@/lib/tenderTypes';

interface TenderFormState {
  referenceNo: string;
  title: string;
  category: string;
  status: TenderStatus;
  summary: string;
  requirements: string;
  eligibility: string;
  tenderFee: string;
  closingDate: string;
  openingVenue: string;
  submissionInstructions: string;
  documentUrl: string;
  contactPerson: string;
  contactEmail: string;
  contactPhone: string;
}

const EMPTY_FORM: TenderFormState = {
  referenceNo: '',
  title: '',
  category: TENDER_CATEGORIES[0],
  status: 'open',
  summary: '',
  requirements:
    '- Certificate of Incorporation / Business Registration\n- Valid Tax Compliance Certificate (KRA)\n- Copy of CR12 / Directors IDs\n- Valid AGPO Certificate (if applying under reserved category)\n- Duly completed, signed and stamped Confidential Business Questionnaire',
  eligibility: 'Open to All Qualified Bidders',
  tenderFee: 'Free Download / KES 1,000 Hard Copy',
  closingDate: '',
  openingVenue: DEFAULT_OPENING_VENUE,
  submissionInstructions: DEFAULT_SUBMISSION_INSTRUCTIONS,
  documentUrl: '',
  contactPerson: 'Procurement Office',
  contactEmail: 'info@borabuttc.ac.ke',
  contactPhone: '0746 211 764',
};

export default function AdminTendersPage() {
  const { showToast } = useToast();
  const [tenders, setTenders] = useState<TenderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<TenderFormState>(EMPTY_FORM);

  const loadTenders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/tenders', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setTenders(data.tenders || []);
      }
    } catch {
      showToast('Failed to load tender notices.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadTenders();
  }, [loadTenders]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (t: TenderRecord) => {
    setEditingId(t.id);
    setForm({
      referenceNo: t.referenceNo,
      title: t.title,
      category: t.category,
      status: t.status,
      summary: t.summary,
      requirements: t.requirements,
      eligibility: t.eligibility,
      tenderFee: t.tenderFee,
      closingDate: t.closingDate,
      openingVenue: t.openingVenue,
      submissionInstructions: t.submissionInstructions,
      documentUrl: t.documentUrl,
      contactPerson: t.contactPerson,
      contactEmail: t.contactEmail,
      contactPhone: t.contactPhone,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingId ? `/api/tenders/${editingId}` : '/api/tenders';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not save tender notice.', 'error');
        return;
      }
      showToast(editingId ? 'Tender notice updated.' : 'Tender advertisement published!', 'success');
      setModalOpen(false);
      setEditingId(null);
      await loadTenders();
    } catch {
      showToast('Network error while saving tender.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, refNo: string) => {
    const res = await fetch(`/api/tenders/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast(`Removed tender ${refNo}.`, 'success');
      loadTenders();
    } else {
      showToast('Could not delete tender notice.', 'error');
    }
  };

  const handleQuickStatus = async (id: string, status: TenderStatus) => {
    const res = await fetch(`/api/tenders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(`Tender status updated to ${status}.`, 'success');
      loadTenders();
    } else {
      showToast('Failed to update tender status.', 'error');
    }
  };

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '26px', color: 'var(--primary-navy)', marginBottom: '4px' }}>
            Tender Advertisements Management
          </h1>
          <p style={{ fontSize: '14px', color: 'var(--text-light)' }}>
            Publish, update, close, or archive official procurement tenders displayed on the public
            notice board.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link href="/tenders" target="_blank" className="btn btn-secondary">
            <span>View Public Notice Board</span>
            <ExternalLink size={14} />
          </Link>
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} />
            <span>Publish New Tender</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="empty-state-panel">Loading tenders...</div>
      ) : tenders.length === 0 ? (
        <div className="empty-state-panel">
          <h2 style={{ fontSize: '19px', color: 'var(--primary-navy)', marginBottom: '8px' }}>
            Ready to Publish Your First Tender Advertisement
          </h2>
          <p style={{ maxWidth: '54ch', margin: '0 auto 18px', fontSize: '14px', color: 'var(--text-light)' }}>
            Use the button below to advertise goods, works, food &amp; catering, or service tenders.
            Published notices appear immediately at <strong>/tenders</strong> with printable advert
            formatting.
          </p>
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} />
            <span>Create Tender Notice</span>
          </button>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="responsive-table-wrapper" style={{ marginBottom: 0 }}>
            <table className="responsive-table" style={{ fontSize: '13.5px' }}>
              <thead>
                <tr style={{ background: 'var(--primary-navy)', color: '#fff', textAlign: 'left' }}>
                  <th style={{ padding: '12px 16px' }}>Tender No.</th>
                  <th style={{ padding: '12px 16px' }}>Title &amp; Category</th>
                  <th style={{ padding: '12px 16px' }}>Closing Date</th>
                  <th style={{ padding: '12px 16px' }}>Status</th>
                  <th style={{ padding: '12px 16px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tenders.map((t) => (
                  <tr key={t.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 700, whiteSpace: 'nowrap' }}>
                      {t.referenceNo}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-dark)' }}>{t.title}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                        {t.category} &middot; {t.tenderFee}
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                      {t.closingDate ? t.closingDate.replace('T', ' ') : '—'}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <select
                        className="form-input"
                        style={{ padding: '6px 10px', fontSize: '12.5px', minWidth: '120px' }}
                        value={t.status}
                        onChange={(e) => handleQuickStatus(t.id, e.target.value as TenderStatus)}
                      >
                        <option value="open">Open</option>
                        <option value="closed">Closed</option>
                        <option value="awarded">Awarded</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          className="btn btn-secondary nav-compact-btn"
                          onClick={() => openEditModal(t)}
                        >
                          <Edit3 size={13} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger nav-compact-btn"
                          onClick={() => handleDelete(t.id, t.referenceNo)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setModalOpen(false)}>
          <div className="modal-panel" style={{ maxWidth: '760px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: '20px', color: 'var(--primary-navy)' }}>
                {editingId ? 'Edit Tender Advertisement' : 'Publish New Tender Advertisement'}
              </h2>
              <button
                type="button"
                className="modal-close-btn"
                aria-label="Close modal"
                onClick={() => setModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="tender-modal-body" style={{ paddingTop: '16px' }}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Tender Reference Number *</label>
                  <input
                    required
                    className="form-input"
                    placeholder="e.g. BTTC/TND/001/2025-2026"
                    value={form.referenceNo}
                    onChange={(e) => setForm({ ...form, referenceNo: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-input"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    {TENDER_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Tender Title *</label>
                <input
                  required
                  className="form-input"
                  placeholder="e.g. Supply and Delivery of Dry Foodstuffs and Kitchen Supplies"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Closing Date &amp; Time *</label>
                  <input
                    required
                    type="datetime-local"
                    className="form-input"
                    value={form.closingDate}
                    onChange={(e) => setForm({ ...form, closingDate: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as TenderStatus })}
                  >
                    <option value="open">Open for Bids</option>
                    <option value="closed">Closed</option>
                    <option value="awarded">Awarded</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Eligibility Group</label>
                  <input
                    className="form-input"
                    placeholder="e.g. Open / AGPO (Youth, Women & PWD)"
                    value={form.eligibility}
                    onChange={(e) => setForm({ ...form, eligibility: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Tender Document Fee</label>
                  <input
                    className="form-input"
                    value={form.tenderFee}
                    onChange={(e) => setForm({ ...form, tenderFee: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Scope &amp; Advertisement Summary *</label>
                <textarea
                  required
                  rows={3}
                  className="form-input"
                  placeholder="Describe the goods, works, or services being tendered..."
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Mandatory Requirements (one per line)</label>
                <textarea
                  rows={4}
                  className="form-input"
                  value={form.requirements}
                  onChange={(e) => setForm({ ...form, requirements: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Opening Venue</label>
                <input
                  className="form-input"
                  value={form.openingVenue}
                  onChange={(e) => setForm({ ...form, openingVenue: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Submission Instructions</label>
                <textarea
                  rows={3}
                  className="form-input"
                  value={form.submissionInstructions}
                  onChange={(e) => setForm({ ...form, submissionInstructions: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Tender Dossier Download URL (optional PDF/DOC link)</label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="https://... (leave blank if issued physically at Procurement Office)"
                  value={form.documentUrl}
                  onChange={(e) => setForm({ ...form, documentUrl: e.target.value })}
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Contact Officer</label>
                  <input
                    className="form-input"
                    value={form.contactPerson}
                    onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Phone</label>
                  <input
                    className="form-input"
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Tender Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
