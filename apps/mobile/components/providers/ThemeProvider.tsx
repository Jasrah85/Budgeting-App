import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Appearance } from 'react-native';

type ThemeMode = 'light' | 'dark';

type ThemeColors = {
  page: string;
  surface: string;
  elevated: string;
  border: string;
  text: string;
  mutedText: string;
  section: string;
  accent: string;
  chip: string;
  activeSurface: string;
  danger: string;
};

type ThemeContextValue = {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
};

const lightColors: ThemeColors = {
  page: '#f9fafb',
  surface: '#ffffff',
  elevated: '#ffffff',
  border: '#e5e7eb',
  text: '#111827',
  mutedText: '#374151',
  section: '#152238',
  accent: '#1f7a73',
  chip: '#d0f2f0',
  activeSurface: '#eef1f7',
  danger: '#ef4444',
};

const darkColors: ThemeColors = {
  page: '#090f14',
  surface: '#111827',
  elevated: '#152238',
  border: '#334155',
  text: '#f9fafb',
  mutedText: '#d1d5db',
  section: '#71d8d1',
  accent: '#71d8d1',
  chip: '#145c57',
  activeSurface: '#1B2B4B',
  danger: '#f87171',
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    return Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
  });

  const setMode = (nextMode: ThemeMode) => {
    setModeState(nextMode);
  };

  useEffect(() => {
    Appearance.setColorScheme(mode);
  }, [mode]);

  const value = useMemo<ThemeContextValue>(() => {
    const isDark = mode === 'dark';
    return {
      mode,
      isDark,
      colors: isDark ? darkColors : lightColors,
      setMode,
      toggleMode: () => setModeState((current) => (current === 'dark' ? 'light' : 'dark')),
    };
  }, [mode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemePreference() {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useThemePreference must be used inside ThemeProvider');
  }
  return value;
}
