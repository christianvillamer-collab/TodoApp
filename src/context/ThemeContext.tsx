import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useColorScheme } from 'nativewind';
import { storage } from '../services/storage';

export type ThemeMode = 'light' | 'dark';

type ThemeValue = {
  mode: ThemeMode;
  isDark: boolean;
  toggleTheme: () => void;
  setMode: (mode: ThemeMode) => void;
};

const ThemeContext = createContext<ThemeValue | undefined>(undefined);

const THEME_STORAGE_KEY = 'todoapp.theme';

type Props = {
  children: ReactNode;
};

export function ThemeProvider({ children }: Props) {
  const { colorScheme, setColorScheme } = useColorScheme();
  const [hydrated, setHydrated] = useState(false);
  const didLoadPreference = useRef(false);
  const setColorSchemeRef = useRef(setColorScheme);

  useEffect(() => {
    if (didLoadPreference.current) return;
    didLoadPreference.current = true;

    let cancelled = false;
    storage
      .getItem(THEME_STORAGE_KEY)
      .then((stored) => {
        if (!cancelled && (stored === 'light' || stored === 'dark')) {
          setColorSchemeRef.current(stored);
        }
      })
      .catch(() => {
        // A missing/broken preference just keeps the default.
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

  const mode: ThemeMode = colorScheme === 'dark' ? 'dark' : 'light';

  useEffect(() => {
    if (!hydrated) return;

    storage.setItem(THEME_STORAGE_KEY, mode).catch(() => {
      // Persisting the theme is a nice-to-have; ignore storage failures.
    });
  }, [mode, hydrated]);

  const setMode = useCallback(
    (nextMode: ThemeMode) => {
      setColorScheme(nextMode);
    },
    [setColorScheme],
  );

  const toggleTheme = useCallback(() => {
    setColorScheme(mode === 'dark' ? 'light' : 'dark');
  }, [mode, setColorScheme]);

  const value = useMemo(
    () => ({ mode, isDark: mode === 'dark', toggleTheme, setMode }),
    [mode, toggleTheme, setMode],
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
