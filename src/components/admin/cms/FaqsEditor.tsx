'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Trash2, Save, ExternalLink } from 'lucide-react';
import { useToast } from '@/components/Toast';
import { FAQ_CATEGORIES, type FaqEntry } from '@/lib/siteContentTypes';

interface Props {
  initialData: FaqEntry[];
  onSaved: (next: FaqEntry[]) => void;
}

export default function FaqsEditor({ initialData, onSaved }: Props) {
  const { showToast } = useToast();
  const [items, setItems] = useState<FaqEntry[]>(initialData);
  const [saving, setSaving] = useState(false);

  const updateItem = (idx: number, patch: Partial<FaqEntry>) => {
    const next = [...items];
    next[idx] = { ...next[idx], ...patch };
    setItems(next);
  };

  const addFaq = () => {
    setItems([
      {
        id: `faq-${Date.now()}`,
        category: 'admissions',
        question: '',
        answer: '',
      },
      ...items,
    ]);
  };

  const removeFaq = (idx: number) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    const valid = items.filter((f) => f.question.trim() && f.answer.trim());
    setSaving(true);
    try {
      const res = await fetch('/api/site-content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section: 'faqs_list', data: valid }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to save FAQs.', 'error');
        return;
      }
      setItems(json.data);
      onSaved(json.data);
      showToast('FAQs updated live on /faqs!', 'success');
    } catch {
      showToast('Network error while saving FAQs.', 'error');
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
            Frequently Asked Questions Editor
          </h2>
          <p style={{ fontSize: '13.5px', color: 'var(--text-light)', margin: 0 }}>
            Keep admissions, fee, hostel, and TSC accreditation answers up to date.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Link href="/faqs" target="_blank" className="btn btn-secondary nav-compact-btn">
            <span>Preview /faqs</span>
            <ExternalLink size={13} />
          </Link>
          <button type="button" className="btn btn-secondary nav-compact-btn" onClick={addFaq}>
            <Plus size={14} />
            <span>Add Question</span>
          </button>
          <button type="button" className="btn btn-primary nav-compact-btn" disabled={saving} onClick={handleSave}>
            <Save size={14} />
            <span>{saving ? 'Saving...' : 'Save FAQs'}</span>
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {items.map((faq, idx) => (
          <div
            key={faq.id}
            style={{
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-md)',
              padding: '16px',
              background: 'var(--bg-main)',
            }}
          >
            <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '240px' }}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Question</label>
                    <input
                      className="form-input"
                      placeholder="Enter question..."
                      value={faq.question}
                      onChange={(e) => updateItem(idx, { question: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select
                      className="form-input"
                      value={faq.category}
                      onChange={(e) =>
                        updateItem(idx, { category: e.target.value as FaqEntry['category'] })
                      }
                    >
                      {FAQ_CATEGORIES.map((c) => (
                        <option key={c.key} value={c.key}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Answer</label>
                  <textarea
                    rows={3}
                    className="form-input"
                    placeholder="Enter clear answer..."
                    value={faq.answer}
                    onChange={(e) => updateItem(idx, { answer: e.target.value })}
                  />
                </div>
              </div>
              <button
                type="button"
                className="btn btn-danger nav-compact-btn"
                aria-label="Remove FAQ"
                onClick={() => removeFaq(idx)}
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
        <button type="button" className="btn btn-secondary" onClick={addFaq}>
          <Plus size={15} />
          <span>Add Question</span>
        </button>
        <button type="button" className="btn btn-primary" disabled={saving} onClick={handleSave}>
          <Save size={15} />
          <span>{saving ? 'Saving...' : 'Save FAQs'}</span>
        </button>
      </div>
    </div>
  );
}
