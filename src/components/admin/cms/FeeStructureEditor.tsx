'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Trash2, Calculator, Save, Upload, ExternalLink } from 'lucide-react';
import { useToast } from '@/components/Toast';
import type { OfficialFeeLine } from '@/lib/collegeInfo';
import type { FeeScheduleContent } from '@/lib/siteContentTypes';
import { uploadAdminFile } from '@/components/admin/cms/uploadHelper';

interface Props {
  initialData: FeeScheduleContent;
  onSaved: (next: FeeScheduleContent) => void;
}

function parseNum(val: string): number | null {
  const trimmed = val.trim();
  if (trimmed === '') return null;
  const num = Number(trimmed);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function sumRegular(lines: OfficialFeeLine[], year: 'year1' | 'year2' | 'year3'): number {
  return lines.reduce((acc, item) => {
    if (item.isSubtotal || item.isTotal || item.isGrandTotal || item.isSectionHeader) {
      return acc;
    }
    return acc + (item[year] ?? 0);
  }, 0);
}

export default function FeeStructureEditor({ initialData, onSaved }: Props) {
  const { showToast } = useToast();
  const [data, setData] = useState<FeeScheduleContent>(initialData);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const updateLine = (
    group: 'coreItems' | 'otherItems' | 'termlyBreakdown',
    index: number,
    patch: Partial<OfficialFeeLine>
  ) => {
    const next = [...data[group]];
    next[index] = { ...next[index], ...patch };
    setData({ ...data, [group]: next });
  };

  const addLine = (group: 'coreItems' | 'otherItems' | 'termlyBreakdown') => {
    const list = data[group];
    const maxSno = list.reduce((m, i) => Math.max(m, i.sno || 0), 0);
    const newLine: OfficialFeeLine = {
      sno: maxSno + 1,
      votehead: 'NEW VOTEHEAD',
      year1: 0,
      year2: null,
      year3: null,
      isTermRow: group === 'termlyBreakdown',
    };
    if (group === 'otherItems') {
      const grandIdx = list.findIndex((i) => i.isGrandTotal);
      if (grandIdx >= 0) {
        const next = [...list];
        next.splice(grandIdx, 0, newLine);
        setData({ ...data, otherItems: next });
        return;
      }
    }
    setData({ ...data, [group]: [...list, newLine] });
  };

  const removeLine = (group: 'coreItems' | 'otherItems' | 'termlyBreakdown', index: number) => {
    const next = data[group].filter((_, i) => i !== index);
    setData({ ...data, [group]: next });
  };

  const recalculateTotals = () => {
    const boardingLine = data.coreItems.find((i) =>
      i.votehead.toUpperCase().includes('BOARDING')
    );
    const coreWithoutTotalsOrBoarding = data.coreItems.filter(
      (i) => !i.isSubtotal && !i.isTotal && i !== boardingLine
    );

    const sub1 = sumRegular(coreWithoutTotalsOrBoarding, 'year1');
    const sub2 = sumRegular(coreWithoutTotalsOrBoarding, 'year2');
    const sub3 = sumRegular(coreWithoutTotalsOrBoarding, 'year3');

    const tot1 = sub1 + (boardingLine?.year1 ?? 0);
    const tot2 = sub2 + (boardingLine?.year2 ?? 0);
    const tot3 = sub3 + (boardingLine?.year3 ?? 0);

    const oth1 = sumRegular(data.otherItems, 'year1');
    const oth2 = sumRegular(data.otherItems, 'year2');
    const oth3 = sumRegular(data.otherItems, 'year3');

    const nextCore = data.coreItems.map((item) => {
      if (item.isSubtotal) return { ...item, year1: sub1, year2: sub2, year3: sub3 };
      if (item.isTotal) return { ...item, year1: tot1, year2: tot2, year3: tot3 };
      return item;
    });

    const nextOther = data.otherItems.map((item) => {
      if (item.isGrandTotal) {
        return { ...item, year1: tot1 + oth1, year2: tot2 + oth2, year3: tot3 + oth3 };
      }
      return item;
    });

    setData({ ...data, coreItems: nextCore, otherItems: nextOther });
    showToast('Subtotals, totals, and grand totals recalculated.', 'success');
  };

  const handleScanUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const asset = await uploadAdminFile(file);
      setData({ ...data, scanImageUrl: asset.url, scanDownloadName: asset.fileName });
      showToast('Stamped fee structure document uploaded. Click Save Changes to publish.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/site-content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section: 'fee_structure', data }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to save fee structure.', 'error');
        return;
      }
      onSaved(json.data);
      showToast('Official fee structure updated live on /fees!', 'success');
    } catch {
      showToast('Network error while saving fee structure.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const renderGroupTable = (
    title: string,
    group: 'coreItems' | 'otherItems' | 'termlyBreakdown'
  ) => (
    <div style={{ marginTop: '24px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
          marginBottom: '10px',
        }}
      >
        <h3 style={{ fontSize: '16px', color: 'var(--primary-navy)', margin: 0 }}>{title}</h3>
        <button
          type="button"
          className="btn btn-secondary nav-compact-btn"
          onClick={() => addLine(group)}
        >
          <Plus size={14} />
          <span>Add Row</span>
        </button>
      </div>
      <div className="responsive-table-wrapper" style={{ marginBottom: 0 }}>
        <table className="responsive-table" style={{ fontSize: '13px', minWidth: '640px' }}>
          <thead>
            <tr style={{ background: 'var(--bg-main)', textAlign: 'left' }}>
              <th style={{ padding: '8px', width: '70px' }}>S/No</th>
              <th style={{ padding: '8px' }}>Votehead / Label</th>
              <th style={{ padding: '8px', width: '120px' }}>Year 1</th>
              <th style={{ padding: '8px', width: '120px' }}>Year 2</th>
              <th style={{ padding: '8px', width: '120px' }}>Year 3</th>
              <th style={{ padding: '8px', width: '56px' }}></th>
            </tr>
          </thead>
          <tbody>
            {data[group].map((line, idx) => {
              const lockedRow = line.isSubtotal || line.isTotal || line.isGrandTotal;
              return (
                <tr
                  key={`${group}-${idx}`}
                  style={{
                    borderBottom: '1px solid var(--border-light)',
                    background: lockedRow ? 'rgba(205, 163, 79, 0.08)' : undefined,
                  }}
                >
                  <td style={{ padding: '6px 8px' }}>
                    <input
                      type="number"
                      className="form-input"
                      style={{ padding: '6px 8px', fontSize: '12.5px' }}
                      value={line.sno}
                      onChange={(e) => updateLine(group, idx, { sno: Number(e.target.value) || 0 })}
                    />
                  </td>
                  <td style={{ padding: '6px 8px' }}>
                    <input
                      className="form-input"
                      style={{
                        padding: '6px 8px',
                        fontSize: '12.5px',
                        fontWeight: lockedRow ? 700 : 400,
                      }}
                      value={line.votehead}
                      onChange={(e) => updateLine(group, idx, { votehead: e.target.value })}
                    />
                  </td>
                  <td style={{ padding: '6px 8px' }}>
                    <input
                      type="number"
                      step="0.01"
                      className="form-input"
                      placeholder="-"
                      style={{ padding: '6px 8px', fontSize: '12.5px' }}
                      value={line.year1 ?? ''}
                      onChange={(e) => updateLine(group, idx, { year1: parseNum(e.target.value) })}
                    />
                  </td>
                  <td style={{ padding: '6px 8px' }}>
                    <input
                      type="number"
                      step="0.01"
                      className="form-input"
                      placeholder="-"
                      style={{ padding: '6px 8px', fontSize: '12.5px' }}
                      value={line.year2 ?? ''}
                      onChange={(e) => updateLine(group, idx, { year2: parseNum(e.target.value) })}
                    />
                  </td>
                  <td style={{ padding: '6px 8px' }}>
                    <input
                      type="number"
                      step="0.01"
                      className="form-input"
                      placeholder="-"
                      style={{ padding: '6px 8px', fontSize: '12.5px' }}
                      value={line.year3 ?? ''}
                      onChange={(e) => updateLine(group, idx, { year3: parseNum(e.target.value) })}
                    />
                  </td>
                  <td style={{ padding: '6px 8px', textAlign: 'center' }}>
                    {!lockedRow && (
                      <button
                        type="button"
                        className="btn btn-danger nav-compact-btn"
                        aria-label="Remove row"
                        onClick={() => removeLine(group, idx)}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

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
            Official Fees Structure Editor
          </h2>
          <p style={{ fontSize: '13.5px', color: 'var(--text-light)', margin: 0 }}>
            Edit every votehead, termly breakdown, academic year label, and scanned fee sheet.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Link href="/fees" target="_blank" className="btn btn-secondary nav-compact-btn">
            <span>Preview /fees</span>
            <ExternalLink size={13} />
          </Link>
          <button
            type="button"
            className="btn btn-secondary nav-compact-btn"
            onClick={recalculateTotals}
          >
            <Calculator size={14} />
            <span>Recalculate Totals</span>
          </button>
          <button
            type="button"
            className="btn btn-primary nav-compact-btn"
            disabled={saving}
            onClick={handleSave}
          >
            <Save size={14} />
            <span>{saving ? 'Saving...' : 'Save Fee Structure'}</span>
          </button>
        </div>
      </div>

      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Page Badge / Academic Year</label>
          <input
            className="form-input"
            value={data.badgeLabel}
            onChange={(e) => setData({ ...data, badgeLabel: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Sheet Header Title</label>
          <input
            className="form-input"
            value={data.sheetTitle}
            onChange={(e) => setData({ ...data, sheetTitle: e.target.value })}
          />
        </div>
      </div>

      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Page Title</label>
          <input
            className="form-input"
            value={data.pageTitle}
            onChange={(e) => setData({ ...data, pageTitle: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Sheet Subtitle</label>
          <input
            className="form-input"
            value={data.sheetSubtitle}
            onChange={(e) => setData({ ...data, sheetSubtitle: e.target.value })}
          />
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Stamped Scan Image / PDF URL</label>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <input
            className="form-input"
            style={{ flex: 1, minWidth: '220px' }}
            value={data.scanImageUrl}
            onChange={(e) => setData({ ...data, scanImageUrl: e.target.value })}
          />
          <label className="btn btn-secondary nav-compact-btn" style={{ cursor: 'pointer' }}>
            <Upload size={14} />
            <span>{uploading ? 'Uploading...' : 'Upload New Scan'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={handleScanUpload}
              style={{ display: 'none' }}
            />
          </label>
        </div>
      </div>

      {renderGroupTable('1. Core Tuition, Assessment & Boarding Voteheads', 'coreItems')}
      {renderGroupTable('2. Other Levies & One-Off Items', 'otherItems')}
      {renderGroupTable('3. Termly Breakdown (First, Second, Third Term)', 'termlyBreakdown')}

      <div className="form-group" style={{ marginTop: '24px' }}>
        <label className="form-label">Footnote</label>
        <textarea
          rows={2}
          className="form-input"
          value={data.footnote}
          onChange={(e) => setData({ ...data, footnote: e.target.value })}
        />
      </div>

      <div className="form-group">
        <label className="form-label">&ldquo;Other Programmes&rdquo; Tab Notice</label>
        <textarea
          rows={3}
          className="form-input"
          value={data.otherProgrammesNote}
          onChange={(e) => setData({ ...data, otherProgrammesNote: e.target.value })}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
        <button type="button" className="btn btn-secondary" onClick={recalculateTotals}>
          <Calculator size={15} />
          <span>Recalculate Totals</span>
        </button>
        <button type="button" className="btn btn-primary" disabled={saving} onClick={handleSave}>
          <Save size={15} />
          <span>{saving ? 'Saving...' : 'Save Fee Structure'}</span>
        </button>
      </div>
    </div>
  );
}
