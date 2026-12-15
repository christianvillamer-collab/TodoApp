import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { storage } from '../services/storage';

export type ThemeMode = 'light' | 'dark';

export type ThemeColors = {
  background: string;
  surface: string;
  text: string;
  mutedText: string;
  border: string;
  inputBorder: string;
  primary: string;
  onPrimary: string;
  danger: string;
  dangerSurface: string;
  success: string;
  warningSurface: string;
  warningText: string;
};

const palettes: Record<ThemeMode, ThemeColors> = {
  light: {
    background: '#f6f7fb',
    surface: '#ffffff',
    text: '#111827',
    mutedText: '#6b7280',
    border: '#e5e7eb',
    inputBorder: '#d1d5db',
    primary: '#2563eb',
    onPrimary: '#ffffff',
    danger: '#dc2626',
    dangerSurface: '#fee2e2',
    success: '#16a34a',
    warningSurface: '#fef3c7',
    warningText: '#92400e',
  },
  dark: {
    background: '#0f172a',
    surface: '#1e293b',
    text: '#f8fafc',
    mutedText: '#cbd5e1',
    border: '#334155',
    inputBorder: '#475569',
    primary: '#3b82f6',
    onPrimary: '#ffffff',
    danger: '#f87171',
    dangerSurface: '#7f1d1d',
    success: '#22c55e',
    warningSurface: '#78350f',
    warningText: '#fde68a',
  },
};

type ThemeValue = {
  mode: ThemeMode;
  colors: ThemeColors;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeValue | undefined>(undefined);

const THEME_STORAGE_KEY = 'todoapp.theme';

type Props = {
  children: ReactNode;
};

export function ThemeProvider({ children }: Props) {
  const [mode, setMode] = useState<ThemeMode>('light');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    storage
      .getItem(THEME_STORAGE_KEY)
      .then((stored) => {
        if (!cancelled && (stored === 'light' || stored === 'dark')) {
          setMode(stored);
        }
      })
      .catch(() => {
        // A missing/broken preference just keeps the light default.
      })
      .finally(() => {
        if (!cancelled) {
          setHydrated(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    storage.setItem(THEME_STORAGE_KEY, mode).catch(() => {
      // Persisting the theme is a nice-to-have; ignore storage failures.
    });
  }, [mode, hydrated]);

  const toggleTheme = useCallback(() => {
    setMode((current) => (current === 'light' ? 'dark' : 'light'));
  }, []);

  const value = useMemo(
    () => ({ mode, colors: palettes[mode], setMode, toggleTheme }),
    [mode, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used inside ThemeProvider.');
  }
  return context;
}
