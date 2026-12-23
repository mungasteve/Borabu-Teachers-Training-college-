'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { DEFAULT_FAQS, FAQ_CATEGORIES, type FaqEntry } from '@/lib/siteContentTypes';

const CATEGORIES = [{ key: 'all', label: 'All Questions' }, ...FAQ_CATEGORIES];

export default function FAQsPage() {
  const [faqs, setFaqs] = useState<FaqEntry[]>(DEFAULT_FAQS);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(DEFAULT_FAQS[0]?.id ?? null);

  useEffect(() => {
    fetch('/api/site-content?section=faqs_list', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (Array.isArray(json?.data) && json.data.length > 0) {
          setFaqs(json.data);
          setExpandedId(json.data[0].id);
        }
      })
      .catch(() => {
        // Keep default FAQs on offline fallback
      });
  }, []);

  const filteredFaqs = useMemo(() => {
    return faqs.filter((faq) => {
      const matchesCategory = selectedCategory === 'all' || faq.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        q === '' ||
        faq.question.toLowerCase().includes(q) ||
        faq.answer.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [faqs, selectedCategory, searchQuery]);

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <main style={{ minHeight: '80vh', padding: '40px 0 80px 0', background: 'var(--bg-light, #f8fafc)' }}>
      <div className="container" style={{ maxWidth: '960px', margin: '0 auto', padding: '0 20px' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <span
            style={{
              fontSize: '12px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '1px',
              color: 'var(--accent-gold, #cda34f)',
              background: 'rgba(205, 163, 79, 0.1)',
              padding: '6px 14px',
              borderRadius: '20px',
              display: 'inline-block',
              marginBottom: '12px',
            }}
          >
            Admissions Knowledge Base
          </span>
          <h1
            style={{
              fontSize: '32px',
              fontWeight: '800',
              color: 'var(--primary-navy, #0b2545)',
              marginBottom: '12px',
              fontFamily: 'var(--font-heading, serif)',
            }}
          >
            Frequently Asked Questions
          </h1>
          <p style={{ fontSize: '16px', color: '#64748b', maxWidth: '640px', margin: '0 auto', lineHeight: '1.6' }}>
            Find immediate answers regarding entry requirements for DPTE/DECTE, fees structure, M-Pesa payments, and CBC teacher training upgrades.
          </p>
        </div>

        {/* Search Bar */}
        <div style={{ marginBottom: '30px' }}>
          <div
            style={{
              position: 'relative',
              background: '#ffffff',
              borderRadius: '12px',
              boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
              border: '1px solid rgba(0,0,0,0.08)',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <span style={{ padding: '0 16px', fontSize: '18px', color: '#94a3b8' }}>🔍</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by keyword (e.g. DPTE grade, fees, M-Pesa, hostel, upgrade)..."
              style={{
                width: '100%',
                padding: '16px 16px 16px 0',
                border: 'none',
                outline: 'none',
                fontSize: '15px',
                borderRadius: '12px',
              }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  padding: '0 16px',
                  cursor: 'pointer',
                  fontSize: '16px',
                }}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Category Filters */}
        <div
          style={{
            display: 'flex',
            gap: '8px',
            flexWrap: 'wrap',
            marginBottom: '32px',
            justifyContent: 'center',
          }}
        >
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat.key;
            return (
              <button
                key={cat.key}
                onClick={() => setSelectedCategory(cat.key)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '20px',
                  fontSize: '13px',
                  fontWeight: '600',
                  border: '1px solid',
                  borderColor: isActive ? 'var(--primary-navy, #0b2545)' : 'rgba(0,0,0,0.1)',
                  background: isActive ? 'var(--primary-navy, #0b2545)' : '#ffffff',
                  color: isActive ? '#ffffff' : 'var(--primary-navy, #0b2545)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* FAQ Accordion List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '48px' }}>
          {filteredFaqs.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '48px 24px',
                background: '#ffffff',
                borderRadius: '12px',
                border: '1px dashed #cbd5e1',
              }}
            >
              <p style={{ fontSize: '16px', fontWeight: '600', color: '#334155', marginBottom: '8px' }}>
                No questions matched your search: &ldquo;{searchQuery}&rdquo;
              </p>
              <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '16px' }}>
                Try different keywords or contact the Admissions Desk directly.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="btn btn-secondary"
                style={{ fontSize: '13px', padding: '8px 16px' }}
              >
                Reset Search Filters
              </button>
            </div>
          ) : (
            filteredFaqs.map((faq) => {
              const isExpanded = expandedId === faq.id;
              return (
                <div
                  key={faq.id}
                  style={{
                    background: '#ffffff',
                    borderRadius: '10px',
                    border: isExpanded ? '1px solid var(--accent-gold, #cda34f)' : '1px solid rgba(0,0,0,0.08)',
                    boxShadow: isExpanded ? '0 4px 16px rgba(11, 37, 69, 0.08)' : '0 2px 6px rgba(0,0,0,0.02)',
                    overflow: 'hidden',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <button
                    onClick={() => toggleExpand(faq.id)}
                    style={{
                      width: '100%',
                      padding: '18px 20px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: 'none',
                      border: 'none',
                      textAlign: 'left',
                      cursor: 'pointer',
                      color: isExpanded ? 'var(--primary-navy, #0b2545)' : '#1e293b',
                      fontWeight: '700',
                      fontSize: '15px',
                      gap: '16px',
                    }}
                  >
                    <span>{faq.question}</span>
                    <span
                      style={{
                        fontSize: '18px',
                        transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s ease',
                        color: 'var(--accent-gold, #cda34f)',
                      }}
                    >
                      ▼
                    </span>
                  </button>

                  {isExpanded && (
                    <div
                      style={{
                        padding: '14px 20px 20px 20px',
                        fontSize: '14px',
                        lineHeight: '1.6',
                        color: '#475569',
                        borderTop: '1px solid rgba(0,0,0,0.04)',
                      }}
                    >
                      <p>{faq.answer}</p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* CTA Banner */}
        <div
          style={{
            background: 'linear-gradient(135deg, #0b2545 0%, #134074 100%)',
            color: '#ffffff',
            borderRadius: '16px',
            padding: '36px',
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '24px',
            border: '2px solid rgba(205, 163, 79, 0.4)',
          }}
        >
          <div style={{ maxWidth: '540px' }}>
            <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '8px', color: '#ffffff' }}>
              Ready to begin your teaching journey?
            </h3>
            <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.85)', lineHeight: '1.5' }}>
              Submit your direct application online today or contact our dedicated admissions desk for personalized guidance on qualifications and intake schedules.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <Link
              href="/register"
              className="btn btn-primary"
              style={{
                background: 'var(--accent-gold, #cda34f)',
                color: '#0b2545',
                fontWeight: '700',
                padding: '12px 24px',
              }}
            >
              Apply for Admission
            </Link>
            <Link
              href="/contact"
              className="btn btn-secondary"
              style={{
                background: 'rgba(255,255,255,0.15)',
                color: '#ffffff',
                borderColor: 'rgba(255,255,255,0.3)',
                padding: '12px 20px',
              }}
            >
              Contact Desk
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
