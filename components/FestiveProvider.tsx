'use client';

import { createContext, useContext, useEffect, useState } from 'react';

export type ThemeName = 'santa' | 'black' | 'white';

export interface FestivePrefs {
  theme: ThemeName;
  snow: boolean;
  snowDensity: number;
  lights: boolean;
  trees: boolean;
  stars: boolean;
  flyby: boolean;
  cursor: boolean;
  reduceMotion: boolean;
}

const STORAGE_KEY = 'santa-prefs';

const DEFAULT_PREFS: FestivePrefs = {
  theme: 'santa',
  snow: true,
  snowDensity: 35,
  lights: true,
  trees: true,
  stars: false,
  flyby: false,
  cursor: false,
  reduceMotion: false,
};

interface FestiveContextValue {
  prefs: FestivePrefs;
  setPrefs: React.Dispatch<React.SetStateAction<FestivePrefs>>;
  setTheme: (theme: ThemeName) => void;
}

const FestiveContext = createContext<FestiveContextValue | null>(null);

function isValidTheme(val: unknown): val is ThemeName {
  return val === 'santa' || val === 'black' || val === 'white';
}

export function FestiveProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<FestivePrefs>(DEFAULT_PREFS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const systemDark =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    const systemReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const initialTheme: ThemeName = systemDark ? 'black' : 'santa';
    let next: FestivePrefs = {
      ...DEFAULT_PREFS,
      theme: initialTheme,
      stars: initialTheme === 'black',
      reduceMotion: systemReduced,
      snow: !systemReduced,
      lights: !systemReduced,
      trees: !systemReduced,
    };

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<FestivePrefs>;
        if (parsed && typeof parsed === 'object') {
          next = {
            theme: isValidTheme(parsed.theme) ? parsed.theme : next.theme,
            snow: typeof parsed.snow === 'boolean' ? parsed.snow : next.snow,
            snowDensity:
              typeof parsed.snowDensity === 'number' &&
              parsed.snowDensity >= 10 &&
              parsed.snowDensity <= 100
                ? parsed.snowDensity
                : next.snowDensity,
            lights: typeof parsed.lights === 'boolean' ? parsed.lights : next.lights,
            trees: typeof parsed.trees === 'boolean' ? parsed.trees : next.trees,
            stars: typeof parsed.stars === 'boolean' ? parsed.stars : next.stars,
            flyby: typeof parsed.flyby === 'boolean' ? parsed.flyby : next.flyby,
            cursor: typeof parsed.cursor === 'boolean' ? parsed.cursor : next.cursor,
            reduceMotion:
              typeof parsed.reduceMotion === 'boolean'
                ? parsed.reduceMotion
                : next.reduceMotion,
          };
        }
      }
    } catch {
      // Ignore storage errors and keep defaults.
    }

    setPrefs(next);
    document.documentElement.dataset.theme = next.theme;
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.dataset.theme = prefs.theme;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage write errors.
    }
  }, [prefs, hydrated]);

  function setTheme(theme: ThemeName) {
    setPrefs((prev) => ({
      ...prev,
      theme,
      stars: theme === 'black' ? true : prev.stars,
    }));
  }

  return (
    <FestiveContext.Provider value={{ prefs, setPrefs, setTheme }}>
      {children}
    </FestiveContext.Provider>
  );
}

export function useFestive() {
  const ctx = useContext(FestiveContext);
  if (!ctx) {
    throw new Error('useFestive must be used within FestiveProvider');
  }
  return ctx;
}
