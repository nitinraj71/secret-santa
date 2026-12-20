'use client';

import { useEffect, useRef, useState } from 'react';
import {
  useFestive,
  type SnowDensity,
  type ThemeName,
} from '@/components/FestiveProvider';

const THEMES: { id: ThemeName; label: string; swatchBg: string; swatchAccent: string }[] = [
  { id: 'santa', label: 'Santa', swatchBg: '#fdf8f2', swatchAccent: '#9b1c1c' },
  { id: 'black', label: 'Black', swatchBg: '#0b0f0e', swatchAccent: '#fbbf24' },
  { id: 'white', label: 'White', swatchBg: '#f0f6fc', swatchAccent: '#0369a1' },
];

const DENSITY_STEPS: SnowDensity[] = ['low', 'medium', 'high'];
const DENSITY_LABELS: Record<SnowDensity, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

function SwitchRow({
  label,
  checked,
  disabled,
  onToggle,
  note,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
  note?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5">
      <div>
        <span className="text-sm font-medium text-text">{label}</span>
        {note && <p className="text-xs text-text-muted">{note}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={onToggle}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:opacity-50 ${
          checked ? 'bg-primary' : 'bg-surface-muted'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full transition-transform ${
            checked
              ? 'translate-x-5 bg-primary-contrast'
              : 'translate-x-1 bg-text-muted'
          }`}
        />
      </button>
    </div>
  );
}

export function FestiveSettings() {
  const { prefs, effectivePrefs, setPrefs, setTheme, resetPrefs } = useFestive();
  const [open, setOpen] = useState(false);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const panel = panelRef.current;
    if (panel) {
      const focusables = panel.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      focusables[0]?.focus();
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }

      if (e.key === 'Tab' && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    function handleMouseDown(e: MouseEvent) {
      const target = e.target as Node | null;
      if (
        panelRef.current &&
        !panelRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleMouseDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, [open]);

  function togglePref(
    key: 'snow' | 'lights' | 'trees' | 'stars' | 'flyby' | 'cursor' | 'reduceMotion'
  ) {
    setPrefs((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }

  const densityIndex = DENSITY_STEPS.indexOf(prefs.snowDensity);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls="festive-settings-panel"
        aria-label="Festive Settings"
        onClick={() => setOpen((v) => !v)}
        style={{
          bottom: 'max(1rem, env(safe-area-inset-bottom))',
          right: 'max(1rem, env(safe-area-inset-right))',
        }}
        className="fixed z-40 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border bg-primary px-4 py-2.5 text-xs font-semibold text-primary-contrast shadow-lg transition hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-4 w-4 fill-none stroke-current"
          strokeWidth={2}
        >
          <path d="M12 2v20M4.93 4.93l14.14 14.14M2 12h20M4.93 19.07L19.07 4.93" />
        </svg>
        <span>Festive Settings</span>
      </button>

      {open && (
        <div
          ref={panelRef}
          id="festive-settings-panel"
          role="dialog"
          aria-modal="true"
          aria-label="Festive Settings"
          className="fixed z-50 border border-border bg-surface p-5 text-text shadow-2xl max-[479px]:inset-x-0 max-[479px]:bottom-0 max-[479px]:max-h-[85vh] max-[479px]:overflow-y-auto max-[479px]:rounded-t-2xl min-[480px]:right-4 min-[480px]:bottom-16 min-[480px]:w-80 min-[480px]:rounded-xl"
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="font-display text-xl font-bold text-text">Festive Settings</h2>
            <button
              type="button"
              aria-label="Close Festive Settings"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              className="rounded-md border border-border bg-surface-muted px-2.5 py-1 text-xs font-medium text-text hover:opacity-90 focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              Close
            </button>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                Theme
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {THEMES.map((t) => {
                  const active = prefs.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTheme(t.id)}
                      className={`flex flex-col items-center gap-1.5 rounded-lg border p-2 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${
                        active
                          ? 'border-primary bg-surface-muted text-text ring-2 ring-focus-ring'
                          : 'border-border bg-surface text-text-muted hover:text-text'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="flex h-6 w-6 items-center justify-center rounded-full border border-border"
                        style={{ backgroundColor: t.swatchBg }}
                      >
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: t.swatchAccent }}
                        />
                      </span>
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="divide-y divide-border/40 border-t border-border pt-2">
              <SwitchRow
                label="Snowfall"
                checked={effectivePrefs.snow}
                disabled={prefs.reduceMotion}
                onToggle={() => togglePref('snow')}
              />

              <div className="py-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="snow-density" className="font-medium text-text">
                    Snow density
                  </label>
                  <span className="text-text-muted">
                    {DENSITY_LABELS[prefs.snowDensity]}
                  </span>
                </div>
                <input
                  id="snow-density"
                  type="range"
                  min={0}
                  max={2}
                  step={1}
                  disabled={!effectivePrefs.snow}
                  value={densityIndex < 0 ? 0 : densityIndex}
                  onChange={(e) => {
                    const nextDensity = DENSITY_STEPS[Number(e.target.value)] ?? 'low';
                    setPrefs((prev) => ({ ...prev, snowDensity: nextDensity }));
                  }}
                  className="mt-1 w-full accent-primary disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-focus-ring"
                />
              </div>

              <SwitchRow
                label="Lights"
                checked={effectivePrefs.lights}
                disabled={prefs.reduceMotion}
                onToggle={() => togglePref('lights')}
              />
              <SwitchRow
                label="Trees"
                checked={effectivePrefs.trees}
                disabled={prefs.reduceMotion}
                onToggle={() => togglePref('trees')}
              />
              <SwitchRow
                label="Stars"
                checked={effectivePrefs.stars}
                disabled={prefs.reduceMotion}
                onToggle={() => togglePref('stars')}
              />
              <SwitchRow
                label="Santa flyby"
                checked={effectivePrefs.flyby}
                disabled={prefs.reduceMotion}
                onToggle={() => togglePref('flyby')}
              />
              <SwitchRow
                label="Santa cursor"
                checked={effectivePrefs.cursor}
                disabled={prefs.reduceMotion}
                onToggle={() => togglePref('cursor')}
                note="Only on devices with a mouse."
              />
              <SwitchRow
                label="Reduce motion"
                checked={prefs.reduceMotion}
                onToggle={() => togglePref('reduceMotion')}
              />
            </div>

            <div className="border-t border-border pt-3">
              <button
                type="button"
                onClick={resetPrefs}
                className="w-full rounded-md border border-border bg-surface-muted px-3 py-2 text-xs font-medium text-text hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
              >
                Reset to defaults
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
