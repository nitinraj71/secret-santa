'use client';

const BULB_COLORS = [
  '#dc2626', // red
  '#16a34a', // green
  '#eab308', // gold
  '#2563eb', // blue
];

const BULBS = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  color: BULB_COLORS[i % BULB_COLORS.length],
  desktopOnly: i % 2 === 1, // 7 bulbs on <640px, 14 on >=640px
}));

export function ChristmasLights() {
  return (
    <div
      aria-hidden="true"
      style={{ top: 'env(safe-area-inset-top, 0px)' }}
      className="pointer-events-none fixed left-0 z-[15] h-11 w-full overflow-hidden"
    >
      <svg
        viewBox="0 0 1200 18"
        preserveAspectRatio="none"
        className="h-4 w-full"
        style={{ color: 'var(--wire-color)' }}
      >
        <path
          d="M0,2 Q150,16 300,4 T600,4 T900,4 T1200,2"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
        />
      </svg>
      <div className="-mt-2.5 flex w-full items-start justify-around px-2">
        {BULBS.map((bulb) => (
          <div
            key={bulb.id}
            style={{ color: bulb.color }}
            className={`festive-bulb flex flex-col items-center ${
              bulb.desktopOnly ? 'hidden sm:flex' : 'flex'
            }`}
          >
            <span
              className="h-1.5 w-2 rounded-t-sm"
              style={{ backgroundColor: 'var(--wire-color)' }}
            />
            <span
              className="h-3.5 w-2.5 rounded-full"
              style={{ backgroundColor: bulb.color }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
