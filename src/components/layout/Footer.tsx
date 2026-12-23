'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DEFAULT_COLLEGE_PROFILE, type CollegeProfileContent } from '@/lib/siteContentTypes';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [profile, setProfile] = useState<CollegeProfileContent>(DEFAULT_COLLEGE_PROFILE);

  useEffect(() => {
    fetch('/api/site-content?section=college_profile', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.data) setProfile(json.data);
      })
      .catch(() => {
        // Keep verified default contact info
      });
  }, []);

  return (
    <footer className="main-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <h2>{profile.name.toUpperCase()}</h2>
            <p className="footer-desc">
              {profile.mission}
            </p>
            <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)', marginTop: '8px' }}>
              Registered by the Ministry of Education &amp; Teachers Service Commission (TSC).
            </p>
          </div>

          <div className="footer-col">
            <h4>Programmes</h4>
            <ul className="footer-links">
              <li>
                <Link href="/programmes?level=Diploma" className="footer-link">
                  Diploma Programmes (DPTE &amp; DECTE)
                </Link>
              </li>
              <li>
                <Link href="/programmes?level=Diploma+Upgrade" className="footer-link">
                  Upgrade Diplomas (UDPTE &amp; UDECTE)
                </Link>
              </li>
              <li>
                <Link href="/programmes?level=Certificate" className="footer-link">
                  Certificate &amp; SNE Programmes
                </Link>
              </li>
              <li>
                <Link href="/programmes?level=Short+Course" className="footer-link">
                  CBC &amp; Leadership Courses
                </Link>
              </li>
              <li>
                <Link href="/admissions" className="footer-link">
                  Admissions Requirements
                </Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Quick Links</h4>
            <ul className="footer-links">
              <li>
                <Link href="/about" className="footer-link">
                  About the College
                </Link>
              </li>
              <li>
                <Link href="/fees" className="footer-link">
                  Fees Structure
                </Link>
              </li>
              <li>
                <Link href="/tenders" className="footer-link">
                  Tenders &amp; Procurement
                </Link>
              </li>
              <li>
                <Link href="/clearance" className="footer-link">
                  Student Clearance Form
                </Link>
              </li>
              <li>
                <Link href="/gallery" className="footer-link">
                  Campus Gallery
                </Link>
              </li>
              <li>
                <Link href="/news" className="footer-link">
                  News &amp; Events
                </Link>
              </li>
              <li>
                <Link href="/faqs" className="footer-link">
                  Admissions FAQs
                </Link>
              </li>
              <li>
                <Link href="/contact" className="footer-link">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Contact Info</h4>
            <ul className="footer-links" style={{ color: 'rgba(255,255,255,0.65)', fontSize: '14px' }}>
              <li style={{ marginBottom: '10px' }}>
                <strong>Location:</strong> {profile.physicalLocation}
              </li>
              <li style={{ marginBottom: '10px' }}>
                <strong>Address:</strong> {profile.postalAddress}
              </li>
              <li style={{ marginBottom: '10px' }}>
                <strong>Phone:</strong> {profile.phones.slice(0, 2).join(' | ')}
              </li>
              <li style={{ marginBottom: '10px' }}>
                <strong>Email:</strong> {profile.email}
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>&copy; {currentYear} {profile.name}. All Rights Reserved.</p>
          <div style={{ display: 'flex', gap: '20px' }}>
            <Link href="/verify/check" style={{ color: 'var(--accent-gold)', fontWeight: '600' }}>
              Verify Admission Letter
            </Link>
            <span>|</span>
            <span>Compliant with Kenya Data Protection Act 2019</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
