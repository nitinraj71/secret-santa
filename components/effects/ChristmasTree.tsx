'use client';

export function ChristmasTree({
  size = 'md',
  className = '',
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const dims =
    size === 'sm'
      ? 'h-8 w-8'
      : size === 'lg'
        ? 'h-20 w-20'
        : 'h-12 w-12';

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 64"
      className={`${dims} ${className}`}
    >
      {/* Top star */}
      <polygon
        points="32,3 34.5,9.5 41.5,9.5 36,13.5 38,20 32,16 26,20 28,13.5 22.5,9.5 29.5,9.5"
        fill="#eab308"
      />
      {/* Pine tiers */}
      <polygon points="32,13 18,30 46,30" fill="#166534" />
      <polygon points="32,23 14,42 50,42" fill="#15803d" />
      <polygon points="32,33 10,54 54,54" fill="#166534" />
      {/* Trunk */}
      <rect x="27" y="54" width="10" height="8" rx="1.5" fill="#78350f" />
      {/* Twinkling ornaments */}
      <circle cx="28" cy="26" r="2.2" fill="#dc2626" className="festive-ornament" />
      <circle cx="37" cy="28" r="2" fill="#fbbf24" className="festive-ornament" />
      <circle cx="24" cy="38" r="2.3" fill="#3b82f6" className="festive-ornament" />
      <circle cx="39" cy="39" r="2.2" fill="#dc2626" className="festive-ornament" />
      <circle cx="31" cy="48" r="2.4" fill="#fbbf24" className="festive-ornament" />
    </svg>
  );
}
