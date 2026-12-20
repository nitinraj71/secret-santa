'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useFestive } from '@/components/FestiveProvider';

const Snowfall = dynamic(
  () => import('@/components/effects/Snowfall').then((m) => m.Snowfall)
);

const ChristmasLights = dynamic(
  () =>
    import('@/components/effects/ChristmasLights').then(
      (m) => m.ChristmasLights
    )
);

const Stars = dynamic(
  () => import('@/components/effects/Stars').then((m) => m.Stars)
);

const SantaFlyby = dynamic(
  () => import('@/components/effects/SantaFlyby').then((m) => m.SantaFlyby)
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
      {effectivePrefs.stars && <Stars />}
      {effectivePrefs.snow && <Snowfall />}
      {effectivePrefs.lights && <ChristmasLights />}
      {effectivePrefs.flyby && <SantaFlyby />}
    </>
  );
}
