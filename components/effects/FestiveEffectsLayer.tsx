'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useFestive } from '@/components/FestiveProvider';

const Snowfall = dynamic(
  () => import('@/components/effects/Snowfall').then((m) => m.Snowfall),
  { ssr: false }
);

const ChristmasLights = dynamic(
  () =>
    import('@/components/effects/ChristmasLights').then(
      (m) => m.ChristmasLights
    ),
  { ssr: false }
);

export function FestiveEffectsLayer() {
  const { effectivePrefs } = useFestive();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  return (
    <>
      {effectivePrefs.snow && <Snowfall />}
      {effectivePrefs.lights && <ChristmasLights />}
    </>
  );
}
