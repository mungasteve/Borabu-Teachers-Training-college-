'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Printer, Download, Eye, X, Building2, Smartphone, FileCheck2 } from 'lucide-react';
import {
  DEFAULT_COLLEGE_PROFILE,
  DEFAULT_FEE_STRUCTURE,
  getSafeHref,
  type CollegeProfileContent,
  type FeeScheduleContent,
} from '@/lib/siteContentTypes';

function fmt(val: number | null): string {
  if (val === null || val === undefined) return '-';
  return val.toLocaleString('en-KE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function FeesPage() {
  const [activeTab, setActiveTab] = useState<'annex5' | 'other'>('annex5');
  const [showScanModal, setShowScanModal] = useState(false);
  const [fees, setFees] = useState<FeeScheduleContent>(DEFAULT_FEE_STRUCTURE);
  const [profile, setProfile] = useState<CollegeProfileContent>(DEFAULT_COLLEGE_PROFILE);

  useEffect(() => {
    fetch('/api/site-content', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.feeStructure) setFees(data.feeStructure);
        if (data?.collegeProfile) setProfile(data.collegeProfile);
      })
      .catch(() => {
        // Keep default verified Annex 5 schedule if offline
      });
  }, []);

  const grandTotalRow =
    fees.otherItems.find((i) => i.isGrandTotal) ||
    fees.coreItems.find((i) => i.isTotal) ||
    null;

  const safeScanUrl = getSafeHref(
    fees.scanImageUrl,
    DEFAULT_FEE_STRUCTURE.scanImageUrl
  );

  return (
    <div className="container page-shell">
      <header className="section-header" style={{ marginBottom: '36px' }}>
        <span className="section-tag">{fees.badgeLabel}</span>
        <h1 className="section-title">{fees.pageTitle}</h1>
        <p className="section-desc">{fees.pageDescription}</p>
      </header>

      {/* Action Tabs & Controls */}
      <div className="fees-toolbar no-print">
        <div className="segmented-tabs" role="tablist" aria-label="Fee schedule views">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'annex5'}
            className={`segmented-tab ${activeTab === 'annex5' ? 'active' : ''}`}
            onClick={() => setActiveTab('annex5')}
          >
            Official Annex 5 (DPTE &amp; DTE)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'other'}
            className={`segmented-tab ${activeTab === 'other' ? 'active' : ''}`}
            onClick={() => setActiveTab('other')}
          >
            Other Programmes
          </button>
        </div>

        <div className="fees-actions-row">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowScanModal(true)}
          >
            <Eye size={15} />
            <span>View Stamped Original</span>
          </button>
          <a
            href={safeScanUrl}
            download={fees.scanDownloadName || 'Borabu-TTC-Fees-Structure.jpeg'}
            className="btn btn-secondary"
          >
            <Download size={15} />
            <span>Download Scan</span>
          </a>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={15} />
            <span>Print Schedule</span>
          </button>
        </div>
      </div>

      {activeTab === 'annex5' ? (
        <div className="fees-grid-layout">
          {/* Main Official Annex 5 Table */}
          <section className="card fees-sheet-card">
            <div className="fees-sheet-header">
              <p className="fees-sheet-college">{fees.sheetCollegeName}</p>
              <h2 className="fees-sheet-title">{fees.sheetTitle}</h2>
              <p className="fees-sheet-sub">{fees.sheetSubtitle}</p>
            </div>

            <div className="responsive-table-wrapper" style={{ marginBottom: 0 }}>
              <table className="official-fee-table">
                <thead>
                  <tr>
                    <th className="col-sno">S/No</th>
                    <th>Votehead</th>
                    <th className="col-num">1st Year (KES)</th>
                    <th className="col-num">2nd Year (KES)</th>
                    <th className="col-num">3rd Year (KES)</th>
                  </tr>
                </thead>
                <tbody>
                  {fees.coreItems.map((item, idx) => (
                    <tr
                      key={`core-${item.sno}-${idx}`}
                      className={
                        item.isSubtotal
                          ? 'row-subtotal'
                          : item.isTotal
                          ? 'row-total'
                          : undefined
                      }
                    >
                      <td className="col-sno">{item.sno}.</td>
                      <td>{item.votehead}</td>
                      <td className="col-num">{fmt(item.year1)}</td>
                      <td className="col-num">{fmt(item.year2)}</td>
                      <td className="col-num">{fmt(item.year3)}</td>
                    </tr>
                  ))}

                  <tr className="row-section-divider">
                    <td className="col-sno">19.</td>
                    <td colSpan={4}>OTHERS</td>
                  </tr>

                  {fees.otherItems.map((item, idx) => (
                    <tr
                      key={`other-${item.sno}-${idx}`}
                      className={item.isGrandTotal ? 'row-grand-total' : undefined}
                    >
                      <td className="col-sno">{item.sno}.</td>
                      <td>{item.votehead}</td>
                      <td className="col-num">{fmt(item.year1)}</td>
                      <td className="col-num">{fmt(item.year2)}</td>
                      <td className="col-num">{fmt(item.year3)}</td>
                    </tr>
                  ))}

                  <tr className="row-section-divider">
                    <td className="col-sno">28.</td>
                    <td colSpan={4}>FEE TERMLY BREAK DOWN</td>
                  </tr>

                  {fees.termlyBreakdown.map((item, idx) => (
                    <tr key={`term-${item.sno}-${idx}`} className="row-termly">
                      <td className="col-sno">{item.sno}.</td>
                      <td>{item.votehead}</td>
                      <td className="col-num">{fmt(item.year1)}</td>
                      <td className="col-num">{fmt(item.year2)}</td>
                      <td className="col-num">{fmt(item.year3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="fees-footnote">
              <p>{fees.footnote}</p>
              <p>
                Postal Address: <strong>{profile.postalAddress}</strong>
              </p>
            </div>
          </section>

          {/* Verified Bank & Paybill Column */}
          <aside className="fees-sidebar">
            <div className="card">
              <div className="fees-card-heading">
                <Building2 size={20} style={{ color: 'var(--primary-blue)' }} />
                <h3>Official Bank Account Details</h3>
              </div>
              <dl className="payment-detail-list">
                <div>
                  <dt>Bank Name</dt>
                  <dd>{profile.bankName}</dd>
                </div>
                <div>
                  <dt>Branch</dt>
                  <dd>{profile.bankBranch}</dd>
                </div>
                <div>
                  <dt>Account Name</dt>
                  <dd>{profile.accountName}</dd>
                </div>
                <div>
                  <dt>Account Number</dt>
                  <dd className="mono-highlight">{profile.accountNumber}</dd>
                </div>
              </dl>
            </div>

            <div className="card">
              <div className="fees-card-heading">
                <Smartphone size={20} style={{ color: 'var(--accent-teal)' }} />
                <h3>M-Pesa Paybill Instructions</h3>
              </div>
              <dl className="payment-detail-list">
                <div>
                  <dt>Paybill Business No.</dt>
                  <dd className="mono-highlight">{profile.mpesaPaybill}</dd>
                </div>
                <div>
                  <dt>Account Number Format</dt>
                  <dd className="mono-highlight">{profile.mpesaAccountFormat}</dd>
                </div>
              </dl>
              <p style={{ fontSize: '13px', color: 'var(--text-light)', lineHeight: 1.55, marginTop: '12px' }}>
                Replace <strong>ADM.NO</strong> with your official student admission number (e.g.{' '}
                <code>{profile.mpesaAccountFormat.replace('ADM.NO', 'BTTC001')}</code>) and retain
                the M-Pesa confirmation message for receipting at the Accounts Office.
              </p>
            </div>

            <div className="card fees-summary-card">
              <h3 style={{ fontSize: '17px', marginBottom: '12px', color: 'var(--primary-navy)' }}>
                Quick Grand Total Summary
              </h3>
              <div className="summary-year-row">
                <span>1st Year (Incl. Boarding &amp; Others)</span>
                <strong>
                  {grandTotalRow?.year1 !== null && grandTotalRow?.year1 !== undefined
                    ? `KES ${grandTotalRow.year1.toLocaleString('en-KE')}`
                    : '—'}
                </strong>
              </div>
              <div className="summary-year-row">
                <span>2nd Year (Incl. Boarding &amp; SBA)</span>
                <strong>
                  {grandTotalRow?.year2 !== null && grandTotalRow?.year2 !== undefined
                    ? `KES ${grandTotalRow.year2.toLocaleString('en-KE')}`
                    : '—'}
                </strong>
              </div>
              <div className="summary-year-row">
                <span>3rd Year (Incl. Boarding &amp; SBA)</span>
                <strong>
                  {grandTotalRow?.year3 !== null && grandTotalRow?.year3 !== undefined
                    ? `KES ${grandTotalRow.year3.toLocaleString('en-KE')}`
                    : '—'}
                </strong>
              </div>
              <div className="summary-year-row summary-divider">
                <span>Non-Boarding Deductions (Optional)</span>
                <strong>{fees.nonBoardingNote}</strong>
              </div>
            </div>

            <div className="card no-print">
              <div className="fees-card-heading">
                <FileCheck2 size={18} style={{ color: 'var(--accent-gold-text)' }} />
                <h3>Related Student Forms</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <Link href="/clearance" className="btn btn-secondary" style={{ width: '100%' }}>
                  Student Clearance Form
                </Link>
                <Link href="/register" className="btn btn-primary" style={{ width: '100%' }}>
                  Start Online Application
                </Link>
              </div>
            </div>
          </aside>
        </div>
      ) : (
        <div className="card" style={{ maxWidth: '820px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '22px', color: 'var(--primary-navy)', marginBottom: '10px' }}>
            Other Programme Fee Schedules
          </h2>
          <p style={{ color: 'var(--text-main)', fontSize: '15px', lineHeight: 1.65, marginBottom: '18px' }}>
            {fees.otherProgrammesNote}
          </p>
          <p style={{ color: 'var(--text-light)', fontSize: '14.5px', lineHeight: 1.65, marginBottom: '22px' }}>
            {fees.otherProgrammesSubnote}
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setActiveTab('annex5')}
            >
              View Official DPTE &amp; DTE Annex 5
            </button>
            <Link href="/contact" className="btn btn-secondary">
              Contact Finance &amp; Registry
            </Link>
          </div>
        </div>
      )}

      {/* Modal Preview of Original Stamped Document */}
      {showScanModal && (
        <div
          className="modal-backdrop no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Official stamped fee structure document"
          onClick={() => setShowScanModal(false)}
        >
          <div className="modal-panel" style={{ maxWidth: '820px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: '18px', color: 'var(--primary-navy)' }}>
                Original Stamped Fee Structure
              </h2>
              <button
                type="button"
                className="modal-close-btn"
                aria-label="Close document preview"
                onClick={() => setShowScanModal(false)}
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: '16px', textAlign: 'center', background: 'var(--bg-main)' }}>
              {safeScanUrl.toLowerCase().endsWith('.pdf') ? (
                <a href={safeScanUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                  Open Fee Structure PDF
                </a>
              ) : (
                <img
                  src={safeScanUrl}
                  alt="Official stamped fee structure document"
                  style={{ width: '100%', height: 'auto', maxWidth: '680px', borderRadius: '6px' }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
