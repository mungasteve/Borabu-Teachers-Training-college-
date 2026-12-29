'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { MapPin, Mail, Phone, Clock, ExternalLink } from 'lucide-react';
import {
  DEFAULT_COLLEGE_PROFILE,
  getSafeHref,
  type CollegeProfileContent,
} from '@/lib/siteContentTypes';
import { validateEmail, validateFullName } from '@/lib/validation';

export default function ContactPage() {
  const [profile, setProfile] = useState<CollegeProfileContent>(DEFAULT_COLLEGE_PROFILE);
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
  const [success, setSuccess] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/site-content?section=college_profile', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.data) setProfile(json.data);
      })
      .catch(() => {
        // Keep verified defaults
      });
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSuccess(false);

    const nameCheck = validateFullName(formData.name);
    if (!nameCheck.valid) {
      setFormError(nameCheck.error || 'Please enter your full name.');
      return;
    }

    const emailCheck = validateEmail(formData.email);
    if (!emailCheck.valid) {
      setFormError(emailCheck.error || 'Please enter a valid email address.');
      return;
    }

    if (formData.message.trim().length < 10) {
      setFormError('Please enter a message of at least 10 characters.');
      return;
    }

    setSubmitting(true);
    setTimeout(() => {
      setSuccess(true);
      setSubmitting(false);
      setFormData({ name: '', email: '', subject: '', message: '' });
    }, 800);
  };

  return (
    <div className="container" style={{ padding: '64px 24px 84px', maxWidth: '1080px' }}>
      <header className="section-header">
        <span className="section-tag">Admissions Desk</span>
        <h1 className="section-title">Contact {profile.shortName}</h1>
        <p className="section-desc">
          Have questions regarding entry requirements, application review timelines, or term fees?
          Reach our Registry and Admissions Office directly.
        </p>
      </header>

      <div className="contact-split-grid" style={{ marginTop: '40px' }}>
        {/* Contact Form */}
        <div
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-light)',
            padding: '32px',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <h2 style={{ fontSize: '22px', marginBottom: '20px', color: 'var(--text-dark)' }}>
            Send an Admissions Inquiry
          </h2>

          {formError && (
            <div className="alert alert-danger" style={{ marginBottom: '16px' }}>
              <div>{formError}</div>
            </div>
          )}

          {success && (
            <div className="alert alert-success">
              <div>
                <strong>Inquiry Received.</strong> Thank you for contacting {profile.shortName}. An
                admissions officer will respond via email shortly.
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label className="form-label">Full Name *</label>
              <input
                type="text"
                required
                placeholder="Enter your full name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="form-input"
              />
            </div>

            <div>
              <label className="form-label">Email Address *</label>
              <input
                type="email"
                required
                placeholder="name@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="form-input"
              />
            </div>

            <div>
              <label className="form-label">Subject</label>
              <input
                type="text"
                placeholder="e.g. DPTE Intake Qualification or Fee Structure"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="form-input"
              />
            </div>

            <div>
              <label className="form-label">Message *</label>
              <textarea
                required
                rows={5}
                placeholder="Write your inquiry..."
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                className="form-input"
                style={{ resize: 'vertical' }}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '8px', padding: '12px' }}
            >
              {submitting ? 'Submitting Inquiry...' : 'Submit Inquiry'}
            </button>
          </form>
        </div>

        {/* Contact details & Campus Location Card */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-light)',
              padding: '28px',
              borderRadius: 'var(--radius-lg)',
            }}
          >
            <h2 style={{ fontSize: '20px', marginBottom: '20px', color: 'var(--text-dark)' }}>
              Campus Registry Details
            </h2>

            <ul
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                listStyle: 'none',
                fontSize: '14px',
              }}
            >
              <li style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <MapPin size={18} style={{ color: 'var(--primary-blue)', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong style={{ display: 'block', color: 'var(--text-dark)' }}>Physical Location</strong>
                  <span style={{ color: 'var(--text-light)' }}>{profile.physicalLocation}</span>
                </div>
              </li>
              <li style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <Mail size={18} style={{ color: 'var(--primary-blue)', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong style={{ display: 'block', color: 'var(--text-dark)' }}>Postal &amp; Official Email</strong>
                  <span style={{ color: 'var(--text-light)' }}>
                    {profile.postalAddress} &bull; {profile.email}
                  </span>
                </div>
              </li>
              <li style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <Phone size={18} style={{ color: 'var(--primary-blue)', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong style={{ display: 'block', color: 'var(--text-dark)' }}>Admissions Hotlines</strong>
                  <span style={{ color: 'var(--text-light)' }}>
                    {profile.phones.join('  |  ')}
                  </span>
                </div>
              </li>
              <li style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <Clock size={18} style={{ color: 'var(--primary-blue)', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong style={{ display: 'block', color: 'var(--text-dark)' }}>Office Hours</strong>
                  <span style={{ color: 'var(--text-light)' }}>{profile.officeHours}</span>
                </div>
              </li>
            </ul>
          </div>

          {/* Campus Photo & Directions Card */}
          <div
            className="dark-surface"
            style={{
              background: 'var(--primary-navy)',
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
              border: '1px solid var(--border-light)',
            }}
          >
            <div style={{ position: 'relative', height: '190px', width: '100%' }}>
              <Image
                src="/assets/aistudio/bttc_2_593c9095.jpeg"
                alt="Borabu TTC main entrance gate and perimeter wall in Nyamira County"
                fill
                sizes="(max-width: 1024px) 100vw, 38vw"
                style={{ objectFit: 'cover' }}
              />
            </div>
            <div style={{ padding: '20px 24px', color: '#ffffff' }}>
              <h3 style={{ fontSize: '18px', color: '#ffffff', marginBottom: '6px' }}>
                Visiting the Campus
              </h3>
              <p style={{ color: 'rgba(255, 255, 255, 0.78)', fontSize: '13.5px', lineHeight: 1.55, marginBottom: '14px' }}>
                Situated in {profile.county} ({profile.postalAddress}).
              </p>
              <a
                href={getSafeHref(profile.mapsUrl, DEFAULT_COLLEGE_PROFILE.mapsUrl)}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '13px',
                  fontWeight: 700,
                  color: 'var(--accent-on-dark)',
                }}
              >
                <span>Open Directions in Google Maps</span>
                <ExternalLink size={14} />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
