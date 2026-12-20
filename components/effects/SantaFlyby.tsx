'use client';

import { useEffect, useRef, useState } from 'react';

interface PassState {
  id: number;
  direction: 'ltr' | 'rtl';
  topPercent: number;
  durationMs: number;
}

function randomBetween(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function SantaFlyby() {
  const [pass, setPass] = useState<PassState | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextDirRef = useRef<'ltr' | 'rtl'>('ltr');
  const passIdRef = useRef(0);

  useEffect(() => {
    let active = true;

    function clearTimer() {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    }

    function scheduleNext(delayMs: number) {
      clearTimer();
      if (!active || document.visibilityState === 'hidden') return;

      timerRef.current = setTimeout(() => {
        if (!active || document.visibilityState === 'hidden') return;

        // Skip if Festive Settings panel is currently open.
        if (document.getElementById('festive-settings-panel')) {
          scheduleNext(randomBetween(25000, 60000));
          return;
        }

        const direction = nextDirRef.current;
        nextDirRef.current = direction === 'ltr' ? 'rtl' : 'ltr';
        const durationMs = randomBetween(10000, 14000);
        const topPercent = randomBetween(6, 32);
        passIdRef.current += 1;

        setPass({
          id: passIdRef.current,
          direction,
          topPercent,
          durationMs,
        });

        timerRef.current = setTimeout(() => {
          if (!active) return;
          setPass(null);
          scheduleNext(randomBetween(25000, 60000));
        }, durationMs);
      }, delayMs);
    }

    function handleVisibility() {
      if (document.visibilityState === 'hidden') {
        clearTimer();
        setPass(null);
      } else {
        scheduleNext(8000);
      }
    }

    scheduleNext(8000);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      clearTimer();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  if (!pass) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[15] overflow-hidden"
    >
      <div
        key={pass.id}
        style={{
          top: `${pass.topPercent}%`,
          animation: `${
            pass.direction === 'ltr' ? 'santa-fly-ltr' : 'santa-fly-rtl'
          } ${pass.durationMs}ms linear forwards`,
        }}
        className="absolute left-0"
      >
        <div className="santa-bob">
          <svg
            viewBox="0 0 180 56"
            className="h-12 w-40 drop-shadow-sm"
            style={{
              transform: pass.direction === 'rtl' ? 'scaleX(-1)' : undefined,
            }}
            aria-hidden="true"
          >
            {/* Reins */}
            <line
              x1="72"
              y1="30"
              x2="132"
              y2="24"
              stroke="#d97706"
              strokeWidth="1.5"
            />
            {/* Sleigh runner */}
            <path
              d="M12 46 Q20 50 68 46 Q76 45 78 40"
              fill="none"
              stroke="#d97706"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Sleigh body */}
            <path
              d="M18 30 L64 30 L72 42 L20 42 Z"
              fill="#b91c1c"
              stroke="#7f1d1d"
              strokeWidth="1.5"
            />
            {/* Santa hat & head */}
            <circle cx="38" cy="24" r="5" fill="#fde68a" />
            <path d="M32 21 L38 12 L44 21 Z" fill="#dc2626" />
            <circle cx="38" cy="12" r="2" fill="#ffffff" />
            {/* Gift sack */}
            <circle cx="24" cy="25" r="6" fill="#166534" />
            {/* Reindeer 1 (back) */}
            <ellipse cx="116" cy="30" rx="11" ry="6" fill="#78350f" />
            <circle cx="127" cy="23" r="4.5" fill="#78350f" />
            <path d="M126 19 L123 13 M128 19 L131 13" stroke="#d97706" strokeWidth="1.5" />
            <line x1="110" y1="35" x2="108" y2="44" stroke="#78350f" strokeWidth="2" />
            <line x1="122" y1="35" x2="125" y2="44" stroke="#78350f" strokeWidth="2" />
            {/* Reindeer 2 (lead, red nose) */}
            <ellipse cx="148" cy="28" rx="11" ry="6" fill="#92400e" />
            <circle cx="159" cy="21" r="4.5" fill="#92400e" />
            <circle cx="164" cy="21" r="2" fill="#dc2626" />
            <path d="M158 17 L155 11 M160 17 L163 11" stroke="#d97706" strokeWidth="1.5" />
            <line x1="142" y1="33" x2="140" y2="42" stroke="#92400e" strokeWidth="2" />
            <line x1="154" y1="33" x2="157" y2="42" stroke="#92400e" strokeWidth="2" />
          </svg>
        </div>
      </div>
    </div>
  );
}
