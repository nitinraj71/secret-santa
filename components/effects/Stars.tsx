'use client';

interface StarPoint {
  id: number;
  left: string;
  top: string;
  size: number;
  desktopOnly: boolean;
}

// Deterministic positions so SSR and client match with zero window reads.
const STARS: StarPoint[] = Array.from({ length: 44 }, (_, i) => {
  const left = ((i * 23 + 7) % 96) + 2;
  const top = ((i * 37 + 11) % 92) + 4;
  const size = i % 3 === 0 ? 10 : i % 2 === 0 ? 7 : 5;
  return {
    id: i,
    left: `${left}%`,
    top: `${top}%`,
    size,
    desktopOnly: i % 2 === 1,
  };
});

export function Stars() {
  return (
    <div
      aria-hidden="true"
      style={{ opacity: 'var(--star-opacity)', color: 'var(--star-color)' }}
      className="pointer-events-none fixed inset-0 z-[1] overflow-hidden"
    >
      {STARS.map((star) => (
        <svg
          key={star.id}
          viewBox="0 0 24 24"
          style={{
            left: star.left,
            top: star.top,
            width: star.size,
            height: star.size,
          }}
          className={`festive-star absolute ${
            star.desktopOnly ? 'hidden sm:block' : 'block'
          }`}
        >
          <path
            fill="currentColor"
            d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z"
          />
        </svg>
      ))}
    </div>
  );
}

export function TitleStars() {
  return (
    <span aria-hidden="true" className="inline-flex items-center gap-1 text-amber-500">
      <svg viewBox="0 0 24 24" className="h-4 w-4">
        <path
          fill="currentColor"
          d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"
        />
      </svg>
      <svg viewBox="0 0 24 24" className="h-3 w-3 opacity-80">
        <path
          fill="currentColor"
          d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"
        />
      </svg>
    </span>
  );
}
