import { createContext, useContext, useEffect, useState } from 'react';
import { readStorage, writeStorage } from '../utils/storage';
import { useWeather } from './WeatherContext';

const ShellContext = createContext(null);
const PREFS_KEY = 'atmos_ui_preferences_v1';

const DEFAULT_PREFS = {
  theme: 'dark',
  unit: 'C',
  moodOverride: 'auto',
  sidebarCollapsed: false,
};

/**
 * UI Shell State Provider with localStorage preference persistence:
 * - Dark/Light theme ('dark' obsidian vs 'light' limestone)
 * - Atmosphere mood ('auto' follows live weather condition, or manual override)
 * - Temperature unit ('C' / 'F')
 * - Search modal open/closed state & sidebar collapse state
 */
export function ShellProvider({ children }) {
  const { weather } = useWeather();
  const [prefs, setPrefs] = useState(() => ({
    ...DEFAULT_PREFS,
    ...readStorage(PREFS_KEY, DEFAULT_PREFS),
  }));
  const [searchOpen, setSearchOpen] = useState(false);

  const { theme, unit, moodOverride, sidebarCollapsed } = prefs;

  const effectiveMood =
    moodOverride === 'auto' ? weather?.mood || 'clear' : moodOverride;

  // Persist user preferences whenever they change
  useEffect(() => {
    writeStorage(PREFS_KEY, prefs);
  }, [prefs]);

  // Sync theme & active mood attributes onto <html> so CSS tokens react globally
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.mood = effectiveMood;
  }, [effectiveMood]);

  // Global keyboard shortcut: Ctrl+K / Cmd+K or "/" opens location search
  useEffect(() => {
    const handleKeyDown = (event) => {
      const targetTag = event.target?.tagName?.toLowerCase();
      const isTyping = targetTag === 'input' || targetTag === 'textarea';

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (!isTyping && event.key === '/') {
        event.preventDefault();
        setSearchOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const updatePref = (key, updater) => {
    setPrefs((prev) => ({
      ...prev,
      [key]: typeof updater === 'function' ? updater(prev[key]) : updater,
    }));
  };

  const value = {
    theme,
    toggleTheme: () =>
      updatePref('theme', (prev) => (prev === 'dark' ? 'light' : 'dark')),
    mood: effectiveMood,
    moodOverride,
    setMoodOverride: (nextMood) => updatePref('moodOverride', nextMood),
    unit,
    toggleUnit: () => updatePref('unit', (prev) => (prev === 'C' ? 'F' : 'C')),
    searchOpen,
    setSearchOpen,
    sidebarCollapsed,
    toggleSidebar: () =>
      updatePref('sidebarCollapsed', (prev) => !prev),
  };

  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}

export function useShell() {
  const ctx = useContext(ShellContext);
  if (!ctx) {
    throw new Error('useShell must be used inside a ShellProvider');
  }
  return ctx;
}
