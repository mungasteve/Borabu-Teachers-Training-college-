'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Printer, Download, Eye, X, Building2, Smartphone, FileCheck2 } from 'lucide-react';
import {
  ANNEX_5_CORE_ITEMS,
  ANNEX_5_OTHER_ITEMS,
  ANNEX_5_TERMLY_BREAKDOWN,
  ANNEX_5_TITLE,
  COLLEGE_INFO,
} from '@/lib/collegeInfo';

function fmt(val: number | null): string {
  if (val === null) return '-';
  return val.toLocaleString('en-KE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function FeesPage() {
  const [activeTab, setActiveTab] = useState<'annex5' | 'other'>('annex5');
  const [showScanModal, setShowScanModal] = useState(false);

  return (
    <div className="container page-shell">
      <header className="section-header" style={{ marginBottom: '36px' }}>
        <span className="section-tag">Official Financial Information &middot; 2025/2026</span>
        <h1 className="section-title">College Fees Structure</h1>
        <p className="section-desc">
          Approved official DPTE and DTE fees structure (Annex 5) for Borabu Teachers Training
          College, including termly breakdown and verified Equity Bank and M-Pesa payment details.
        </p>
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
            href={COLLEGE_INFO.officialPhotos.feeStructureScan}
            download="Borabu-TTC-Annex-5-Fees-Structure-2025-2026.jpeg"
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
              <p className="fees-sheet-college">BORABU TEACHERS TRAINING COLLEGE</p>
              <h2 className="fees-sheet-title">{ANNEX_5_TITLE}</h2>
              <p className="fees-sheet-sub">
                All amounts in Kenya Shillings (KES) &middot; Official stamped schedule
              </p>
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
                  {ANNEX_5_CORE_ITEMS.map((item) => (
                    <tr
                      key={item.sno}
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

                  {ANNEX_5_OTHER_ITEMS.map((item) => (
                    <tr
                      key={item.sno}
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

                  {ANNEX_5_TERMLY_BREAKDOWN.map((item) => (
                    <tr key={item.sno} className="row-termly">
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
              <p>
                * KNEC assessment fees, practicum items, KUCCPS fee, track-suit, hockey stick,
                games kit, student ID, and admission fee are billed in Year 1 as indicated above.
              </p>
              <p>
                Postal Address: <strong>{COLLEGE_INFO.postalAddress}</strong>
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
                  <dd>{COLLEGE_INFO.bank.bankName}</dd>
                </div>
                <div>
                  <dt>Branch</dt>
                  <dd>{COLLEGE_INFO.bank.branch}</dd>
                </div>
                <div>
                  <dt>Account Name</dt>
                  <dd>{COLLEGE_INFO.bank.accountName}</dd>
                </div>
                <div>
                  <dt>Account Number</dt>
                  <dd className="mono-highlight">{COLLEGE_INFO.bank.accountNumber}</dd>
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
                  <dd className="mono-highlight">{COLLEGE_INFO.mpesa.paybill}</dd>
                </div>
                <div>
                  <dt>Account Number Format</dt>
                  <dd className="mono-highlight">{COLLEGE_INFO.mpesa.accountFormat}</dd>
                </div>
              </dl>
              <p style={{ fontSize: '13px', color: 'var(--text-light)', lineHeight: 1.55, marginTop: '12px' }}>
                Replace <strong>ADM.NO</strong> with your official student admission number (e.g.{' '}
                <code>816552#BTTC001</code>) and retain the M-Pesa confirmation message for
                receipting at the Accounts Office.
              </p>
            </div>

            <div className="card fees-summary-card">
              <h3 style={{ fontSize: '17px', marginBottom: '12px', color: 'var(--primary-navy)' }}>
                Quick Grand Total Summary
              </h3>
              <div className="summary-year-row">
                <span>1st Year (Incl. Boarding &amp; Others)</span>
                <strong>KES 97,476</strong>
              </div>
              <div className="summary-year-row">
                <span>2nd Year (Incl. Boarding &amp; SBA)</span>
                <strong>KES 68,076</strong>
              </div>
              <div className="summary-year-row">
                <span>3rd Year (Incl. Boarding &amp; SBA)</span>
                <strong>KES 48,076</strong>
              </div>
              <div className="summary-year-row summary-divider">
                <span>Non-Boarding Deductions (Optional)</span>
                <strong>See Accounts Office</strong>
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
            Official stamped fee schedules for <strong>Upgrade Diplomas (UDPTE &amp; UDECTE)</strong>,{' '}
            <strong>Certificate in ECDE</strong>, and <strong>Special Needs / Short Courses</strong>{' '}
            will be published here once confirmed by the Finance Office upon resumption of term.
          </p>
          <p style={{ color: 'var(--text-light)', fontSize: '14.5px', lineHeight: 1.65, marginBottom: '22px' }}>
            In the meantime, please contact the Accounts &amp; Admissions Registry directly for
            verified term invoices or use the official Equity Bank / Paybill details above.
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
                Original Stamped Fee Structure (2025/2026)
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
              <Image
                src={COLLEGE_INFO.officialPhotos.feeStructureScan}
                alt="Stamped original Annex 5 Fees Structure for DPTE and DTE 2025/2026"
                width={900}
                height={1200}
                style={{ width: '100%', height: 'auto', maxWidth: '680px', borderRadius: '6px' }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
