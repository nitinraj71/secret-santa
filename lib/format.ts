export function formatBudget(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  return `₹${amount}`;
}

export function formatExchangeDate(raw: string): string {
  const trimmed = raw?.trim();
  if (!trimmed) return raw;
  // Parse YYYY-MM-DD in UTC so SSR and client never differ by timezone.
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  const date = match
    ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
    : new Date(trimmed);
  if (Number.isNaN(date.getTime())) {
    return raw;
  }
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
