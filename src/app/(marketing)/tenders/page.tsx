'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import {
  FileText,
  Calendar,
  MapPin,
  Search,
  Printer,
  Download,
  Building2,
  Phone,
  Mail,
  ShieldCheck,
  ExternalLink,
  X,
} from 'lucide-react';
import { COLLEGE_INFO } from '@/lib/collegeInfo';
import type { TenderRecord } from '@/lib/tenderTypes';

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  open: { label: 'Open for Bids', cls: 'tender-status-open' },
  closed: { label: 'Closed', cls: 'tender-status-closed' },
  awarded: { label: 'Awarded', cls: 'tender-status-awarded' },
  cancelled: { label: 'Cancelled', cls: 'tender-status-cancelled' },
};

function formatDateDisplay(value: string): string {
  if (!value) return 'To be announced';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString('en-KE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: value.includes('T') ? '2-digit' : undefined,
    minute: value.includes('T') ? '2-digit' : undefined,
  });
}

function daysRemaining(closingDate: string): string | null {
  const parsed = new Date(closingDate);
  if (Number.isNaN(parsed.getTime())) return null;
  const diffMs = parsed.getTime() - Date.now();
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (days < 0) return 'Deadline passed';
  if (days === 0) return 'Closes today';
  if (days === 1) return '1 day left';
  return `${days} days left`;
}

