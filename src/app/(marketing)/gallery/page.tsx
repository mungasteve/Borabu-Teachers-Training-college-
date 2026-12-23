import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getSafeHref, getSiteSection, type GalleryEntry } from '@/lib/siteContent';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Campus Life & Gallery',
  description:
    'Explore photographs of Borabu Teachers Training College campus grounds, main gate, classrooms, laboratories, library, sports facilities, and graduation ceremonies in Nyamira County.',
};

export default async function GalleryPage() {
  const items = await getSiteSection<GalleryEntry[]>('gallery_items');

  return (
    <div className="container page-shell">
      <header className="section-header">
        <span className="section-tag">Campus Life &amp; Facilities</span>
        <h1 className="section-title">Explore Borabu TTC Campus</h1>
        <p className="section-desc">
          View photographs of our main campus in Nyamira County alongside classroom, laboratory,
          sports, and graduation highlights.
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
          <article key={item.id} className="gallery-card card">
            <div className="gallery-card-media">
              <img
                src={getSafeHref(item.imageUrl, '/assets/aistudio/bttc_1_80ddfb3a.jpeg')}
                alt={item.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
            <div className="gallery-card-body">
              <span className="gallery-card-kicker">{item.category}</span>
              <h2 style={{ fontSize: '19px', marginBottom: '8px', color: 'var(--text-dark)' }}>
                {item.title}
              </h2>
              <p style={{ color: 'var(--text-light)', fontSize: '14px', lineHeight: 1.6, margin: 0 }}>
                {item.description}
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
