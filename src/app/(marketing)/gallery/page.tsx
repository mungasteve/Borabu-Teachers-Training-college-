import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { COLLEGE_INFO } from '@/lib/collegeInfo';
import libraryImg from '@/assets/images/college_library_interior_1793627511948.jpg';
import ictLabImg from '@/assets/images/ict_computer_lab_1793627515818.jpg';
import scienceLabImg from '@/assets/images/science_lab_session_1793627515726.jpg';
import sportsGroundsImg from '@/assets/images/campus_sports_grounds_1793627516788.jpg';
import graduationImg from '@/assets/images/college_graduation_ceremony_1793627517314.jpg';
import microTeachingImg from '@/assets/images/micro_teaching_classroom_1793627515224.jpg';

export const metadata: Metadata = {
  title: 'Campus Life & Gallery',
  description:
    'Explore photographs of Borabu Teachers Training College campus grounds, main gate, classrooms, laboratories, library, sports facilities, and graduation ceremonies in Nyamira County.',
};

export default function GalleryPage() {
  const items = [
    {
      title: 'Main Academic Block & College Bus',
      desc: 'Actual campus photograph showing the multi-storey academic building, ongoing campus expansion wing, compound, and Borabu Teachers’ College bus.',
      category: 'Actual Campus',
      image: COLLEGE_INFO.officialPhotos.campusCompound,
    },
    {
      title: 'Main Entrance Gate & Perimeter Wall',
      desc: 'Actual photograph of the Borabu Teachers Training College entrance gate and secure stone perimeter wall along the main access road.',
      category: 'Actual Campus',
      image: COLLEGE_INFO.officialPhotos.mainGate,
    },
    {
      title: 'Micro-Teaching Seminar Rooms',
      desc: 'Collaborative teaching clinics where student-teachers refine classroom delivery and peer-reviewed lesson plans. (Additional official classroom photos to be added upon resumption.)',
      category: 'Classrooms & Pedagogy',
      image: microTeachingImg,
    },
    {
      title: 'Modern Library & Resource Center',
      desc: 'Teacher-education reference volumes, KICD curriculum designs, and quiet study halls for trainees.',
      category: 'Academic Facility',
      image: libraryImg,
    },
    {
      title: 'ICT & Computer Literacy Lab',
      desc: 'Desktop workstations for digital pedagogy, instructional media design, and online assessments.',
      category: 'Digital Learning',
      image: ictLabImg,
    },
    {
      title: 'DPTE Integrated Science Laboratory',
      desc: 'Hands-on laboratory benches with optical microscopes and apparatus for practical science instruction.',
      category: 'Academics',
      image: scienceLabImg,
    },
    {
      title: 'Athletics Track & Sports Grounds',
      desc: 'Outdoor sports pitches supporting KTTCA athletics, football, hockey, volleyball, and netball.',
      category: 'Student Life',
      image: sportsGroundsImg,
    },
    {
      title: 'Annual Congregation & Graduation',
      desc: 'Celebrating accredited Diploma and Certificate educators entering national classroom service. (Additional official graduation photos to be updated upon resumption.)',
      category: 'Graduation',
      image: graduationImg,
    },
  ];

  return (
    <div className="container page-shell">
      <header className="section-header">
        <span className="section-tag">Campus Life &amp; Facilities</span>
        <h1 className="section-title">Explore Borabu TTC Campus</h1>
        <p className="section-desc">
          View photographs of our main campus in Nyamira County alongside classroom, laboratory,
          sports, and graduation highlights. Additional official classroom and graduation event
          photos will be added as supplied by the college.
        </p>
      </header>

      <div
        className="card-grid"
        style={{
          gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
          gap: '24px',
          marginTop: '36px',
        }}
      >
        {items.map((item) => (
          <article key={item.title} className="gallery-card card">
            <div className="gallery-card-media">
              <Image
                src={item.image}
                alt={item.title}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                style={{ objectFit: 'cover' }}
              />
            </div>
            <div className="gallery-card-body">
              <span className="gallery-card-kicker">{item.category}</span>
              <h2 style={{ fontSize: '19px', marginBottom: '8px', color: 'var(--text-dark)' }}>
                {item.title}
              </h2>
              <p style={{ color: 'var(--text-light)', fontSize: '14px', lineHeight: 1.6, margin: 0 }}>
                {item.desc}
              </p>
            </div>
          </article>
        ))}
      </div>

      <div style={{ textAlign: 'center', marginTop: '48px' }}>
        <Link href="/register" className="btn btn-primary hero-cta-btn">
          <span>Apply to Join Our Next Intake</span>
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
