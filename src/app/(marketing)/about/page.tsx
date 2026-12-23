import { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Target, Eye, Award, ArrowRight, UserRound } from 'lucide-react';
import { COLLEGE_INFO } from '@/lib/collegeInfo';

export const metadata: Metadata = {
  title: 'About the College',
  description:
    'Learn about the history, vision, mission, pedagogical mandate, and administrative hierarchy of Borabu Teachers Training College (BTTC).',
};

const HIERARCHY_LEVELS = [
  {
    tier: 'Executive Governance',
    roles: [
      {
        office: 'Board of Governors (BoG)',
        nameStatus: 'Official Roster Updating',
        unit: 'Institutional Policy, Oversight & Strategic Direction',
        bio: 'Provides statutory governance oversight, approves college budgets and capital projects, and monitors academic and procurement compliance.',
      },
      {
        office: 'Office of the Chief Principal',
        nameStatus: 'Name & Portrait Pending Official Release',
        unit: 'Secretary to the Board of Governors & Accounting Officer',
        bio: 'Provides executive leadership, institutional accountability, procurement authorization, and primary liaison with the Ministry of Education and TSC.',
      },
    ],
  },
  {
    tier: 'Senior Management',
    roles: [
      {
        office: 'Deputy Principal (Academics)',
        nameStatus: 'Name & Portrait Pending Official Release',
        unit: 'Curriculum Implementation, Timetabling & KNEC Standards',
        bio: 'Supervises academic departments, micro-teaching clinics, continuous assessment moderation, and DPTE/DECTE/DSTE examination delivery.',
      },
      {
        office: 'Deputy Principal (Administration)',
        nameStatus: 'Name & Portrait Pending Official Release',
        unit: 'Operations, Human Resources & Campus Infrastructure',
        bio: 'Oversees support staff, campus security, boarding facilities, maintenance works, and physical asset stewardship.',
      },
      {
        office: 'College Registrar',
        nameStatus: 'Name & Portrait Pending Official Release',
        unit: 'Admissions, Student Records & Academic Clearance',
        bio: 'Coordinates online and KUCCPS admissions, credential verification, student registration, admission letters, and trainee clearance.',
      },
      {
        office: 'Finance Officer / Bursar',
        nameStatus: 'Name & Portrait Pending Official Release',
        unit: 'Accounts, Fee Receipting & Financial Reporting',
        bio: 'Manages tuition and boarding collections through Equity Bank and M-Pesa Paybill, prepares fee statements, and oversees supplier payments.',
      },
    ],
  },
  {
    tier: 'Academic, Welfare & Support Offices',
    roles: [
      {
        office: 'Procurement & Supply Chain Officer',
        nameStatus: 'Name & Portrait Pending Official Release',
        unit: 'Tendering, Pre-qualification & PPADA Compliance',
        bio: 'Publishes official tender advertisements, manages the Tender Box, coordinates evaluation committees, and maintains supplier registers.',
      },
      {
        office: 'Dean of Teaching Practicum',
        nameStatus: 'Name & Portrait Pending Official Release',
        unit: 'School Attachment & Supervision Panels',
        bio: 'Coordinates trainee teaching practice placements across partner schools, practicum assessment books, and field supervision.',
      },
      {
        office: 'Dean of Trainee Welfare',
        nameStatus: 'Name & Portrait Pending Official Release',
        unit: 'Hostels, Student Council, Sports & Guidance',
        bio: 'Oversees residential hostels, catering liaison, student council governance, KTTCA athletics, clubs, and trainee counseling.',
      },
      {
        office: 'Heads of Academic Departments (HoDs)',
        nameStatus: 'Full Directory Updating Upon Resumption',
        unit: 'Education, Languages, Sciences, Mathematics, ICT & Creative Arts',
        bio: 'Lead subject pedagogy, laboratory and curriculum resources, departmental clearance, and internal academic quality assurance.',
      },
    ],
  },
];

export default function AboutPage() {
  return (
    <div className="container page-shell" style={{ maxWidth: '1180px' }}>
      <header className="section-header" style={{ marginBottom: '44px' }}>
        <span className="section-tag">Our History &amp; Mandate</span>
        <h1 className="section-title">About Borabu Teachers Training College</h1>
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
            <strong>Borabu Teachers Training College (BTTC)</strong> is a public teacher education
            institution situated in Borabu Constituency, Nyamira County, Kenya. Registered under the
            Ministry of Education and aligned with the Teachers Service Commission (TSC) and the
            Kenya Institute of Curriculum Development (KICD), the college prepares qualified
            educators for primary and early childhood classrooms across Kenya.
          </p>
          <p style={{ color: 'var(--text-main)', fontSize: '15px', marginBottom: '14px' }}>
            BTTC implements Competency-Based Teacher Education (CBTE), offering the{' '}
            <strong>Diploma in Primary Teacher Education (DPTE)</strong>,{' '}
            <strong>Diploma in Early Childhood Teacher Education (DECTE)</strong>,{' '}
            <strong>DTE</strong>, Upgrade Diploma pathways for practicing P1 and ECDE teachers, and
            Special Needs Education programmes.
          </p>
          <p style={{ color: 'var(--text-main)', fontSize: '15px' }}>
            Official Postal Address: <strong>{COLLEGE_INFO.postalAddress}</strong>.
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
            To prepare competent, ethical, and resourceful teachers through practical pedagogical
            training, supervised school mentorship, educational inquiry, and community service.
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
            To be a premier national center of excellence in Teacher Education, Competency-Based
            Pedagogy, and Educational Leadership.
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
            &ldquo;Pedagogy, Integrity, and Excellence in Educational Leadership.&rdquo;
          </p>
          <p style={{ color: 'var(--text-light)', fontSize: '13.5px', margin: 0 }}>
            Nurturing head, heart, and hands to serve generations of Kenyan learners.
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
            Official full names and portraits for the Chief Principal, Deputy Principals, and
            administrative officers will be published directly into this hierarchy once submitted
            by the college administration upon resumption of term.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {HIERARCHY_LEVELS.map((group) => (
            <div key={group.tier}>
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
                {group.tier}
              </h3>
              <div
                className="card-grid"
                style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}
              >
                {group.roles.map((role) => (
                  <div key={role.office} className="card hierarchy-card">
                    <div className="hierarchy-card-head">
                      <div className="hierarchy-avatar" aria-hidden="true">
                        <UserRound size={24} />
                      </div>
                      <div>
                        <h4 style={{ fontSize: '17px', margin: 0, color: 'var(--primary-navy)' }}>
                          {role.office}
                        </h4>
                        <p className="hierarchy-pending-note">{role.nameStatus}</p>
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
                ))}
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
          Work or Study With Borabu TTC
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
              background: '#f3c669',
              borderColor: '#f3c669',
              color: '#101d2d',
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
