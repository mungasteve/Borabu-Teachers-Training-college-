'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  GraduationCap,
  Lock,
  Phone,
  Trash2,
  User as UserIcon,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useToast } from '@/components/Toast';
import {
  validateEmail,
  validateFullName,
  validateKenyanIdNumber,
  validatePassword,
  validatePhone,
} from '@/lib/validation';
import {
  GENDER_OPTIONS,
  getInitials,
  KCSE_GRADES,
  KENYAN_COUNTIES,
  KIN_RELATIONS,
  type FullStudentProfile,
} from '@/lib/studentProfileTypes';

type TabKey = 'personal' | 'contact' | 'academic' | 'security';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_RAW_FILE_BYTES = 10 * 1024 * 1024; // Accept up to 10 MB camera photos; auto-resize before upload
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // Server limit: 2 MB

/**
 * Resizes large smartphone photos client-side to a crisp square-friendly max 512px JPEG/WebP
 * so uploads work quickly on mobile networks and stay well inside the 2 MB server cap.
 */
async function prepareAvatarFile(file: File): Promise<File> {
  if (file.size <= 350 * 1024 && ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return file;
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error('The selected file is not a valid image.'));
    element.src = dataUrl;
  });

  const maxSide = 512;
  let width = img.width;
  let height = img.height;
  if (width > maxSide || height > maxSide) {
    if (width >= height) {
      height = Math.round((height / width) * maxSide);
      width = maxSide;
    } else {
      width = Math.round((width / height) * maxSide);
      height = maxSide;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;
  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.86);
  });

  if (!blob) return file;
  return new File([blob], 'profile-photo.jpg', { type: 'image/jpeg' });
}

