'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type ThemeName = 'santa' | 'black' | 'white';
export type SnowDensity = 'low' | 'medium' | 'high';

export interface FestivePrefs {
  version: 1;
  theme: ThemeName;
  snow: boolean;
  snowDensity: SnowDensity;
  lights: boolean;
  trees: boolean;
  stars: boolean;
  flyby: boolean;
  cursor: boolean;
  reduceMotion: boolean;
}

const STORAGE_KEY = 'santa-prefs';
const PREFS_VERSION = 1;

const SSR_DEFAULT_PREFS: FestivePrefs = {
  version: PREFS_VERSION,
  theme: 'santa',
  snow: true,
  snowDensity: 'low',
  lights: true,
  trees: true,
  stars: false,
  flyby: false,
  cursor: false,
  reduceMotion: false,
};

interface FestiveContextValue {
  prefs: FestivePrefs;
  effectivePrefs: FestivePrefs;
  setPrefs: React.Dispatch<React.SetStateAction<FestivePrefs>>;
  setTheme: (theme: ThemeName) => void;
  resetPrefs: () => void;
}

const FestiveContext = createContext<FestiveContextValue | null>(null);

function isValidTheme(val: unknown): val is ThemeName {
  return val === 'santa' || val === 'black' || val === 'white';
}

function isValidDensity(val: unknown): val is SnowDensity {
  return val === 'low' || val === 'medium' || val === 'high';
}

function getSystemDefaults(): FestivePrefs {
  const systemDark =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const systemReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const theme: ThemeName = systemDark ? 'black' : 'santa';
  return {
    version: PREFS_VERSION,
    theme,
    snow: !systemReduced,
    snowDensity: 'low',
    lights: !systemReduced,
    trees: !systemReduced,
    stars: systemReduced ? false : theme === 'black',
    flyby: false,
    cursor: false,
    reduceMotion: systemReduced,
  };
}

function parseStoredPrefs(raw: string, fallback: FestivePrefs): FestivePrefs {
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return fallback;
  }
  return {
    version: PREFS_VERSION,
    theme: isValidTheme(parsed.theme) ? parsed.theme : fallback.theme,
    snow: typeof parsed.snow === 'boolean' ? parsed.snow : fallback.snow,
    snowDensity: isValidDensity(parsed.snowDensity)
      ? parsed.snowDensity
      : fallback.snowDensity,
    lights: typeof parsed.lights === 'boolean' ? parsed.lights : fallback.lights,
    trees: typeof parsed.trees === 'boolean' ? parsed.trees : fallback.trees,
    stars: typeof parsed.stars === 'boolean' ? parsed.stars : fallback.stars,
    flyby: typeof parsed.flyby === 'boolean' ? parsed.flyby : fallback.flyby,
    cursor: typeof parsed.cursor === 'boolean' ? parsed.cursor : fallback.cursor,
    reduceMotion:
      typeof parsed.reduceMotion === 'boolean'
        ? parsed.reduceMotion
        : fallback.reduceMotion,
  };
}

export function FestiveProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<FestivePrefs>(SSR_DEFAULT_PREFS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const defaults = getSystemDefaults();
    let next = defaults;

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        next = parseStoredPrefs(raw, defaults);
      }
    } catch {
      // Ignore storage errors and keep session defaults.
    }

    setPrefs(next);
    document.documentElement.dataset.theme = next.theme;
    document.documentElement.dataset.santaCursor = next.cursor ? 'true' : 'false';
    setHydrated(true);
  }, []);

  const effectivePrefs = useMemo<FestivePrefs>(() => {
    if (!prefs.reduceMotion) return prefs;
    return {
      ...prefs,
      snow: false,
      lights: false,
      trees: false,
      stars: false,
      flyby: false,
      cursor: false,
    };
  }, [prefs]);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.dataset.theme = prefs.theme;
    document.documentElement.dataset.santaCursor = effectivePrefs.cursor
      ? 'true'
      : 'false';
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage write errors.
    }
  }, [prefs, effectivePrefs.cursor, hydrated]);

  const setTheme = useCallback((theme: ThemeName) => {
    setPrefs((prev) => ({
      ...prev,
      theme,
      stars: theme === 'black' ? true : prev.stars,
    }));
  }, []);

  const resetPrefs = useCallback(() => {
    const defaults = getSystemDefaults();
    setPrefs(defaults);
  }, []);

  return (
    <FestiveContext.Provider
      value={{ prefs, effectivePrefs, setPrefs, setTheme, resetPrefs }}
    >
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
