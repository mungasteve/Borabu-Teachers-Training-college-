'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useToast } from '@/components/Toast';
import { COLLEGE_INFO } from '@/lib/collegeInfo';
import { getInitials } from '@/lib/studentProfileTypes';

interface DocumentItem {
  id: string;
  type: string;
  fileName: string;
  fileUrl: string;
  verified?: boolean;
}

interface AdmissionLetter {
  id: string;
  serialNumber: string;
  pdfUrl: string;
  reportingDate: string;
}

interface Application {
  id: string;
  status: string;
  kcseIndexNo: string;
  kcseYear: number;
  kcseMeanGrade: string;
  personalDetails: {
    dob?: string;
    gender?: string;
    idNumber?: string;
    county?: string;
    guardianContact?: string;
  };
  subjectGrades: Record<string, string>;
  eligibilityResult: { eligible?: boolean; message?: string } | null;
  submittedAt: string | null;
  updatedAt?: string;
  reviewNotes: string | null;
  paymentStatus: string;
  paymentMethod?: string | null;
  paymentReference?: string | null;
  paymentAmount?: number | null;
  paymentReceiptUrl: string | null;
  summaryReceiptUrl: string | null;
  programme: {
    id: string;
    name: string;
    code: string;
    level: string;
    duration?: string;
    intakePeriod?: string;
  };
  documents: DocumentItem[];
  admissionLetter: AdmissionLetter | null;
}

interface Notification {
  id: string;
  subject: string;
  message: string;
  sentAt: string;
  channel: string;
  status: string;
}

interface StudentProfile {
  fullName: string;
  email: string;
  phone: string;
  mailingAddress?: string | null;
  kinName?: string | null;
  kinPhone?: string | null;
  kinRelation?: string | null;
  county?: string | null;
  highSchool?: string | null;
  avatarUrl?: string | null;
  profileCompletion?: number;
  createdAt?: string | null;
}

const DOC_LABELS: Record<string, string> = {
  id_copy: 'National ID / Waiting Card',
  kcse_cert: 'KCSE Certificate / Slip',
  photo: 'Passport Photograph',
  birth_cert: 'Birth Certificate',
};

