'use client';

import { useState } from 'react';
import { Save } from 'lucide-react';
import { useToast } from '@/components/Toast';
import type { CollegeProfileContent } from '@/lib/siteContentTypes';

interface Props {
  initialData: CollegeProfileContent;
  onSaved: (next: CollegeProfileContent) => void;
}

export default function CollegeProfileEditor({ initialData, onSaved }: Props) {
  const { showToast } = useToast();
  const [data, setData] = useState<CollegeProfileContent>(initialData);
  const [phonesText, setPhonesText] = useState(initialData.phones.join(' | '));
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: CollegeProfileContent = {
        ...data,
        phones: phonesText
          .split(/[|,]/)
          .map((p) => p.trim())
          .filter(Boolean),
      };
      const res = await fetch('/api/site-content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section: 'college_profile', data: payload }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to save college details.', 'error');
        return;
      }
      onSaved(json.data);
      showToast('College contact, bank, and About details updated live!', 'success');
    } catch {
      showToast('Network error while saving college details.', 'error');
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
            Contact, Bank, Paybill &amp; About Details
          </h2>
          <p style={{ fontSize: '13.5px', color: 'var(--text-light)', margin: 0 }}>
            Changes update automatically on the Footer, Contact, Fees, and About pages.
          </p>
        </div>
        <button type="button" className="btn btn-primary nav-compact-btn" disabled={saving} onClick={handleSave}>
          <Save size={14} />
          <span>{saving ? 'Saving...' : 'Save College Details'}</span>
        </button>
      </div>

      <h3 style={{ fontSize: '15px', color: 'var(--primary-blue)', marginBottom: '12px' }}>
        Address &amp; Contact Information
      </h3>
      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">College Full Name</label>
          <input
            className="form-input"
            value={data.name}
            onChange={(e) => setData({ ...data, name: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Postal Address</label>
          <input
            className="form-input"
            value={data.postalAddress}
            onChange={(e) => setData({ ...data, postalAddress: e.target.value })}
          />
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Physical Location Description</label>
        <input
          className="form-input"
          value={data.physicalLocation}
          onChange={(e) => setData({ ...data, physicalLocation: e.target.value })}
        />
      </div>

      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Phone Numbers (separate with |)</label>
          <input
            className="form-input"
            value={phonesText}
            onChange={(e) => setPhonesText(e.target.value)}
            placeholder="0746 211 764 | 0727 433 205"
          />
        </div>
        <div className="form-group">
          <label className="form-label">Official Email</label>
          <input
            type="email"
            className="form-input"
            value={data.email}
            onChange={(e) => setData({ ...data, email: e.target.value })}
          />
        </div>
      </div>

      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Office Hours</label>
          <input
            className="form-input"
            value={data.officeHours}
            onChange={(e) => setData({ ...data, officeHours: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Google Maps Link</label>
          <input
            type="url"
            className="form-input"
            value={data.mapsUrl}
            onChange={(e) => setData({ ...data, mapsUrl: e.target.value })}
          />
        </div>
      </div>

      <h3 style={{ fontSize: '15px', color: 'var(--primary-blue)', margin: '20px 0 12px' }}>
        Official Bank &amp; M-Pesa Payment Details
      </h3>
      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Bank Name</label>
          <input
            className="form-input"
            value={data.bankName}
            onChange={(e) => setData({ ...data, bankName: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Branch</label>
          <input
            className="form-input"
            value={data.bankBranch}
            onChange={(e) => setData({ ...data, bankBranch: e.target.value })}
          />
        </div>
      </div>
      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Account Name</label>
          <input
            className="form-input"
            value={data.accountName}
            onChange={(e) => setData({ ...data, accountName: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Account Number</label>
          <input
            className="form-input"
            value={data.accountNumber}
            onChange={(e) => setData({ ...data, accountNumber: e.target.value })}
          />
        </div>
      </div>
      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">M-Pesa Paybill Number</label>
          <input
            className="form-input"
            value={data.mpesaPaybill}
            onChange={(e) => setData({ ...data, mpesaPaybill: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">M-Pesa Account Format</label>
          <input
            className="form-input"
            value={data.mpesaAccountFormat}
            onChange={(e) => setData({ ...data, mpesaAccountFormat: e.target.value })}
          />
        </div>
      </div>

      <h3 style={{ fontSize: '15px', color: 'var(--primary-blue)', margin: '20px 0 12px' }}>
        About Page: History, Mission, Vision &amp; Motto
      </h3>
      <div className="form-group">
        <label className="form-label">History Paragraph 1</label>
        <textarea
          rows={3}
          className="form-input"
          value={data.historyParagraph1}
          onChange={(e) => setData({ ...data, historyParagraph1: e.target.value })}
        />
      </div>
      <div className="form-group">
        <label className="form-label">History Paragraph 2</label>
        <textarea
          rows={3}
          className="form-input"
          value={data.historyParagraph2}
          onChange={(e) => setData({ ...data, historyParagraph2: e.target.value })}
        />
      </div>
      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Mission</label>
          <textarea
            rows={3}
            className="form-input"
            value={data.mission}
            onChange={(e) => setData({ ...data, mission: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Vision</label>
          <textarea
            rows={3}
            className="form-input"
            value={data.vision}
            onChange={(e) => setData({ ...data, vision: e.target.value })}
          />
        </div>
      </div>
      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">College Motto</label>
          <input
            className="form-input"
            value={data.motto}
            onChange={(e) => setData({ ...data, motto: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Motto Subtext</label>
          <input
            className="form-input"
            value={data.mottoSubtext}
            onChange={(e) => setData({ ...data, mottoSubtext: e.target.value })}
          />
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
        <button type="button" className="btn btn-primary" disabled={saving} onClick={handleSave}>
          <Save size={15} />
          <span>{saving ? 'Saving...' : 'Save College Details'}</span>
        </button>
      </div>
    </div>
  );
}
