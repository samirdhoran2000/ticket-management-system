import { useState, useEffect, useCallback } from 'react';
import { LOCAL_STORAGE_KEYS, THEME_ACCENTS } from '../constants';

const VALID_ACCENTS = new Set(THEME_ACCENTS.map((a) => a.id));

export const useTheme = () => {
  const [theme, setTheme] = useState(() => {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEYS.THEME);
    if (stored === 'dark' || stored === 'light') return stored;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'dark';
  });

  const [accent, setAccent] = useState(() => {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEYS.THEME_ACCENT);
    return stored && VALID_ACCENTS.has(stored) ? stored : 'teal';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(LOCAL_STORAGE_KEYS.THEME, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', accent);
    localStorage.setItem(LOCAL_STORAGE_KEYS.THEME_ACCENT, accent);
  }, [accent]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return { theme, setTheme, toggleTheme, accent, setAccent };
};
