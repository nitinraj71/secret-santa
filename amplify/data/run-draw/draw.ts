import { randomInt } from 'node:crypto';

export interface DrawMember {
  userId: string;
  displayName: string;
}

export interface DrawExclusion {
  memberAId: string;
  memberBId: string;
}

export interface DrawAssignment {
  santaId: string;
  gifteeId: string;
}

function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export function computeDraw(
  members: DrawMember[],
  exclusions: DrawExclusion[]
): DrawAssignment[] {
  if (members.length < 3) {
    throw new Error('You need at least 3 members.');
  }

  const activeIds = new Set(members.map((m) => m.userId));
  const blocked = new Map<string, Set<string>>();
  for (const m of members) {
    blocked.set(m.userId, new Set([m.userId]));
  }

  for (const ex of exclusions) {
    if (activeIds.has(ex.memberAId) && activeIds.has(ex.memberBId)) {
      blocked.get(ex.memberAId)?.add(ex.memberBId);
      blocked.get(ex.memberBId)?.add(ex.memberAId);
    }
  }

  const allowed = new Map<string, string[]>();
  for (const m of members) {
    const blockedSet = blocked.get(m.userId)!;
    const options = members
      .map((other) => other.userId)
      .filter((id) => !blockedSet.has(id));

    if (options.length === 0) {
      throw new Error(
        `${m.displayName} is over-constrained and has no valid giftee options.`
      );
    }
    allowed.set(m.userId, options);
  }

  const n = members.length;
  const remainingSantas = members.map((m) => m.userId);
  const usedGiftees = new Set<string>();
  const assignment = new Map<string, string>();

  function backtrack(): boolean {
    if (assignment.size === n) {
      return true;
    }

    // Pick unassigned Santa with fewest remaining valid options (MRV heuristic).
    let bestSanta: string | null = null;
    let bestOptions: string[] = [];

    for (const santa of remainingSantas) {
      if (assignment.has(santa)) continue;
      const options = (allowed.get(santa) ?? []).filter((g) => !usedGiftees.has(g));
      if (options.length === 0) {
        return false;
      }
      if (bestSanta === null || options.length < bestOptions.length) {
        bestSanta = santa;
        bestOptions = options;
        if (options.length === 1) break;
      }
    }

    if (!bestSanta) return false;

    const shuffled = shuffleInPlace([...bestOptions]);
    // For n >= 4, try candidates that avoid 2-person swaps first, falling back if needed.
    const ordered =
      n >= 4
        ? [
            ...shuffled.filter((g) => assignment.get(g) !== bestSanta),
            ...shuffled.filter((g) => assignment.get(g) === bestSanta),
          ]
        : shuffled;

    for (const giftee of ordered) {
      assignment.set(bestSanta, giftee);
      usedGiftees.add(giftee);
      if (backtrack()) {
        return true;
      }
      usedGiftees.delete(giftee);
      assignment.delete(bestSanta);
    }

    return false;
  }

  if (!backtrack()) {
    throw new Error('No valid draw is possible with these exclusions.');
  }

  return members.map((m) => ({
    santaId: m.userId,
    gifteeId: assignment.get(m.userId)!,
  }));
}