export default function SettingsPage() {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<TabKey>('personal');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [confirmRemoveAvatar, setConfirmRemoveAvatar] = useState(false);
  const [avatarImgError, setAvatarImgError] = useState(false);

  // Profile metadata
  const [email, setEmail] = useState('');
  const [createdAt, setCreatedAt] = useState('');
  const [updatedAt, setUpdatedAt] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [completion, setCompletion] = useState(0);
  const [missingSections, setMissingSections] = useState<string[]>([]);

  // Personal Details
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [nationality, setNationality] = useState('Kenyan');
  const [county, setCounty] = useState('');
  const [subCounty, setSubCounty] = useState('');
  const [pwdStatus, setPwdStatus] = useState('No');
  const [pwdDetails, setPwdDetails] = useState('');
  const [bio, setBio] = useState('');

  // Contact & Next of Kin
  const [phone, setPhone] = useState('');
  const [altPhone, setAltPhone] = useState('');
  const [mailingAddress, setMailingAddress] = useState('');
  const [kinName, setKinName] = useState('');
  const [kinPhone, setKinPhone] = useState('');
  const [kinRelation, setKinRelation] = useState('');
  const [kinEmail, setKinEmail] = useState('');

  // Academic Background
  const [highSchool, setHighSchool] = useState('');
  const [kcseIndexNo, setKcseIndexNo] = useState('');
  const [kcseYear, setKcseYear] = useState('');
  const [kcseMeanGrade, setKcseMeanGrade] = useState('');

  // Security
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const hydrateFromUser = useCallback((user: FullStudentProfile) => {
    setFullName(user.fullName || '');
    setEmail(user.email || '');
    setPhone(user.phone || '');
    setAltPhone(user.altPhone || '');
    setMailingAddress(user.mailingAddress || '');
    setKinName(user.kinName || '');
    setKinPhone(user.kinPhone || '');
    setKinRelation(user.kinRelation || '');
    setKinEmail(user.kinEmail || '');
    setDateOfBirth(user.dateOfBirth || '');
    setGender(user.gender || '');
    setIdNumber(user.idNumber || '');
    setNationality(user.nationality || 'Kenyan');
    setCounty(user.county || '');
    setSubCounty(user.subCounty || '');
    setPwdStatus(user.pwdStatus || 'No');
    setPwdDetails(user.pwdDetails || '');
    setBio(user.bio || '');
    setHighSchool(user.highSchool || '');
    setKcseIndexNo(user.kcseIndexNo || '');
    setKcseYear(user.kcseYear || '');
    setKcseMeanGrade(user.kcseMeanGrade || '');
    setAvatarUrl(user.avatarUrl || null);
    setAvatarImgError(false);
    setCreatedAt(user.createdAt || '');
    setUpdatedAt(user.updatedAt || '');
    setCompletion(user.profileCompletion ?? 0);
    setMissingSections(user.missingSections || []);
  }, []);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/profile', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.user) hydrateFromUser(data.user);
      } else {
        showToast('Failed to load student profile.', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error loading profile.', 'error');
    } finally {
      setLoading(false);
    }
  }, [hydrateFromUser, showToast]);

  useEffect(() => {
    void fetchProfile();
  }, [fetchProfile]);

  const notifyProfileUpdated = () => {
    window.dispatchEvent(new Event('bttc-profile-updated'));
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    e.target.value = '';
    if (!rawFile) return;

    if (!ALLOWED_IMAGE_TYPES.includes(rawFile.type.toLowerCase())) {
      showToast('Please select a JPEG, PNG, or WebP image.', 'error');
      return;
    }

    if (rawFile.size > MAX_RAW_FILE_BYTES) {
      showToast('Image is too large. Please pick a photo smaller than 10 MB.', 'error');
      return;
    }

    setUploadingAvatar(true);
    try {
      const uploadFile = await prepareAvatarFile(rawFile);
      if (uploadFile.size > MAX_UPLOAD_BYTES) {
        showToast('Could not compress photo under 2 MB. Please choose a smaller image.', 'error');
        return;
      }

      const formData = new FormData();
      formData.append('avatar', uploadFile);

      const res = await fetch('/api/auth/profile/avatar', {
        method: 'POST',
        body: formData,
        credentials: 'same-origin',
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setAvatarUrl(data.avatarUrl);
        setAvatarImgError(false);
        showToast('Profile photo updated.', 'success');
        notifyProfileUpdated();
        void fetchProfile();
      } else {
        showToast(data.error || 'Failed to upload profile photo.', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error uploading profile photo. Please try again.', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setUploadingAvatar(true);
    try {
      const res = await fetch('/api/auth/profile/avatar', {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setAvatarUrl(null);
        setAvatarImgError(false);
        setConfirmRemoveAvatar(false);
        showToast('Profile photo removed.', 'success');
        notifyProfileUpdated();
        void fetchProfile();
      } else {
        showToast(data.error || 'Could not remove photo.', 'error');
      }
    } catch {
      showToast('Error removing photo.', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const savePayload = async (payload: Record<string, unknown>, successMsg: string) => {
    setSaving(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'same-origin',
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (data.user) hydrateFromUser(data.user);
        showToast(successMsg, 'success');
        notifyProfileUpdated();
      } else {
        showToast(data.error || 'Failed to save changes.', 'error');
      }
    } catch {
      showToast('An error occurred. Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    const nameCheck = validateFullName(fullName);
    if (!nameCheck.valid) {
      showToast(nameCheck.error || 'Please enter a valid full name.', 'error');
      return;
    }
    if (idNumber.trim()) {
      const idCheck = validateKenyanIdNumber(idNumber);
      if (!idCheck.valid) {
        showToast(idCheck.error || 'Enter a valid National ID or Birth Certificate number.', 'error');
        return;
      }
    }
    await savePayload(
      {
        fullName: nameCheck.value,
        dateOfBirth,
        gender,
        idNumber: idNumber.trim(),
        nationality: nationality.trim() || 'Kenyan',
        county,
        subCounty: subCounty.trim(),
        pwdStatus,
        pwdDetails: pwdStatus === 'Yes' ? pwdDetails.trim() : '',
        bio: bio.trim(),
      },
      'Personal details saved.'
    );
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    const phoneCheck = validatePhone(phone, { label: 'Primary phone number' });
    if (!phoneCheck.valid) {
      showToast(phoneCheck.error || 'Please enter a valid phone number.', 'error');
      return;
    }

    let normalizedAltPhone = '';
    if (altPhone.trim()) {
      const altCheck = validatePhone(altPhone, { label: 'Alternate phone number' });
      if (!altCheck.valid) {
        showToast(altCheck.error || 'Please enter a valid alternate phone number.', 'error');
        return;
      }
      normalizedAltPhone = altCheck.value;
    }

    let normalizedKinPhone = '';
    if (kinPhone.trim()) {
      const kinCheck = validatePhone(kinPhone, { label: 'Next of kin phone number' });
      if (!kinCheck.valid) {
        showToast(kinCheck.error || 'Please enter a valid next of kin phone number.', 'error');
        return;
      }
      normalizedKinPhone = kinCheck.value;
    }

    let normalizedKinEmail = '';
    if (kinEmail.trim()) {
      const emailCheck = validateEmail(kinEmail);
      if (!emailCheck.valid) {
        showToast(emailCheck.error || 'Please enter a valid next of kin email.', 'error');
        return;
      }
      normalizedKinEmail = emailCheck.value;
    }

    await savePayload(
      {
        phone: phoneCheck.value,
        altPhone: normalizedAltPhone,
        mailingAddress: mailingAddress.trim(),
        kinName: kinName.trim(),
        kinPhone: normalizedKinPhone,
        kinRelation,
        kinEmail: normalizedKinEmail,
      },
      'Contact & next of kin details saved.'
    );
  };

  const handleSaveAcademic = async (e: React.FormEvent) => {
    e.preventDefault();
    await savePayload(
      {
        highSchool: highSchool.trim(),
        kcseIndexNo: kcseIndexNo.trim(),
        kcseYear: kcseYear.trim(),
        kcseMeanGrade,
      },
      'Academic background saved. New draft applications will auto-fill these details.'
    );
  };

  const handleUpdateSecurity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword) {
      showToast('Enter a new password to update your credentials.', 'info');
      return;
    }
    if (!currentPassword) {
      showToast('Please enter your current password first.', 'error');
      return;
    }
    const pwdCheck = validatePassword(newPassword);
    if (!pwdCheck.valid) {
      showToast(pwdCheck.error || 'Password must be at least 8 characters with letters and numbers.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          password: newPassword,
        }),
        credentials: 'same-origin',
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast('Password updated successfully.', 'success');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        showToast(data.error || 'Failed to update password.', 'error');
      }
    } catch {
      showToast('An error occurred. Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)' }}>
        Loading your student profile...
      </div>
    );
  }

  const showAvatarImage = Boolean(avatarUrl && !avatarImgError);
  const currentYear = new Date().getUTCFullYear();

  const tabs: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
    { key: 'personal', label: 'Personal Details', icon: <UserIcon size={15} /> },
    { key: 'contact', label: 'Contact & Next of Kin', icon: <Phone size={15} /> },
    { key: 'academic', label: 'Academic Background', icon: <GraduationCap size={15} /> },
    { key: 'security', label: 'Account & Security', icon: <Lock size={15} /> },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Page Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '28px' }}>My Student Profile</h1>
          <p style={{ color: 'var(--text-light)', fontSize: '14px' }}>
            Keep your photo, personal particulars, emergency contacts, and KCSE record up to date.
          </p>
        </div>
        <Link href="/dashboard" className="btn btn-secondary" style={{ fontSize: '13px', padding: '8px 14px' }}>
          &larr; Back to Dashboard
        </Link>
      </div>

      {/* Profile Hero Card with Avatar Upload & Completion Bar */}
      <div
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-light)',
          borderRadius: 'var(--radius-lg)',
          padding: '24px',
          boxShadow: 'var(--shadow-sm)',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '22px', flexWrap: 'wrap' }}>
          {/* Avatar */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <div
              style={{
                width: '96px',
                height: '96px',
                borderRadius: '50%',
                overflow: 'hidden',
                background: 'var(--primary-navy, #0f294a)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '30px',
                fontWeight: '800',
                border: '3px solid var(--border-light)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              {showAvatarImage ? (
                <img
                  src={avatarUrl!}
                  alt={`${fullName} profile photo`}
                  onError={() => setAvatarImgError(true)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              ) : (
                <span>{getInitials(fullName)}</span>
              )}
            </div>
            <button
              type="button"
              disabled={uploadingAvatar}
              onClick={() => fileInputRef.current?.click()}
              title="Change profile photo"
              style={{
                position: 'absolute',
                right: '-2px',
                bottom: '-2px',
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                border: '2px solid #fff',
                background: 'var(--primary-blue)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: uploadingAvatar ? 'wait' : 'pointer',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <Camera size={15} />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarChange}
              style={{ display: 'none' }}
            />
          </div>

          {/* Identity & Actions */}
          <div style={{ flex: 1, minWidth: '220px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '20px', color: 'var(--text-dark)', margin: 0 }}>{fullName || 'Student Account'}</h2>
              <span style={{ fontSize: '11px', background: 'var(--primary-light)', color: 'var(--primary-blue)', padding: '2px 8px', borderRadius: '4px', fontWeight: '700' }}>
                Student Portal
              </span>
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-light)', marginTop: '4px' }}>
              {email}
              {county ? ` • ${county} County` : ''}
              {createdAt ? ` • Joined ${new Date(createdAt).toLocaleDateString('en-KE', { month: 'short', year: 'numeric' })}` : ''}
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '12px', alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                style={{ fontSize: '12px', padding: '7px 14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Camera size={14} />
                {uploadingAvatar ? 'Uploading...' : showAvatarImage ? 'Change Photo' : 'Upload Photo'}
              </button>

              {showAvatarImage && !confirmRemoveAvatar && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={uploadingAvatar}
                  onClick={() => setConfirmRemoveAvatar(true)}
                  style={{ fontSize: '12px', padding: '7px 12px', color: 'hsl(0, 70%, 42%)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Trash2 size={14} />
                  Remove
                </button>
              )}

              {showAvatarImage && confirmRemoveAvatar && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'hsl(0, 85%, 96%)', border: '1px solid hsl(0, 70%, 82%)', borderRadius: '6px', padding: '5px 10px', fontSize: '12px' }}>
                  <span style={{ color: 'hsl(0, 70%, 32%)' }}>Remove photo?</span>
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={handleRemoveAvatar}
                    style={{ background: 'hsl(0, 70%, 45%)', color: '#fff', border: 'none', borderRadius: '4px', padding: '3px 9px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRemoveAvatar(false)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-dark)', fontSize: '11px', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                </div>
              )}

              <span style={{ fontSize: '11px', color: 'var(--text-light)' }}>
                JPEG, PNG or WebP (large photos auto-resized).
              </span>
            </div>
          </div>
        </div>

        {/* Profile Completion Strip */}
        <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '12.5px', fontWeight: '700', color: 'var(--text-dark)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              {completion >= 100 ? (
                <CheckCircle2 size={15} style={{ color: 'hsl(142, 72%, 32%)' }} />
              ) : (
                <AlertCircle size={15} style={{ color: 'var(--accent-gold)' }} />
              )}
              Profile Completion: {completion}%
            </span>
            {updatedAt && (
              <span style={{ fontSize: '11px', color: 'var(--text-light)' }}>
                Last updated {new Date(updatedAt).toLocaleDateString('en-KE')}
              </span>
            )}
          </div>
          <div style={{ width: '100%', height: '8px', borderRadius: '999px', background: 'var(--bg-main)', overflow: 'hidden', border: '1px solid var(--border-light)' }}>
            <div
              style={{
                width: `${completion}%`,
                height: '100%',
                background: completion >= 100 ? 'hsl(142, 72%, 36%)' : 'var(--primary-blue)',
                transition: 'width 0.3s ease',
              }}
            />
          </div>
          {missingSections.length > 0 && (
            <div style={{ marginTop: '8px', fontSize: '11.5px', color: 'var(--text-light)', display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
              <span>Still missing:</span>
              {missingSections.map((item) => (
                <span
                  key={item}
                  style={{
                    background: 'var(--bg-main)',
                    border: '1px solid var(--border-light)',
                    borderRadius: '4px',
                    padding: '2px 7px',
                    fontSize: '11px',
                    color: 'var(--text-main)',
                  }}
                >
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', borderBottom: '1px solid var(--border-light)', paddingBottom: '10px' }}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '9px 15px',
                fontSize: '13px',
                fontWeight: isActive ? '700' : '500',
                borderRadius: 'var(--radius-md)',
                border: isActive ? '1px solid var(--primary-blue)' : '1px solid var(--border-light)',
                background: isActive ? 'var(--primary-blue)' : 'var(--bg-card)',
                color: isActive ? '#fff' : 'var(--text-dark)',
                cursor: 'pointer',
              }}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-light)', padding: '26px', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)' }}>
        {/* TAB 1: PERSONAL DETAILS */}
        {activeTab === 'personal' && (
          <form onSubmit={handleSavePersonal}>
            <h3 style={{ fontSize: '18px', color: 'var(--text-dark)', marginBottom: '6px' }}>Personal Particulars</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-light)', marginBottom: '20px' }}>
              Ensure your full name and ID number match your official National ID, Birth Certificate, and KCSE documents.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '18px' }}>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="form-input"
                  placeholder="As shown on your ID / KCSE"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="form-input"
                  max={`${currentYear - 13}-12-31`}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Gender</label>
                <select value={gender} onChange={(e) => setGender(e.target.value)} className="form-input">
                  <option value="">Select gender</option>
                  {GENDER_OPTIONS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">National ID / Birth Cert No.</label>
                <input
                  type="text"
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  className="form-input"
                  placeholder="e.g. 34567890"
                  maxLength={10}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Nationality</label>
                <input
                  type="text"
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  className="form-input"
                  placeholder="e.g. Kenyan"
                  maxLength={60}
                />
              </div>

              <div className="form-group">
                <label className="form-label">County of Residence</label>
                <select value={county} onChange={(e) => setCounty(e.target.value)} className="form-input">
                  <option value="">Select county</option>
                  {KENYAN_COUNTIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Sub-County / Town</label>
                <input
                  type="text"
                  value={subCounty}
                  onChange={(e) => setSubCounty(e.target.value)}
                  className="form-input"
                  placeholder="e.g. Borabu / Nyansiongo"
                  maxLength={80}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Person with Disability / Special Needs?</label>
                <select value={pwdStatus} onChange={(e) => setPwdStatus(e.target.value)} className="form-input">
                  <option value="No">No</option>
                  <option value="Yes">Yes — I require support/accommodations</option>
                </select>
              </div>
            </div>

            {pwdStatus === 'Yes' && (
              <div className="form-group" style={{ marginTop: '4px' }}>
                <label className="form-label">Accommodation / Accessibility Details</label>
                <input
                  type="text"
                  value={pwdDetails}
                  onChange={(e) => setPwdDetails(e.target.value)}
                  className="form-input"
                  placeholder="Briefly describe any support you may need on campus"
                  maxLength={240}
                />
              </div>
            )}

            <div className="form-group" style={{ marginTop: '6px' }}>
              <label className="form-label">Short Student Bio / Teaching Goals (Optional)</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="form-input"
                maxLength={300}
                placeholder="Share a brief note about your teaching interests or career goals..."
              />
              <span style={{ fontSize: '11px', color: 'var(--text-light)' }}>{bio.length}/300 characters</span>
            </div>

            <button type="submit" disabled={saving} className="btn btn-primary" style={{ marginTop: '10px', padding: '10px 22px' }}>
              {saving ? 'Saving personal details...' : 'Save Personal Details'}
            </button>
          </form>
        )}

        {/* TAB 2: CONTACT & NEXT OF KIN */}
        {activeTab === 'contact' && (
          <form onSubmit={handleSaveContact}>
            <h3 style={{ fontSize: '18px', color: 'var(--text-dark)', marginBottom: '6px' }}>Contact Information</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-light)', marginBottom: '20px' }}>
              Used for SMS alerts, admission updates, and emergency communication.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '18px' }}>
              <div className="form-group">
                <label className="form-label">Account Email (Read-only)</label>
                <input
                  type="email"
                  disabled
                  value={email}
                  className="form-input"
                  style={{ background: 'var(--bg-main)', color: 'var(--text-light)', cursor: 'not-allowed' }}
                />
                <span style={{ fontSize: '11px', color: 'var(--text-light)', display: 'block', marginTop: '4px' }}>
                  Need to update your email? Open a <Link href="/dashboard/tickets" style={{ color: 'var(--primary-blue)', textDecoration: 'underline' }}>Support Ticket</Link>.
                </span>
              </div>

              <div className="form-group">
                <label className="form-label">Primary Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="form-input"
                  placeholder="0712 345 678"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Alternate Phone Number</label>
                <input
                  type="tel"
                  value={altPhone}
                  onChange={(e) => setAltPhone(e.target.value)}
                  className="form-input"
                  placeholder="Optional backup number"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Mailing / Postal Address</label>
                <input
                  type="text"
                  value={mailingAddress}
                  onChange={(e) => setMailingAddress(e.target.value)}
                  className="form-input"
                  placeholder="e.g. P.O. Box 110 - 40502, Nyansiongo"
                  maxLength={240}
                />
              </div>
            </div>

            <h3 style={{ fontSize: '18px', color: 'var(--text-dark)', margin: '26px 0 6px', borderTop: '1px solid var(--border-light)', paddingTop: '20px' }}>
              Next of Kin / Guardian Emergency Contact
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-light)', marginBottom: '18px' }}>
              Required for student welfare and emergency notifications during your studies.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '18px' }}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  value={kinName}
                  onChange={(e) => setKinName(e.target.value)}
                  className="form-input"
                  placeholder="Parent or guardian name"
                  maxLength={120}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Relationship</label>
                <select value={kinRelation} onChange={(e) => setKinRelation(e.target.value)} className="form-input">
                  <option value="">Select relationship</option>
                  {KIN_RELATIONS.map((rel) => (
                    <option key={rel} value={rel}>{rel}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input
                  type="tel"
                  value={kinPhone}
                  onChange={(e) => setKinPhone(e.target.value)}
                  className="form-input"
                  placeholder="0712 345 678"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email Address (Optional)</label>
                <input
                  type="email"
                  value={kinEmail}
                  onChange={(e) => setKinEmail(e.target.value)}
                  className="form-input"
                  placeholder="guardian@gmail.com"
                />
              </div>
            </div>

            <button type="submit" disabled={saving} className="btn btn-primary" style={{ marginTop: '10px', padding: '10px 22px' }}>
              {saving ? 'Saving contact details...' : 'Save Contact & Next of Kin'}
            </button>
          </form>
        )}

        {/* TAB 3: ACADEMIC BACKGROUND */}
        {activeTab === 'academic' && (
          <form onSubmit={handleSaveAcademic}>
            <h3 style={{ fontSize: '18px', color: 'var(--text-dark)', marginBottom: '6px' }}>Academic Background</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-light)', marginBottom: '20px' }}>
              These details are saved to your profile and automatically pre-fill whenever you start a new draft application.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '18px' }}>
              <div className="form-group">
                <label className="form-label">Previous Secondary School</label>
                <input
                  type="text"
                  value={highSchool}
                  onChange={(e) => setHighSchool(e.target.value)}
                  className="form-input"
                  placeholder="e.g. Nyansiongo Boys / Girls High School"
                  maxLength={140}
                />
              </div>

              <div className="form-group">
                <label className="form-label">KCSE Index Number</label>
                <input
                  type="text"
                  value={kcseIndexNo}
                  onChange={(e) => setKcseIndexNo(e.target.value)}
                  className="form-input"
                  placeholder="e.g. 12345678001/2024"
                  maxLength={25}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Year of KCSE Completion</label>
                <input
                  type="number"
                  min={1989}
                  max={currentYear}
                  value={kcseYear}
                  onChange={(e) => setKcseYear(e.target.value)}
                  className="form-input"
                  placeholder={`e.g. ${currentYear - 1}`}
                />
              </div>

              <div className="form-group">
                <label className="form-label">KCSE Mean Grade</label>
                <select value={kcseMeanGrade} onChange={(e) => setKcseMeanGrade(e.target.value)} className="form-input">
                  <option value="">Select mean grade</option>
                  {KCSE_GRADES.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ marginTop: '12px', padding: '12px 14px', background: 'var(--bg-main)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', fontSize: '12px', color: 'var(--text-light)' }}>
              Already submitted applications are locked for audit integrity and will not change when you update your profile here.
            </div>

            <button type="submit" disabled={saving} className="btn btn-primary" style={{ marginTop: '18px', padding: '10px 22px' }}>
              {saving ? 'Saving academic record...' : 'Save Academic Background'}
            </button>
          </form>
        )}

        {/* TAB 4: ACCOUNT & SECURITY */}
        {activeTab === 'security' && (
          <form onSubmit={handleUpdateSecurity} style={{ maxWidth: '520px' }}>
            <h3 style={{ fontSize: '18px', color: 'var(--text-dark)', marginBottom: '6px' }}>Change Password</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-light)', marginBottom: '20px' }}>
              For your protection, confirm your current password before setting a new one.
            </p>

            <div className="form-group">
              <label className="form-label">Current Password *</label>
              <input
                type="password"
                placeholder="Enter your current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label className="form-label">New Password *</label>
              <input
                type="password"
                placeholder="Min 8 chars, letters & numbers"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Confirm New Password *</label>
              <input
                type="password"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="form-input"
              />
            </div>

            <div style={{ margin: '20px 0', padding: '14px 16px', background: 'var(--bg-main)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', fontSize: '12px', color: 'var(--text-light)', lineHeight: 1.5 }}>
              <strong style={{ color: 'var(--text-dark)', display: 'block', marginBottom: '4px' }}>
                Account Protections Active
              </strong>
              Your profile photo and personal records are private to you and authorized Admissions staff. Your session uses secure HTTP-only cookies, login attempt throttling, and read-only locking after application submission. Two-factor authenticator login is planned for a future update.
            </div>

            <button
              type="submit"
              disabled={saving}
              className="btn btn-primary"
              style={{ padding: '10px 22px', background: 'var(--primary-navy, #0f294a)', borderColor: 'var(--primary-navy, #0f294a)' }}
            >
              {saving ? 'Updating password...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
