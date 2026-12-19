import { randomInt } from 'node:crypto';

export interface DropAssignment {
  santaId: string;
  gifteeId: string;
}

export interface DropExclusion {
  memberAId: string;
  memberBId: string;
}

export interface ComputeDropInput {
  activeUserIds: string[];
  currentAssignments: DropAssignment[];
  droppedUserId: string;
  exclusions: DropExclusion[];
}

function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function findBijection(
  santas: string[],
  gifteePool: string[],
  blocked: Map<string, Set<string>>
): DropAssignment[] | null {
  const used = new Set<string>();
  const result: DropAssignment[] = [];

  function backtrack(idx: number): boolean {
    if (idx === santas.length) return true;
    const santa = santas[idx];
    const blockedSet = blocked.get(santa);
    const candidates = shuffleInPlace(
      gifteePool.filter((g) => !used.has(g) && !blockedSet?.has(g))
    );

    for (const giftee of candidates) {
      used.add(giftee);
      result.push({ santaId: santa, gifteeId: giftee });
      if (backtrack(idx + 1)) return true;
      result.pop();
      used.delete(giftee);
    }
    return false;
  }

  return backtrack(0) ? result : null;
}

function* combinations<T>(items: T[], k: number, start = 0): Generator<T[]> {
  if (k === 0) {
    yield [];
    return;
  }
  for (let i = start; i <= items.length - k; i++) {
    for (const rest of combinations(items, k - 1, i + 1)) {
      yield [items[i], ...rest];
    }
  }
}

function isValidFullAssignment(
  activeUserIds: string[],
  currentAssignments: DropAssignment[],
  droppedUserId: string,
  blocked: Map<string, Set<string>>,
  changed: DropAssignment[]
): boolean {
  const map = new Map<string, string>();
  for (const a of currentAssignments) {
    if (a.santaId !== droppedUserId) {
      map.set(a.santaId, a.gifteeId);
    }
  }
  for (const c of changed) {
    map.set(c.santaId, c.gifteeId);
  }

  if (map.size !== activeUserIds.length) return false;
  const giftees = new Set<string>();
  for (const santa of activeUserIds) {
    const giftee = map.get(santa);
    if (!giftee || giftee === santa || blocked.get(santa)?.has(giftee)) {
      return false;
    }
    giftees.add(giftee);
  }
  return giftees.size === activeUserIds.length;
}

export function computeDrop({
  activeUserIds,
  currentAssignments,
  droppedUserId,
  exclusions,
}: ComputeDropInput): DropAssignment[] {
  if (activeUserIds.length < 3) {
    throw new Error("At least 3 members are needed. You can't drop out now.");
  }

  const assignmentMap = new Map<string, string>();
  for (const a of currentAssignments) {
    assignmentMap.set(a.santaId, a.gifteeId);
  }

  const dGiftee = assignmentMap.get(droppedUserId);
  const sEntry = currentAssignments.find((a) => a.gifteeId === droppedUserId);
  if (!dGiftee || !sEntry) {
    throw new Error('Could not find existing assignment for the dropped member.');
  }
  const sSanta = sEntry.santaId;

  const activeSet = new Set(activeUserIds);
  const blocked = new Map<string, Set<string>>();
  for (const id of activeUserIds) {
    blocked.set(id, new Set([id]));
  }
  for (const ex of exclusions) {
    if (activeSet.has(ex.memberAId) && activeSet.has(ex.memberBId)) {
      blocked.get(ex.memberAId)?.add(ex.memberBId);
      blocked.get(ex.memberBId)?.add(ex.memberAId);
    }
  }

  // Simple case: S takes over D's giftee G (1 assignment changed).
  if (sSanta !== dGiftee && !blocked.get(sSanta)?.has(dGiftee)) {
    const simple = [{ santaId: sSanta, gifteeId: dGiftee }];
    if (isValidFullAssignment(activeUserIds, currentAssignments, droppedUserId, blocked, simple)) {
      return simple;
    }
  }

  // Fallback: minimal reassignment search by increasing changed count k = 2..n.
  const otherSantas = activeUserIds.filter((id) => id !== sSanta);
  for (let k = 2; k <= activeUserIds.length; k++) {
    const comboList = [...combinations(otherSantas, k - 1)];
    shuffleInPlace(comboList);

    for (const extraSantas of comboList) {
      const changedSantas = [sSanta, ...extraSantas];
      const gifteePool = [
        dGiftee,
        ...extraSantas.map((id) => assignmentMap.get(id)!),
      ];
      const matched = findBijection(changedSantas, gifteePool, blocked);
      if (
        matched &&
        isValidFullAssignment(activeUserIds, currentAssignments, droppedUserId, blocked, matched)
      ) {
        return matched;
      }
    }
  }

  throw new Error('No valid reassignment is possible with these exclusions.');
}
