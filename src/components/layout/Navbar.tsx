'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, X, ArrowRight } from 'lucide-react';
import ContrastToggle from '../ContrastToggle';

interface User {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

export default function Navbar() {
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const dropdownRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    let isMounted = true;

    async function checkSession() {
      try {
        const res = await fetch('/api/auth/me', {
          cache: 'no-store',
          credentials: 'same-origin',
        });
        if (res.ok) {
          const data = await res.json();
          if (isMounted) setUser(data.user);
        } else {
          if (isMounted) setUser(null);
        }
      } catch {
        if (isMounted) setUser(null);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    checkSession();
    const handleAuthChange = () => checkSession();
    window.addEventListener('bttc-auth-change', handleAuthChange);

    return () => {
      isMounted = false;
      window.removeEventListener('bttc-auth-change', handleAuthChange);
    };
  }, [pathname]);

  // Close menus whenever route changes
  useEffect(() => {
    setMobileMenuOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  // Close desktop More dropdown on outside click or Escape
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMoreOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });
      if (res.ok) {
        setUser(null);
        window.dispatchEvent(new Event('bttc-auth-change'));
        window.location.assign('/');
      }
    } catch (err) {
      console.error('Failed to logout:', err);
    }
  };

  const isLinkActive = (path: string) => {
    if (path === '/') return pathname === '/' ? 'active' : '';
    return pathname === path || pathname.startsWith(`${path}/`) ? 'active' : '';
  };

  const primaryNavLinks = [
    { href: '/programmes', label: 'Programmes' },
    { href: '/admissions', label: 'Admissions' },
    { href: '/fees', label: 'Fees' },
    { href: '/tenders', label: 'Tenders' },
    { href: '/about', label: 'About' },
  ];

  const secondaryNavLinks = [
    { href: '/clearance', label: 'Student Clearance Form' },
    { href: '/gallery', label: 'Campus Gallery' },
    { href: '/news', label: 'News & Notices' },
    { href: '/faqs', label: 'Admissions FAQs' },
    { href: '/verify/check', label: 'Verify Letter' },
    { href: '/contact', label: 'Contact Us' },
  ];

  const allMobileLinks = [
    { href: '/', label: 'Home' },
    { href: '/programmes', label: 'Programmes' },
    { href: '/admissions', label: 'Admissions' },
    { href: '/fees', label: 'Fees Structure' },
    { href: '/tenders', label: 'Tenders & Procurement' },
    { href: '/clearance', label: 'Student Clearance Form' },
    { href: '/gallery', label: 'Campus Gallery' },
    { href: '/about', label: 'About the College' },
    { href: '/news', label: 'News & Notices' },
    { href: '/faqs', label: 'Admissions FAQs' },
    { href: '/verify/check', label: 'Verify Letter' },
    { href: '/contact', label: 'Contact Us' },
  ];

  const isMoreActive = secondaryNavLinks.some((item) => isLinkActive(item.href) === 'active');

  return (
    <header className="main-header" id="site-main-header">
      <div className="container nav-container">
        {/* Zone 1: Clean Single-Line Brand Wordmark */}
        <Link href="/" className="logo-link" id="nav-brand-logo">
          <div className="logo-icon">
            <img
              src="/images/bttc-badge.png?v=2"
              alt="Borabu Teachers Training College official badge"
              className="logo-badge-img"
            />
          </div>
          <span className="logo-title">Borabu TTC</span>
        </Link>

        {/* Zone 2: Concise Primary Navigation */}
        <nav className="desktop-nav" aria-label="Main Desktop Navigation">
          <ul className="nav-menu">
            {primaryNavLinks.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={`nav-link ${isLinkActive(item.href)}`}>
                  {item.label}
                </Link>
              </li>
            ))}

            {/* Secondary Institutional Pages Dropdown */}
            <li className="nav-dropdown" ref={dropdownRef}>
              <button
                type="button"
                className={`nav-link ${isMoreActive ? 'active' : ''}`}
                onClick={() => setMoreOpen((prev) => !prev)}
                aria-expanded={moreOpen}
                aria-haspopup="true"
              >
                <span>Resources</span>
                <ChevronDown
                  size={15}
                  className={`nav-chevron ${moreOpen ? 'open' : ''}`}
                />
              </button>

              {moreOpen && (
                <ul className="nav-dropdown-menu" role="menu">
                  {secondaryNavLinks.map((item) => (
                    <li key={item.href} role="none">
                      <Link
                        href={item.href}
                        role="menuitem"
                        className={`nav-dropdown-link ${isLinkActive(item.href)}`}
                        onClick={() => setMoreOpen(false)}
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          </ul>
        </nav>

        {/* Zone 3: Compact Utility & Single Primary CTA */}
        <div className="nav-cta desktop-cta">
          <ContrastToggle />
          {!loading && user ? (
            <>
              <Link
                href={user.role === 'applicant' ? '/dashboard' : '/admin'}
                className="btn btn-secondary nav-compact-btn"
                id="nav-user-dashboard-btn"
              >
                {user.role === 'applicant' ? 'Portal' : 'Admin'}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-danger nav-compact-btn"
                id="nav-user-logout-btn"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" prefetch={false} className="nav-signin-link" id="nav-login-btn">
                Sign In
              </Link>
              <Link href="/register" prefetch={false} className="btn btn-primary" id="nav-apply-btn">
                <span>Apply Online</span>
                <ArrowRight size={15} />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Hamburger & Contrast Button */}
        <div className="mobile-nav-toggle-wrap">
          <ContrastToggle />
          <button
            type="button"
            className="mobile-hamburger-btn"
            id="mobile-menu-toggle-button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="mobile-nav-drawer" id="mobile-navigation-drawer">
          <nav aria-label="Mobile Navigation">
            <ul className="mobile-nav-list">
              {allMobileLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`mobile-nav-link ${isLinkActive(item.href)}`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mobile-nav-actions">
              {user ? (
                <div className="mobile-action-stack">
                  <Link
                    href={user.role === 'applicant' ? '/dashboard' : '/admin'}
                    className="btn btn-secondary mobile-action-btn"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {user.role === 'applicant' ? 'Applicant Dashboard' : 'Admin Dashboard'}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleLogout();
                    }}
                    className="btn btn-danger mobile-action-btn"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="mobile-action-stack">
                  <Link
                    href="/login"
                    prefetch={false}
                    className="btn btn-secondary mobile-action-btn"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Applicant Login
                  </Link>
                  <Link
                    href="/register"
                    prefetch={false}
                    className="btn btn-primary mobile-action-btn"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Apply for Admission
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
