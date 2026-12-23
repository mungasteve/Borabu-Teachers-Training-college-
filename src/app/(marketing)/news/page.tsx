import type { Metadata } from 'next';
import Link from 'next/link';
import { getSafeHref, listNews } from '@/lib/siteContent';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'News & Announcements',
  description:
    'Stay updated with the latest events, announcements, and key academic calendars at Borabu TTC.',
};

export default async function NewsPage() {
  const articles = await listNews({ includeUnpublished: false });

  return (
    <div className="container" style={{ padding: '60px 20px', maxWidth: '820px' }}>
      <header className="section-header">
        <span className="section-tag">Updates</span>
        <h1 className="section-title">College News &amp; Events</h1>
        <p className="section-desc">
          Get the latest information about administrative notices, academic results, and workshops.
        </p>
      </header>

      {articles.length === 0 ? (
        <div
          className="empty-state-panel"
          style={{ marginTop: '40px', padding: '44px 24px', textAlign: 'center' }}
        >
          <p style={{ color: 'var(--text-light)', margin: 0 }}>
            No published announcements at the moment. Please check back shortly.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '26px', marginTop: '40px' }}>
          {articles.map((art) => (
            <article
              key={art.id}
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-light)',
                borderRadius: 'var(--radius-lg)',
                padding: '28px',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: '11px',
                    background: 'var(--primary-light)',
                    color: 'var(--primary-blue)',
                    padding: '3px 9px',
                    borderRadius: '4px',
                    fontWeight: 700,
                  }}
                >
                  {art.category}
                </span>
                <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>{art.dateLabel}</span>
              </div>

              <h2 style={{ fontSize: '20px', marginBottom: '10px', color: 'var(--text-dark)' }}>
                {art.title}
              </h2>
              <p style={{ color: 'var(--text-main)', fontSize: '14.5px', marginBottom: art.body ? '10px' : '16px', lineHeight: 1.65 }}>
                {art.excerpt}
              </p>
              {art.body && (
                <p
                  style={{
                    color: 'var(--text-light)',
                    fontSize: '14px',
                    marginBottom: '16px',
                    lineHeight: 1.65,
                    whiteSpace: 'pre-line',
                  }}
                >
                  {art.body}
                </p>
              )}

              <Link
                href={getSafeHref(art.ctaHref, '/admissions')}
                style={{ color: 'var(--primary-blue)', fontSize: '14px', fontWeight: 600 }}
              >
                {art.ctaLabel || 'Learn More'} &rarr;
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
