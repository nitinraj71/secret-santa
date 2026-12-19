export const VALID_GIFT_STATUSES = [
  'not_started',
  'bought',
  'wrapped',
  'delivered',
] as const;

export type GiftStatusValue = (typeof VALID_GIFT_STATUSES)[number];

export function isValidGiftStatus(value: string): value is GiftStatusValue {
  return (VALID_GIFT_STATUSES as readonly string[]).includes(value);
}

export interface GiftProgressCounts {
  total: number;
  notStarted: number;
  bought: number;
  wrapped: number;
  delivered: number;
}

export function computeGiftProgress(
  activeSantaIds: string[],
  statusRows: { ownerId: string; status: string }[]
): GiftProgressCounts {
  const statusByOwner = new Map<string, GiftStatusValue>();
  for (const row of statusRows) {
    if (isValidGiftStatus(row.status)) {
      statusByOwner.set(row.ownerId, row.status);
    }
  }

  let notStarted = 0;
  let bought = 0;
  let wrapped = 0;
  let delivered = 0;

  for (const santaId of activeSantaIds) {
    const st = statusByOwner.get(santaId) ?? 'not_started';
    if (st === 'bought') bought++;
    else if (st === 'wrapped') wrapped++;
    else if (st === 'delivered') delivered++;
    else notStarted++;
  }

  return {
    total: activeSantaIds.length,
    notStarted,
    bought,
    wrapped,
    delivered,
  };
}
