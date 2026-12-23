'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  FileSpreadsheet,
  Newspaper,
  Building2,
  Users,
  Images,
  HelpCircle,
  BookOpen,
  Megaphone,
} from 'lucide-react';
import type { PublicSiteContent } from '@/lib/siteContentTypes';
import FeeStructureEditor from '@/components/admin/cms/FeeStructureEditor';
import NewsManager from '@/components/admin/cms/NewsManager';
import CollegeProfileEditor from '@/components/admin/cms/CollegeProfileEditor';
import LeadershipEditor from '@/components/admin/cms/LeadershipEditor';
import GalleryEditor from '@/components/admin/cms/GalleryEditor';
import FaqsEditor from '@/components/admin/cms/FaqsEditor';

type TabKey = 'fees' | 'news' | 'profile' | 'leadership' | 'gallery' | 'faqs';

const TABS: Array<{ key: TabKey; label: string; icon: typeof FileSpreadsheet }> = [
  { key: 'fees', label: 'Fee Structure', icon: FileSpreadsheet },
  { key: 'news', label: 'News & Events', icon: Newspaper },
  { key: 'profile', label: 'Contact, Bank & About', icon: Building2 },
  { key: 'leadership', label: 'Leadership & Staff', icon: Users },
  { key: 'gallery', label: 'Gallery Photos', icon: Images },
  { key: 'faqs', label: 'FAQs', icon: HelpCircle },
];

export default function AdminContentPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('fees');
  const [content, setContent] = useState<PublicSiteContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadContent = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/site-content', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not load site content.');
      }
      setContent(data as PublicSiteContent);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load editable content.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '14px',
          marginBottom: '20px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '26px', color: 'var(--primary-navy)', marginBottom: '4px' }}>
            Website Content Manager
          </h1>
          <p style={{ fontSize: '14px', color: 'var(--text-light)', margin: 0 }}>
            Update fee structures, news announcements, contact &amp; bank details, leadership portraits, gallery photos, and FAQs in one place.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Link href="/admin/rules" className="btn btn-secondary nav-compact-btn">
            <BookOpen size={14} />
            <span>Courses &amp; Entry Rules</span>
          </Link>
          <Link href="/admin/tenders" className="btn btn-secondary nav-compact-btn">
            <Megaphone size={14} />
            <span>Tender Notices</span>
          </Link>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          flexWrap: 'wrap',
          marginBottom: '20px',
          background: 'var(--bg-card)',
          padding: '10px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-light)',
        }}
        role="tablist"
        aria-label="Content editor sections"
      >
        {TABS.map(({ key, label, icon: Icon }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(key)}
              className={`btn nav-compact-btn ${isActive ? 'btn-primary' : 'btn-secondary'}`}
              style={{
                borderColor: isActive ? undefined : 'transparent',
              }}
            >
              <Icon size={15} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="alert alert-danger" style={{ marginBottom: '16px' }}>
          {error}
        </div>
      )}

      {loading || !content ? (
        <div className="card" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-light)' }}>
          Loading editable website sections...
        </div>
      ) : (
        <>
          {activeTab === 'fees' && (
            <FeeStructureEditor
              initialData={content.feeStructure}
              onSaved={(feeStructure) => setContent({ ...content, feeStructure })}
            />
          )}
          {activeTab === 'news' && <NewsManager />}
          {activeTab === 'profile' && (
            <CollegeProfileEditor
              initialData={content.collegeProfile}
              onSaved={(collegeProfile) => setContent({ ...content, collegeProfile })}
            />
          )}
          {activeTab === 'leadership' && (
            <LeadershipEditor
              initialData={content.leadership}
              onSaved={(leadership) => setContent({ ...content, leadership })}
            />
          )}
          {activeTab === 'gallery' && (
            <GalleryEditor
              initialData={content.gallery}
              onSaved={(gallery) => setContent({ ...content, gallery })}
            />
          )}
          {activeTab === 'faqs' && (
            <FaqsEditor
              initialData={content.faqs}
              onSaved={(faqs) => setContent({ ...content, faqs })}
            />
          )}
        </>
      )}
    </div>
  );
}