export default function DashboardPage() {
  const { showToast } = useToast();
  const [applications, setApplications] = useState<Application[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [openTicketsCount, setOpenTicketsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [expandedAppId, setExpandedAppId] = useState<string | null>(null);
  const [confirmDiscardId, setConfirmDiscardId] = useState<string | null>(null);
  const [discardingId, setDiscardingId] = useState<string | null>(null);

  const [previewDoc, setPreviewDoc] = useState<{ url: string; name: string } | null>(null);
  const [avatarImgError, setAvatarImgError] = useState(false);

  // Log Search and Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterChannel, setFilterChannel] = useState<'all' | 'email' | 'sms'>('all');
  const [resendingId, setResendingId] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    try {
      const [appRes, notifRes, profileRes, ticketsRes] = await Promise.all([
        fetch('/api/applications', { cache: 'no-store' }),
        fetch('/api/notifications', { cache: 'no-store' }),
        fetch('/api/auth/profile', { cache: 'no-store' }),
        fetch('/api/tickets', { cache: 'no-store' }),
      ]);

      if (appRes.ok) {
        const appData = await appRes.json();
        setApplications(appData.applications || []);
      }
      if (notifRes.ok) {
        const notifData = await notifRes.json();
        setNotifications(notifData.notifications || []);
      }
      if (profileRes.ok) {
        const profileData = await profileRes.json();
        setProfile(profileData.user || null);
        setAvatarImgError(false);
      }
      if (ticketsRes.ok) {
        const ticketData = await ticketsRes.json();
        const open = (ticketData.tickets || []).filter((t: { status: string }) => t.status === 'open').length;
        setOpenTicketsCount(open);
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const onProfileUpdate = () => {
      void fetchDashboardData();
    };
    window.addEventListener('bttc-profile-updated', onProfileUpdate);
    return () => window.removeEventListener('bttc-profile-updated', onProfileUpdate);
  }, []);

  const handleResendNotification = async (notifId: string) => {
    setResendingId(notifId);
    try {
      const res = await fetch('/api/notifications/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId: notifId }),
      });
      if (res.ok) {
        showToast('Notification successfully resent.', 'success');
        fetchDashboardData();
      } else {
        const errData = await res.json();
        showToast(errData.error || 'Failed to resend notification.', 'error');
      }
    } catch {
      showToast('Error connecting to gateway service.', 'error');
    } finally {
      setResendingId(null);
    }
  };

  const handleDiscardDraft = async (appId: string) => {
    setDiscardingId(appId);
    try {
      const res = await fetch(`/api/applications/${appId}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast('Draft application discarded.', 'success');
        setConfirmDiscardId(null);
        await fetchDashboardData();
      } else {
        showToast(data.error || 'Could not discard draft.', 'error');
      }
    } catch {
      showToast('Network error while discarding draft.', 'error');
    } finally {
      setDiscardingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { bg: string; text: string; label: string }> = {
      draft: { bg: 'hsl(210, 16%, 93%)', text: 'var(--text-light)', label: 'Draft Mode' },
      submitted: { bg: 'hsl(38, 92%, 96%)', text: 'var(--accent-gold)', label: 'Under Review' },
      eligibility_passed: { bg: 'hsl(142, 70%, 97%)', text: 'hsl(142, 76%, 20%)', label: 'Eligible (Pre-Check)' },
      eligibility_failed: { bg: 'hsl(0, 72%, 97%)', text: 'hsl(0, 72%, 30%)', label: 'Ineligible' },
      under_review: { bg: 'var(--primary-light)', text: 'var(--primary-blue)', label: 'Officer Review' },
      admitted: { bg: 'hsl(142, 70%, 97%)', text: 'hsl(142, 76%, 20%)', label: 'Admitted' },
      rejected: { bg: 'hsl(0, 72%, 97%)', text: 'hsl(0, 72%, 30%)', label: 'Rejected' },
      letter_issued: { bg: 'hsl(142, 70%, 92%)', text: 'hsl(142, 76%, 15%)', label: 'Admitted — Letter Issued' },
    };

    const badge = badges[status] || { bg: 'var(--border-light)', text: 'var(--text-light)', label: status };
    return (
      <span style={{ fontSize: '12px', background: badge.bg, color: badge.text, padding: '4px 10px', borderRadius: '12px', fontWeight: '700', border: `1px solid ${badge.text}1a` }}>
        {badge.label}
      </span>
    );
  };

  const renderProgressTracker = (status: string) => {
    const steps = [
      { key: 'draft', label: 'Draft' },
      { key: 'submitted', label: 'Submitted' },
      { key: 'review', label: 'Registry Review' },
      { key: 'issued', label: 'Letter Issued' },
    ];

    let currentStepIdx = 0;
    if (status === 'draft') currentStepIdx = 0;
    else if (status === 'submitted' || status === 'eligibility_passed') currentStepIdx = 1;
    else if (status === 'under_review') currentStepIdx = 2;
    else if (status === 'letter_issued') currentStepIdx = 3;
    else if (status === 'rejected' || status === 'eligibility_failed') currentStepIdx = 2;

    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '18px 0', padding: '14px 16px', background: 'var(--bg-main)', borderRadius: 'var(--radius-md)', overflowX: 'auto' }}>
        {steps.map((step, idx) => {
          const isCompleted = idx < currentStepIdx || status === 'letter_issued';
          const isActive = idx === currentStepIdx;
          const isFailed = (status === 'rejected' || status === 'eligibility_failed') && idx === 2;

          return (
            <div key={step.key} style={{ display: 'flex', alignItems: 'center', flexGrow: idx < steps.length - 1 ? 1 : 0, minWidth: 'fit-content' }}>
              <div
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  background: isFailed ? 'hsl(0, 72%, 51%)' : isCompleted ? 'var(--accent-teal)' : isActive ? 'var(--primary-blue)' : 'var(--border-light)',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '11px',
                  fontWeight: '700',
                  flexShrink: 0,
                }}
              >
                {isFailed ? '!' : isCompleted ? '✓' : idx + 1}
              </div>
              <span style={{ fontSize: '12px', marginLeft: '8px', fontWeight: isActive || isCompleted ? '600' : '400', color: isFailed ? 'hsl(0, 72%, 51%)' : isActive ? 'var(--primary-blue)' : 'var(--text-light)', marginRight: '8px', whiteSpace: 'nowrap' }}>
                {step.label}
              </span>
              {idx < steps.length - 1 && (
                <div style={{ flexGrow: 1, minWidth: '18px', height: '2px', background: isCompleted ? 'var(--accent-teal)' : 'var(--border-light)', margin: '0 6px' }} />
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const draftsCount = applications.filter((a) => a.status === 'draft').length;
  const admittedCount = applications.filter((a) => a.status === 'letter_issued' || a.status === 'admitted').length;
  const totalPaid = applications
    .filter((a) => a.paymentStatus === 'paid')
    .reduce((sum, a) => sum + Number(a.paymentAmount || 1000), 0);
  const kinComplete = Boolean(profile?.kinName && profile?.kinPhone);

  const filteredNotifications = notifications.filter((notif) => {
    const matchesChannel = filterChannel === 'all' ? true : notif.channel === filterChannel;
    const matchesSearch =
      (notif.subject?.toLowerCase().includes(searchQuery.toLowerCase()) || false) ||
      notif.message.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesChannel && matchesSearch;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '28px' }}>Student Portal Dashboard</h1>
          <p style={{ color: 'var(--text-light)', fontSize: '14px' }}>
            Track your applications, review submitted credentials, download receipts &amp; admission letters.
          </p>
        </div>
        <Link href="/dashboard/apply" className="btn btn-primary" style={{ padding: '10px 18px', fontSize: '13px' }}>
          ➕ {applications.length > 0 ? 'Apply for Another Course' : 'Start Application'}
        </Link>
      </div>

      {/* Quick Stats Strip */}
      {!loading && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '14px' }}>
          {[
            { label: 'Applications', value: String(applications.length), accent: 'var(--primary-blue)' },
            { label: 'Drafts In Progress', value: String(draftsCount), accent: 'var(--accent-gold)' },
            { label: 'Letters Ready', value: String(admittedCount), accent: 'var(--accent-teal)' },
            { label: 'Open Tickets', value: String(openTicketsCount), accent: openTicketsCount > 0 ? 'hsl(28, 90%, 45%)' : 'var(--text-light)' },
            { label: 'Fees Paid', value: `KES ${totalPaid.toLocaleString()}`, accent: 'hsl(142, 72%, 30%)' },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-light)',
                borderTop: `3px solid ${stat.accent}`,
                borderRadius: 'var(--radius-md)',
                padding: '14px 16px',
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                {stat.label}
              </div>
              <div style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-dark)', marginTop: '4px' }}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Student Profile Summary Card */}
      {!loading && profile && (
        <div
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-light)',
            borderRadius: 'var(--radius-lg)',
            padding: '20px 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', flex: 1, minWidth: '240px' }}>
            <Link
              href="/dashboard/settings"
              title="Update profile photo"
              style={{
                width: '62px',
                height: '62px',
                borderRadius: '50%',
                overflow: 'hidden',
                background: 'var(--primary-navy, #0f294a)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px',
                fontWeight: '800',
                flexShrink: 0,
                textDecoration: 'none',
                border: '2px solid var(--border-light)',
              }}
            >
              {profile.avatarUrl && !avatarImgError ? (
                <img
                  src={profile.avatarUrl}
                  alt={`${profile.fullName} profile photo`}
                  onError={() => setAvatarImgError(true)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              ) : (
                <span>{getInitials(profile.fullName)}</span>
              )}
            </Link>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '16px', color: 'var(--text-dark)' }}>{profile.fullName}</strong>
                <span style={{ fontSize: '11px', background: 'var(--primary-light)', color: 'var(--primary-blue)', padding: '2px 8px', borderRadius: '4px', fontWeight: '700' }}>
                  Student Account
                </span>
                {typeof profile.profileCompletion === 'number' && (
                  <span
                    style={{
                      fontSize: '11px',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontWeight: '700',
                      background: profile.profileCompletion >= 100 ? 'hsl(142, 70%, 92%)' : 'hsl(38, 92%, 94%)',
                      color: profile.profileCompletion >= 100 ? 'hsl(142, 72%, 22%)' : 'hsl(28, 85%, 32%)',
                    }}
                  >
                    Profile {profile.profileCompletion}% Complete
                  </span>
                )}
                {profile.createdAt && (
                  <span style={{ fontSize: '11px', color: 'var(--text-light)' }}>
                    Member since {new Date(profile.createdAt).toLocaleDateString('en-KE', { month: 'short', year: 'numeric' })}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '12.5px', color: 'var(--text-main)' }}>
                <span>📧 {profile.email}</span>
                <span>📞 {profile.phone || 'No phone saved'}</span>
                {profile.county && <span>📍 {profile.county} County</span>}
                {profile.highSchool && <span>🏫 {profile.highSchool}</span>}
                {profile.mailingAddress && <span>📮 {profile.mailingAddress}</span>}
                <span style={{ color: kinComplete ? 'hsl(142, 72%, 28%)' : 'hsl(28, 85%, 36%)', fontWeight: '600' }}>
                  {kinComplete ? `✓ Next of Kin: ${profile.kinName}` : '⚠ Next of Kin details missing'}
                </span>
              </div>
            </div>
          </div>
          <Link href="/dashboard/settings" className="btn btn-secondary" style={{ fontSize: '12px', padding: '8px 14px', flexShrink: 0 }}>
            Edit Profile &amp; Photo
          </Link>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '50px', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)' }}>
          Loading your student account...
        </div>
      ) : applications.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '50px 30px',
            background: 'var(--bg-card)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-light)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div style={{ fontSize: '56px', marginBottom: '16px' }}>📁</div>
          <h2 style={{ fontSize: '21px', marginBottom: '10px', color: 'var(--text-dark)' }}>No Active Applications Yet</h2>
          <p style={{ color: 'var(--text-light)', fontSize: '14px', maxWidth: '460px', margin: '0 auto 22px', lineHeight: 1.5 }}>
            Choose a diploma or certificate programme to begin your online application. You&apos;ll need your National ID / Birth Certificate, KCSE Certificate or Result Slip, and a passport photo.
          </p>
          <Link href="/dashboard/apply" className="btn btn-primary" style={{ padding: '12px 24px' }}>
            Browse Courses &amp; Apply
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {applications.map((app) => {
            const isExpanded = expandedAppId === app.id;
            const isConfirmingDiscard = confirmDiscardId === app.id;
            const canDiscard = app.status === 'draft' && app.paymentStatus !== 'paid';

            return (
              <div
                key={app.id}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-light)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '26px',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                {/* App Card Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid var(--border-light)', paddingBottom: '16px' }}>
                  <div>
                    <h3 style={{ fontSize: '19px', color: 'var(--text-dark)' }}>
                      {app.programme.name}
                    </h3>
                    <div style={{ fontSize: '12.5px', color: 'var(--text-light)', marginTop: '4px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <span>Code: <strong>{app.programme.code}</strong></span>
                      <span>Ref: <code>{app.id.slice(-8).toUpperCase()}</code></span>
                      {app.programme.intakePeriod && <span>Intake: <strong>{app.programme.intakePeriod}</strong></span>}
                      {app.submittedAt && (
                        <span>Submitted: <strong>{new Date(app.submittedAt).toLocaleDateString('en-KE')}</strong></span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    {getStatusBadge(app.status)}
                  </div>
                </div>

                {/* Progress Tracker */}
                {renderProgressTracker(app.status)}

                {/* Compact Snapshot Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: '10px', marginBottom: '16px', fontSize: '12px' }}>
                  <div style={{ background: 'var(--bg-main)', padding: '10px 12px', borderRadius: '6px' }}>
                    <div style={{ color: 'var(--text-light)', fontSize: '11px' }}>KCSE Index / Year</div>
                    <strong style={{ color: 'var(--text-dark)' }}>
                      {app.kcseIndexNo ? `${app.kcseIndexNo}${app.kcseYear ? ` (${app.kcseYear})` : ''}` : 'Not entered yet'}
                    </strong>
                  </div>
                  <div style={{ background: 'var(--bg-main)', padding: '10px 12px', borderRadius: '6px' }}>
                    <div style={{ color: 'var(--text-light)', fontSize: '11px' }}>KCSE Mean Grade</div>
                    <strong style={{ color: 'var(--text-dark)' }}>{app.kcseMeanGrade || 'Not selected'}</strong>
                  </div>
                  <div style={{ background: 'var(--bg-main)', padding: '10px 12px', borderRadius: '6px' }}>
                    <div style={{ color: 'var(--text-light)', fontSize: '11px' }}>Documents Verified</div>
                    <strong style={{ color: app.documents.length >= 4 ? 'hsl(142, 72%, 28%)' : 'var(--text-dark)' }}>
                      {app.documents.filter((d) => d.verified).length} / 4 verified
                    </strong>
                  </div>
                  <div style={{ background: 'var(--bg-main)', padding: '10px 12px', borderRadius: '6px' }}>
                    <div style={{ color: 'var(--text-light)', fontSize: '11px' }}>Application Fee</div>
                    <strong style={{ color: app.paymentStatus === 'paid' ? 'hsl(142, 72%, 28%)' : 'hsl(28, 85%, 36%)' }}>
                      {app.paymentStatus === 'paid'
                        ? `Paid (${app.paymentReference || 'VERIFIED'})`
                        : app.paymentStatus === 'pending'
                          ? 'Pending Verification'
                          : 'Unpaid (KES 1,000)'}
                    </strong>
                  </div>
                </div>

                {/* Status Details Panels */}
                {app.status === 'draft' && (
                  <div className="alert alert-info" style={{ margin: '12px 0 0' }}>
                    <div>
                      <strong>Draft application in progress:</strong>
                      <p style={{ fontSize: '13px', marginTop: '4px' }}>
                        Complete your personal details, KCSE grades, verified document uploads, and the KES 1,000 fee to submit this application.
                      </p>
                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '12px', alignItems: 'center' }}>
                        <Link href={`/dashboard/apply/${app.id}`} className="btn btn-primary" style={{ fontSize: '13px', padding: '8px 16px' }}>
                          Continue Application Wizard &rarr;
                        </Link>
                        {canDiscard && !isConfirmingDiscard && (
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ fontSize: '12px', padding: '8px 12px', color: 'hsl(0, 70%, 42%)' }}
                            onClick={() => setConfirmDiscardId(app.id)}
                          >
                            Discard Draft
                          </button>
                        )}
                        {canDiscard && isConfirmingDiscard && (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'hsl(0, 85%, 96%)', border: '1px solid hsl(0, 70%, 82%)', borderRadius: '6px', padding: '6px 10px', fontSize: '12px' }}>
                            <span style={{ color: 'hsl(0, 70%, 32%)' }}>Delete this draft?</span>
                            <button
                              type="button"
                              disabled={discardingId === app.id}
                              onClick={() => handleDiscardDraft(app.id)}
                              style={{ background: 'hsl(0, 70%, 45%)', color: 'white', border: 'none', borderRadius: '4px', padding: '4px 10px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}
                            >
                              {discardingId === app.id ? 'Deleting...' : 'Yes, Delete'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDiscardId(null)}
                              style={{ background: 'transparent', border: 'none', color: 'var(--text-dark)', fontSize: '11px', cursor: 'pointer' }}
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {(app.status === 'submitted' || app.status === 'under_review') && (
                  <div className="alert alert-warning" style={{ margin: '12px 0 0' }}>
                    <div>
                      <strong>Application Under Registry Review:</strong>
                      <p style={{ fontSize: '13px', marginTop: '4px' }}>
                        Your application is locked and currently being reviewed by the Admissions Office. Check your Communications Log below for updates.
                      </p>
                    </div>
                  </div>
                )}

                {app.status === 'eligibility_failed' && (
                  <div className="alert alert-danger" style={{ margin: '12px 0 0' }}>
                    <div>
                      <strong>Academic Entry Requirements Not Met:</strong>
                      <p style={{ fontSize: '13px', marginTop: '4px' }}>
                        {app.eligibilityResult?.message || 'Your entered KCSE grades do not meet the minimum criteria for this programme.'}
                      </p>
                    </div>
                  </div>
                )}

                {app.status === 'rejected' && (
                  <div className="alert alert-danger" style={{ margin: '12px 0 0' }}>
                    <div>
                      <strong>Application Not Approved:</strong>
                      <p style={{ fontSize: '13px', marginTop: '6px', fontWeight: '600' }}>
                        Admissions notes: {app.reviewNotes || 'Does not meet minimum requirements.'}
                      </p>
                    </div>
                  </div>
                )}

                {app.status === 'letter_issued' && app.admissionLetter && (
                  <div className="alert alert-success" style={{ margin: '12px 0 0', display: 'block' }}>
                    <h4 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '6px' }}>🎉 Congratulations! You Have Been Admitted</h4>
                    <p style={{ fontSize: '13px', lineHeight: '1.6', marginBottom: '12px' }}>
                      Your admission letter serial number is <strong>{app.admissionLetter.serialNumber}</strong>. Reporting Date:{' '}
                      <strong>
                        {new Date(app.admissionLetter.reportingDate).toLocaleDateString('en-KE', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </strong>.
                    </p>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '14px' }}>
                      <a
                        href={`/api/letters/download/${app.admissionLetter.serialNumber}`}
                        download
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary"
                        style={{ fontSize: '13px', padding: '10px 18px', background: 'var(--accent-gold)', borderColor: 'var(--accent-gold)' }}
                      >
                        📄 Download Admission Letter (PDF)
                      </a>
                      <Link
                        href={`/verify/${app.admissionLetter.serialNumber}`}
                        className="btn btn-secondary"
                        style={{ fontSize: '12px', padding: '10px 14px', background: 'white' }}
                      >
                        Verify Serial Online
                      </Link>
                    </div>

                    {/* Reporting Checklist */}
                    <div style={{ background: 'rgba(255,255,255,0.75)', border: '1px solid hsl(142, 45%, 75%)', borderRadius: '6px', padding: '12px 14px', fontSize: '12px', color: 'hsl(142, 50%, 16%)' }}>
                      <strong style={{ display: 'block', marginBottom: '6px' }}>Reporting Day Checklist &amp; Next Steps:</strong>
                      <ul style={{ margin: 0, paddingLeft: '18px', lineHeight: 1.6 }}>
                        <li>Print your Admission Letter PDF and bring original KCSE Certificate/Slip, National ID, Birth Certificate, and 2 passport photos.</li>
                        <li>Pay Term 1 fees via Equity Paybill <strong>{COLLEGE_INFO.mpesa.paybill}</strong> (Account: <strong>{COLLEGE_INFO.mpesa.accountFormat}</strong>) or Equity Bank Account <strong>{COLLEGE_INFO.bank.accountNumber}</strong>.</li>
                        <li>Review the official <Link href="/fees" style={{ textDecoration: 'underline', fontWeight: '700' }}>Fees Structure</Link> before reporting.</li>
                      </ul>
                    </div>
                  </div>
                )}

                {/* Action Row: Downloads & View Full Details */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginTop: '18px', borderTop: '1px solid var(--border-light)', paddingTop: '16px' }}>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {app.paymentStatus === 'paid' && (
                      <a
                        href={`/api/payments/receipt/${app.id}`}
                        download
                        className="btn btn-secondary"
                        style={{ fontSize: '12px', padding: '7px 14px' }}
                      >
                        💳 Fee Receipt (PDF)
                      </a>
                    )}
                    {app.status !== 'draft' && app.summaryReceiptUrl && (
                      <a
                        href={app.summaryReceiptUrl}
                        download
                        className="btn btn-secondary"
                        style={{ fontSize: '12px', padding: '7px 14px' }}
                      >
                        📄 Application Summary (PDF)
                      </a>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ fontSize: '12px', padding: '7px 14px' }}
                    onClick={() => setExpandedAppId(isExpanded ? null : app.id)}
                  >
                    {isExpanded ? 'Hide Details ▲' : 'View Application Details ▼'}
                  </button>
                </div>

                {/* Expandable Read-Only Details & Documents */}
                {isExpanded && (
                  <div style={{ marginTop: '16px', background: 'var(--bg-main)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', padding: '18px', fontSize: '12.5px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div>
                      <strong style={{ display: 'block', marginBottom: '6px', color: 'var(--text-dark)' }}>Personal Particulars</strong>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px', color: 'var(--text-main)' }}>
                        <span>ID / Birth Cert: <strong>{app.personalDetails?.idNumber || '—'}</strong></span>
                        <span>DOB: <strong>{app.personalDetails?.dob || '—'}</strong></span>
                        <span>Gender: <strong>{app.personalDetails?.gender || '—'}</strong></span>
                        <span>County: <strong>{app.personalDetails?.county || '—'}</strong></span>
                        <span>Emergency Phone: <strong>{app.personalDetails?.guardianContact || '—'}</strong></span>
                      </div>
                    </div>

                    <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '12px' }}>
                      <strong style={{ display: 'block', marginBottom: '6px', color: 'var(--text-dark)' }}>Subject Grades</strong>
                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        {Object.keys(app.subjectGrades || {}).length === 0 ? (
                          <span style={{ color: 'var(--text-light)' }}>No subject grades saved yet.</span>
                        ) : (
                          Object.entries(app.subjectGrades).map(([sub, grade]) => (
                            <span key={sub} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-light)', borderRadius: '4px', padding: '4px 10px', textTransform: 'capitalize' }}>
                              {sub}: <strong>{grade || '—'}</strong>
                            </span>
                          ))
                        )}
                      </div>
                    </div>

                    <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '12px' }}>
                      <strong style={{ display: 'block', marginBottom: '8px', color: 'var(--text-dark)' }}>Uploaded Documents</strong>
                      {app.documents.length === 0 ? (
                        <span style={{ color: 'var(--text-light)' }}>No documents uploaded yet.</span>
                      ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px' }}>
                          {app.documents.map((doc) => (
                            <div key={doc.id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-light)', borderRadius: '6px', padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontWeight: '600', color: 'var(--text-dark)', fontSize: '12px' }}>
                                  {DOC_LABELS[doc.type] || doc.type}
                                </div>
                                <div style={{ fontSize: '11px', color: doc.verified ? 'hsl(142, 72%, 28%)' : 'var(--text-light)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {doc.verified ? '✓ Verified' : 'Unverified'} &middot; {doc.fileName}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setPreviewDoc({ url: doc.fileUrl, name: doc.fileName })}
                                style={{ background: 'transparent', border: 'none', color: 'var(--primary-blue)', fontWeight: '700', fontSize: '11px', cursor: 'pointer', flexShrink: 0 }}
                              >
                                View
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Inbox / Notification Logs */}
      {!loading && (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', padding: '26px' }}>
          <h3 style={{ fontSize: '18px', color: 'var(--text-dark)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            📨 Communications Log
          </h3>
          <p style={{ color: 'var(--text-light)', fontSize: '13px', marginBottom: '18px' }}>
            History of admissions emails and SMS alerts sent to your account.
          </p>

          {/* Filter and Search Bar */}
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '18px', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Search subject or message..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-input"
              style={{ flexGrow: 1, minWidth: '200px', fontSize: '13px', padding: '8px 12px' }}
            />
            <select
              value={filterChannel}
              onChange={(e) => setFilterChannel(e.target.value as 'all' | 'email' | 'sms')}
              className="form-input"
              style={{ width: '160px', fontSize: '13px', padding: '8px 12px' }}
            >
              <option value="all">All Channels</option>
              <option value="email">Email Notices</option>
              <option value="sms">SMS Alerts</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filteredNotifications.length === 0 ? (
              <div style={{ borderLeft: '4px solid var(--primary-blue)', padding: '12px 16px', background: 'var(--bg-main)', borderRadius: '0 var(--radius-sm) var(--radius-sm) 0', fontSize: '13px' }}>
                <p style={{ color: 'var(--text-light)', margin: 0 }}>
                  No communication logs yet. Payment receipts, admission decisions, and alerts will appear here.
                </p>
              </div>
            ) : (
              filteredNotifications.map((notif) => {
                let borderCol = 'var(--primary-blue)';
                const subjectLower = notif.subject?.toLowerCase() || '';
                if (subjectLower.includes('offer') || subjectLower.includes('approve') || subjectLower.includes('admit')) {
                  borderCol = 'var(--accent-teal)';
                } else if (subjectLower.includes('regret') || subjectLower.includes('reject') || subjectLower.includes('failed')) {
                  borderCol = 'hsl(0, 72%, 51%)';
                } else if (subjectLower.includes('confirm') || subjectLower.includes('submit')) {
                  borderCol = 'var(--accent-gold)';
                }

                return (
                  <div
                    key={notif.id}
                    style={{
                      borderLeft: `4px solid ${borderCol}`,
                      padding: '14px 16px',
                      background: 'var(--bg-main)',
                      borderRadius: '0 var(--radius-sm) var(--radius-sm) 0',
                      fontSize: '13px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '16px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ flexGrow: 1, minWidth: '220px' }}>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '6px' }}>
                        <span style={{ fontSize: '10px', background: 'var(--border-light)', color: 'var(--text-dark)', padding: '2px 6px', borderRadius: '4px', fontWeight: '700' }}>
                          {notif.channel.toUpperCase()}
                        </span>
                        <strong style={{ color: 'var(--text-dark)' }}>{notif.subject || 'SMS Notification'}</strong>
                        <span style={{ color: 'var(--text-light)', fontSize: '11px' }}>
                          {new Date(notif.sentAt).toLocaleString('en-KE', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p style={{ color: 'var(--text-main)', margin: 0, whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>
                        {notif.message}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleResendNotification(notif.id)}
                      disabled={resendingId === notif.id}
                      className="btn btn-secondary"
                      style={{ fontSize: '11px', padding: '6px 12px', flexShrink: 0, margin: 0 }}
                    >
                      {resendingId === notif.id ? 'Resending...' : '🔄 Resend'}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {previewDoc && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.72)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
        >
          <div style={{ background: '#fff', borderRadius: 'var(--radius-lg)', width: '100%', maxWidth: '720px', overflow: 'hidden', boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-main)' }}>
              <strong style={{ fontSize: '13.5px', color: 'var(--text-dark)' }}>Document: {previewDoc.name}</strong>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '4px 10px', fontSize: '12px', margin: 0 }}
                onClick={() => setPreviewDoc(null)}
              >
                Close
              </button>
            </div>
            <div style={{ background: '#0f172a', padding: '12px', display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '360px' }}>
              {previewDoc.url.toLowerCase().endsWith('.pdf') || previewDoc.url.startsWith('data:application/pdf') ? (
                <iframe src={previewDoc.url} style={{ width: '100%', height: '480px', border: 'none' }} />
              ) : (
                <img src={previewDoc.url} alt={previewDoc.name} style={{ maxWidth: '100%', maxHeight: '480px', objectFit: 'contain' }} />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
