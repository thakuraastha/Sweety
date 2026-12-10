import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const STORAGE_KEY = 'sweety.theme';

// Default value lets components render in tests without a provider.
const ThemeContext = createContext({ theme: 'dark', toggleTheme: () => {} });

// The initial theme is set on <html data-theme> by a small script in index.html
// (before React loads), so the page never flashes the wrong theme.
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'dark');

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      localStorage.setItem(STORAGE_KEY, next);
      return next;
    });
  }, []);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
