import { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Target, Eye, Award, ArrowRight, UserRound } from 'lucide-react';
import { COLLEGE_INFO } from '@/lib/collegeInfo';
import {
  getSafeHref,
  getSiteSection,
  type CollegeProfileContent,
  type LeadershipMember,
} from '@/lib/siteContent';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'About the College',
  description:
    'Learn about the history, vision, mission, pedagogical mandate, and administrative hierarchy of Borabu Teachers Training College (BTTC).',
};

export default async function AboutPage() {
  const [profile, leadership] = await Promise.all([
    getSiteSection<CollegeProfileContent>('college_profile'),
    getSiteSection<LeadershipMember[]>('leadership_directory'),
  ]);

  // Group leadership by tier while preserving insertion order
  const tierOrder: string[] = [];
  const grouped = new Map<string, LeadershipMember[]>();
  for (const member of leadership) {
    if (!grouped.has(member.tier)) {
      grouped.set(member.tier, []);
      tierOrder.push(member.tier);
    }
    grouped.get(member.tier)!.push(member);
  }

  return (
    <div className="container page-shell" style={{ maxWidth: '1180px' }}>
      <header className="section-header" style={{ marginBottom: '44px' }}>
        <span className="section-tag">Our History &amp; Mandate</span>
        <h1 className="section-title">About {profile.name}</h1>
        <p className="section-desc">
          A public teacher education institution preparing competent, ethical, and transformative
          educators equipped with Competency-Based Curriculum (CBC) mastery and classroom leadership.
        </p>
      </header>

      {/* History & Authentic Campus Photography Split */}
      <section className="about-split-grid card" style={{ padding: '32px', marginBottom: '44px' }}>
        <div style={{ lineHeight: 1.7 }}>
          <h2
            style={{
              fontSize: '24px',
              marginBottom: '16px',
              borderBottom: '1px solid var(--border-light)',
              paddingBottom: '10px',
              color: 'var(--primary-navy)',
            }}
          >
            College History &amp; Strategic Mandate
          </h2>
          <p style={{ color: 'var(--text-main)', fontSize: '15px', marginBottom: '14px' }}>
            {profile.historyParagraph1}
          </p>
          <p style={{ color: 'var(--text-main)', fontSize: '15px', marginBottom: '14px' }}>
            {profile.historyParagraph2}
          </p>
          <p style={{ color: 'var(--text-main)', fontSize: '15px' }}>
            Official Postal Address: <strong>{profile.postalAddress}</strong>.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="about-photo-frame">
            <Image
              src={COLLEGE_INFO.officialPhotos.campusCompound}
              alt="Borabu TTC main campus academic block and college bus"
              fill
              sizes="(max-width: 1080px) 100vw, 42vw"
              style={{ objectFit: 'cover' }}
            />
          </div>
          <div className="about-photo-frame">
            <Image
              src={COLLEGE_INFO.officialPhotos.mainGate}
              alt="Borabu TTC main entrance gate and perimeter wall"
              fill
              sizes="(max-width: 1080px) 100vw, 42vw"
              style={{ objectFit: 'cover' }}
            />
          </div>
        </div>
      </section>

      {/* Vision, Mission, Motto */}
      <section
        className="card-grid"
        style={{
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '24px',
          marginBottom: '52px',
        }}
      >
        <div className="card">
          <div className="card-icon" style={{ marginBottom: '16px' }}>
            <Target size={22} />
          </div>
          <h3 style={{ fontSize: '20px', marginBottom: '10px', color: 'var(--primary-navy)' }}>
            Our Mission
          </h3>
          <p style={{ color: 'var(--text-light)', fontSize: '14.5px', lineHeight: 1.6, margin: 0 }}>
            {profile.mission}
          </p>
        </div>

        <div className="card">
          <div className="card-icon" style={{ marginBottom: '16px' }}>
            <Eye size={22} />
          </div>
          <h3 style={{ fontSize: '20px', marginBottom: '10px', color: 'var(--primary-navy)' }}>
            Our Vision
          </h3>
          <p style={{ color: 'var(--text-light)', fontSize: '14.5px', lineHeight: 1.6, margin: 0 }}>
            {profile.vision}
          </p>
        </div>

        <div className="card">
          <div className="card-icon" style={{ marginBottom: '16px', color: 'var(--accent-gold-text)' }}>
            <Award size={22} />
          </div>
          <h3 style={{ fontSize: '20px', marginBottom: '10px', color: 'var(--primary-navy)' }}>
            College Motto
          </h3>
          <p
            style={{
              color: 'var(--text-dark)',
              fontSize: '15px',
              lineHeight: 1.6,
              fontStyle: 'italic',
              fontWeight: 600,
              marginBottom: '8px',
            }}
          >
            &ldquo;{profile.motto}&rdquo;
          </p>
          <p style={{ color: 'var(--text-light)', fontSize: '13.5px', margin: 0 }}>
            {profile.mottoSubtext}
          </p>
        </div>
      </section>

      {/* Administrative Hierarchy */}
      <section style={{ marginBottom: '52px' }}>
        <div style={{ marginBottom: '28px' }}>
          <span className="section-tag">Governance &amp; Administrative Hierarchy</span>
          <h2 style={{ fontSize: '28px', color: 'var(--primary-navy)', marginBottom: '8px' }}>
            College Administration Structure
          </h2>
          <p style={{ color: 'var(--text-light)', fontSize: '15px', maxWidth: '72ch' }}>
            Meet the governance and administrative offices supporting teaching, trainee welfare,
            procurement, and institutional management at {profile.shortName}.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {tierOrder.map((tier) => (
            <div key={tier}>
              <h3
                style={{
                  fontSize: '16px',
                  color: 'var(--primary-blue)',
                  marginBottom: '14px',
                  paddingBottom: '8px',
                  borderBottom: '1px solid var(--border-light)',
                  fontFamily: 'var(--font-sans)',
                  fontWeight: 700,
                }}
              >
                {tier}
              </h3>
              <div
                className="card-grid"
                style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}
              >
                {grouped.get(tier)!.map((role) => {
                  const safePhoto = role.photoUrl ? getSafeHref(role.photoUrl, '') : '';
                  return (
                    <div key={role.id} className="card hierarchy-card">
                      <div className="hierarchy-card-head">
                        <div
                          className="hierarchy-avatar"
                          aria-hidden={!safePhoto}
                          style={{ overflow: 'hidden', padding: 0 }}
                        >
                          {safePhoto ? (
                            <img
                              src={safePhoto}
                              alt={role.personName || role.office}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          ) : (
                            <UserRound size={24} />
                          )}
                        </div>
                        <div>
                          <h4 style={{ fontSize: '17px', margin: 0, color: 'var(--primary-navy)' }}>
                            {role.office}
                          </h4>
                          {role.personName ? (
                            <p style={{ margin: '2px 0 0', fontSize: '14px', fontWeight: 700, color: 'var(--text-dark)' }}>
                              {role.personName}
                            </p>
                          ) : (
                            <p className="hierarchy-pending-note">
                              {role.statusNote || 'Name & Portrait Pending Official Release'}
                            </p>
                          )}
                        </div>
                      </div>
                      <p
                        style={{
                          fontSize: '12.5px',
                          fontWeight: 600,
                          color: 'var(--primary-blue)',
                          marginBottom: '8px',
                        }}
                      >
                        {role.unit}
                      </p>
                      <p style={{ fontSize: '13.5px', color: 'var(--text-main)', lineHeight: 1.55, margin: 0 }}>
                        {role.bio}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Box */}
      <section
        className="dark-surface"
        style={{
          background: 'var(--primary-navy)',
          color: '#ffffff',
          padding: '44px 32px',
          borderRadius: 'var(--radius-lg)',
          textAlign: 'center',
        }}
      >
        <h2 style={{ fontSize: '28px', marginBottom: '12px', color: '#ffffff' }}>
          Work or Study With {profile.shortName}
        </h2>
        <p
          style={{
            color: 'rgba(255, 255, 255, 0.82)',
            maxWidth: '640px',
            margin: '0 auto 26px',
            fontSize: '15px',
          }}
        >
          Apply for our accredited teacher education programmes or view active procurement tender
          notices published by the college.
        </p>
        <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link
            href="/register"
            className="btn btn-accent"
            style={{
              background: 'var(--accent-on-dark)',
              borderColor: 'var(--accent-on-dark)',
              color: 'var(--accent-on-dark-fg)',
              padding: '12px 24px',
            }}
          >
            <span>Apply for Admission</span>
            <ArrowRight size={15} />
          </Link>
          <Link
            href="/tenders"
            className="btn btn-secondary"
            style={{ color: '#ffffff', borderColor: 'rgba(255, 255, 255, 0.4)', padding: '12px 22px' }}
          >
            View Tender Notices
          </Link>
        </div>
      </section>
    </div>
  );
}
