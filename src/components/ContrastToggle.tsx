'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

const THEME_STORAGE_KEY = 'bttc-theme';
const THEME_EVENT = 'bttc-theme-change';

function applyTheme(dark: boolean) {
  const mode = dark ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', mode);
  document.documentElement.style.colorScheme = mode;
  document.body.classList.toggle('theme-dark', dark);
  // Remove legacy white-on-white contrast class if present
  document.body.classList.remove('theme-contrast');
}

export default function ContrastToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const syncFromStorage = () => {
      try {
        const stored = localStorage.getItem(THEME_STORAGE_KEY);
        const dark = stored === 'dark';
        setIsDark(dark);
        applyTheme(dark);
      } catch {
        setIsDark(document.documentElement.getAttribute('data-theme') === 'dark');
      }
    };

    syncFromStorage();

    const handleThemeEvent = (event: Event) => {
      const custom = event as CustomEvent<{ dark: boolean }>;
      if (typeof custom.detail?.dark === 'boolean') {
        setIsDark(custom.detail.dark);
      } else {
        syncFromStorage();
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) {
        syncFromStorage();
      }
    };

    window.addEventListener(THEME_EVENT, handleThemeEvent);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(THEME_EVENT, handleThemeEvent);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    applyTheme(nextDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextDark ? 'dark' : 'light');
      localStorage.removeItem('contrast-mode');
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { dark: nextDark } }));
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-pressed={isDark}
      className={`contrast-toggle-btn ${isDark ? 'active' : ''}`}
      data-theme-state={isDark ? 'dark' : 'light'}
    >
      {isDark ? <Sun size={18} strokeWidth={2} /> : <Moon size={18} strokeWidth={2} />}
    </button>
  );
}