export default function TendersPage() {
  const [tenders, setTenders] = useState<TenderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTender, setSelectedTender] = useState<TenderRecord | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch('/api/tenders', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (active) setTenders(data.tenders || []);
        }
      } catch (err) {
        console.error('Failed to load tenders:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    tenders.forEach((t) => set.add(t.category));
    return Array.from(set).sort();
  }, [tenders]);

  const filtered = useMemo(() => {
    return tenders.filter((t) => {
      const matchStatus = statusFilter === 'all' || t.status === statusFilter;
      const matchCategory = categoryFilter === 'all' || t.category === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.referenceNo.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);
      return matchStatus && matchCategory && matchSearch;
    });
  }, [tenders, statusFilter, categoryFilter, searchQuery]);

  const openCount = tenders.filter((t) => t.status === 'open').length;

  return (
    <div className="container page-shell">
      <header className="section-header" style={{ marginBottom: '36px' }}>
        <span className="section-tag">Procurement &amp; Supply Chain Office</span>
        <h1 className="section-title">Tender Advertisements &amp; Notices</h1>
        <p className="section-desc">
          Official invitations to tender, pre-qualification notices, and procurement announcements
          from Borabu Teachers Training College in compliance with Kenya&apos;s Public Procurement
          and Asset Disposal Act (PPADA).
        </p>
      </header>

      {/* Procurement Summary Strip */}
      <div className="tender-summary-bar">
        <div className="tender-summary-item">
          <span className="tender-summary-label">Active Open Tenders</span>
          <strong className="tender-summary-value">{loading ? '—' : openCount}</strong>
        </div>
        <div className="tender-summary-item">
          <span className="tender-summary-label">Tender Box &amp; Postal Address</span>
          <strong className="tender-summary-value-sm">{COLLEGE_INFO.postalAddress}</strong>
        </div>
        <div className="tender-summary-item">
          <span className="tender-summary-label">Official Tender Fee Account</span>
          <strong className="tender-summary-value-sm">
            {COLLEGE_INFO.bank.bankName}, {COLLEGE_INFO.bank.branch} &middot;{' '}
            {COLLEGE_INFO.bank.accountNumber}
          </strong>
        </div>
        <div className="tender-summary-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => window.print()}
          >
            <Printer size={15} />
            <span>Print Notice Board</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="filter-bar-card">
        <div className="filter-search-wrap">
          <Search size={17} className="filter-search-icon" />
          <input
            type="text"
            className="form-input filter-search-input"
            placeholder="Search by tender number, title, or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search tenders"
          />
        </div>

        <div className="filter-controls-row">
          <select
            className="form-input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open for Bids</option>
            <option value="closed">Closed</option>
            <option value="awarded">Awarded</option>
            <option value="cancelled">Cancelled</option>
          </select>

          {categories.length > 0 && (
            <select
              className="form-input"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Tenders Listing */}
      {loading ? (
        <div className="empty-state-panel">Loading official tender notices...</div>
      ) : filtered.length === 0 ? (
        <div className="empty-state-panel">
          <FileText size={32} style={{ color: 'var(--primary-blue)', marginBottom: '12px' }} />
          <h2 style={{ fontSize: '21px', color: 'var(--primary-navy)', marginBottom: '8px' }}>
            {tenders.length === 0
              ? 'No Tender Notices Published Yet'
              : 'No Tenders Match Your Filters'}
          </h2>
          <p style={{ maxWidth: '58ch', margin: '0 auto 20px', color: 'var(--text-light)', fontSize: '14.5px' }}>
            {tenders.length === 0
              ? 'The Borabu Teachers Training College tender notice board is live and ready for publication. Authorized procurement officers and administrators can post official tender advertisements directly from the Admin Control Panel.'
              : 'Try clearing your search keyword or switching the status filter to view all tender notices.'}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
            {tenders.length === 0 ? (
              <>
                <Link href="/admin/tenders" className="btn btn-primary">
                  Publish Tender (Admin Portal)
                </Link>
                <Link href="/contact" className="btn btn-secondary">
                  Contact Procurement Desk
                </Link>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setCategoryFilter('all');
                }}
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="tender-list">
          {filtered.map((tender) => {
            const statusMeta = STATUS_LABELS[tender.status] || STATUS_LABELS.open;
            const remaining = tender.status === 'open' ? daysRemaining(tender.closingDate) : null;
            return (
              <article key={tender.id} className="tender-card">
                <div className="tender-card-header">
                  <div>
                    <div className="tender-meta-line">
                      <span className="tender-ref">{tender.referenceNo}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span>{tender.category}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span>{tender.eligibility}</span>
                    </div>
                    <h2 className="tender-title">{tender.title}</h2>
                  </div>
                  <span className={`tender-status-label ${statusMeta.cls}`}>
                    {statusMeta.label}
                  </span>
                </div>

                <p className="tender-summary">{tender.summary}</p>

                <div className="tender-details-grid">
                  <div>
                    <span className="tender-detail-key">
                      <Calendar size={14} /> Closing Date
                    </span>
                    <strong className="tender-detail-val">
                      {formatDateDisplay(tender.closingDate)}
                      {remaining ? ` (${remaining})` : ''}
                    </strong>
                  </div>
                  <div>
                    <span className="tender-detail-key">
                      <Building2 size={14} /> Document / Bid Fee
                    </span>
                    <strong className="tender-detail-val">{tender.tenderFee}</strong>
                  </div>
                  <div>
                    <span className="tender-detail-key">
                      <MapPin size={14} /> Opening Venue
                    </span>
                    <strong className="tender-detail-val">{tender.openingVenue}</strong>
                  </div>
                </div>

                <div className="tender-card-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setSelectedTender(tender)}
                  >
                    View Full Tender Notice
                  </button>
                  {tender.documentUrl && (
                    <a
                      href={tender.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary"
                    >
                      <Download size={15} />
                      <span>Download Tender Document</span>
                      <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* General Bid Submission & PPADA Compliance Guide */}
      <section className="tender-guidelines-grid">
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <ShieldCheck size={20} style={{ color: 'var(--primary-blue)' }} />
            <h2 style={{ fontSize: '20px', color: 'var(--primary-navy)' }}>
              General Tender Submission Guidelines
            </h2>
          </div>
          <ul className="clean-bullet-list">
            <li>
              Completed tender documents must be enclosed in plain sealed envelopes clearly marked
              with the respective <strong>Tender Number</strong> and <strong>Title</strong>, without
              identifying the bidder on the outside.
            </li>
            <li>
              All bids should be deposited in the Tender Box at the Administration Block, Borabu
              Teachers Training College, or mailed to{' '}
              <strong>The Principal, {COLLEGE_INFO.postalAddress}</strong> so as to be received on
              or before the stated closing date and time.
            </li>
            <li>
              Late bids will not be accepted and will be returned unopened in line with the Public
              Procurement and Asset Disposal Act (PPADA, 2015).
            </li>
            <li>
              Youth, Women, and Persons Living with Disabilities (AGPO) are encouraged to apply for
              reserved categories where applicable.
            </li>
          </ul>
        </div>

        <div className="card">
          <h2 style={{ fontSize: '20px', color: 'var(--primary-navy)', marginBottom: '12px' }}>
            Procurement Desk &amp; Payment Details
          </h2>
          <div className="procurement-info-rows">
            <div>
              <strong>Official Bank Account (Non-refundable tender fees where applicable):</strong>
              <p>
                {COLLEGE_INFO.bank.bankName}, {COLLEGE_INFO.bank.branch}
                <br />
                Account Name: {COLLEGE_INFO.bank.accountName}
                <br />
                Account No: <strong>{COLLEGE_INFO.bank.accountNumber}</strong>
              </p>
            </div>
            <div>
              <strong>M-Pesa Paybill:</strong>
              <p>
                Business No: <strong>{COLLEGE_INFO.mpesa.paybill}</strong> &middot; Account:{' '}
                <strong>{COLLEGE_INFO.mpesa.accountFormat}</strong>
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
                <Phone size={15} style={{ color: 'var(--primary-blue)' }} />
                {COLLEGE_INFO.phones.join(' / ')}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
                <Mail size={15} style={{ color: 'var(--primary-blue)' }} />
                {COLLEGE_INFO.email}
              </span>
            </div>
          </div>
          <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid var(--border-light)' }}>
            <Link href="/admin/tenders" className="card-link">
              Authorized Staff: Manage &amp; Publish Tenders &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* Printable Tender Detail Modal */}
      {selectedTender && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tender-modal-title"
          onClick={() => setSelectedTender(null)}
        >
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header no-print">
              <span className="tender-ref">{selectedTender.referenceNo}</span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-secondary nav-compact-btn"
                  onClick={() => window.print()}
                >
                  <Printer size={14} />
                  <span>Print Advert</span>
                </button>
                <button
                  type="button"
                  className="modal-close-btn"
                  aria-label="Close tender notice"
                  onClick={() => setSelectedTender(null)}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="tender-print-sheet">
              <div className="tender-letterhead">
                <p className="tender-letterhead-org">BORABU TEACHERS TRAINING COLLEGE</p>
                <p className="tender-letterhead-sub">
                  {COLLEGE_INFO.postalAddress} &middot; {COLLEGE_INFO.county} &middot; Tel:{' '}
                  {COLLEGE_INFO.phones.slice(0, 2).join(' / ')} &middot; {COLLEGE_INFO.email}
                </p>
                <h2 id="tender-modal-title" className="tender-modal-title">
                  TENDER NOTICE: {selectedTender.title}
                </h2>
                <p className="tender-meta-line" style={{ justifyContent: 'center' }}>
                  <strong>Ref: {selectedTender.referenceNo}</strong>
                  <span aria-hidden="true">&middot;</span>
                  <span>{selectedTender.category}</span>
                  <span aria-hidden="true">&middot;</span>
                  <span>{STATUS_LABELS[selectedTender.status]?.label || selectedTender.status}</span>
                </p>
              </div>

              <div className="tender-modal-body">
                <h3>Scope &amp; Description</h3>
                <p style={{ whiteSpace: 'pre-line' }}>{selectedTender.summary}</p>

                {selectedTender.requirements && (
                  <>
                    <h3>Mandatory Evaluation &amp; Eligibility Requirements</h3>
                    <p style={{ whiteSpace: 'pre-line' }}>{selectedTender.requirements}</p>
                  </>
                )}

                <div className="tender-modal-grid">
                  <div>
                    <strong>Eligibility Category</strong>
                    <p>{selectedTender.eligibility}</p>
                  </div>
                  <div>
                    <strong>Tender Document Fee</strong>
                    <p>{selectedTender.tenderFee}</p>
                  </div>
                  <div>
                    <strong>Submission Deadline</strong>
                    <p>{formatDateDisplay(selectedTender.closingDate)}</p>
                  </div>
                  <div>
                    <strong>Opening Venue</strong>
                    <p>{selectedTender.openingVenue}</p>
                  </div>
                </div>

                <h3>Submission Instructions</h3>
                <p style={{ whiteSpace: 'pre-line' }}>{selectedTender.submissionInstructions}</p>

                <h3>Procurement Contact</h3>
                <p>
                  {selectedTender.contactPerson} &middot; {selectedTender.contactPhone} &middot;{' '}
                  {selectedTender.contactEmail}
                </p>

                {selectedTender.documentUrl && (
                  <div className="no-print" style={{ marginTop: '20px' }}>
                    <a
                      href={selectedTender.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary"
                    >
                      <Download size={15} />
                      <span>Download Complete Tender Dossier</span>
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
