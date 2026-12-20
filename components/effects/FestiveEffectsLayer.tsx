'use client';

import dynamic from 'next/dynamic';
import { useFestive } from '@/components/FestiveProvider';

const Snowfall = dynamic(
  () => import('@/components/effects/Snowfall').then((m) => m.Snowfall),
  { ssr: false }
);

export function FestiveEffectsLayer() {
  const { effectivePrefs } = useFestive();

  if (!effectivePrefs.snow) {
    return null;
  }

  return <Snowfall />;
}
