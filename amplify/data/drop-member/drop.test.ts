import assert from 'node:assert/strict';
import { randomInt } from 'node:crypto';
import { computeDrop, type DropAssignment, type DropExclusion } from './drop';

function applyAndVerify(
  activeUserIds: string[],
  currentAssignments: DropAssignment[],
  droppedUserId: string,
  exclusions: DropExclusion[],
  changed: DropAssignment[]
) {
  const map = new Map<string, string>();
  for (const a of currentAssignments) {
    if (a.santaId !== droppedUserId) {
      map.set(a.santaId, a.gifteeId);
    }
  }
  for (const c of changed) {
    map.set(c.santaId, c.gifteeId);
  }

  assert.equal(map.size, activeUserIds.length);
  const giftees = new Set(map.values());
  assert.equal(giftees.size, activeUserIds.length);
  for (const id of activeUserIds) {
    assert.ok(map.has(id), `Missing santa ${id}`);
    assert.ok(giftees.has(id), `Missing giftee ${id}`);
    assert.notEqual(map.get(id), id, `Self-draw for ${id}`);
  }

  const blocked = new Set<string>();
  for (const ex of exclusions) {
    blocked.add(`${ex.memberAId}:${ex.memberBId}`);
    blocked.add(`${ex.memberBId}:${ex.memberAId}`);
  }
  for (const [s, g] of map.entries()) {
    assert.ok(!blocked.has(`${s}:${g}`), `Excluded pair ${s} -> ${g}`);
  }
}

function* permutations<T>(items: T[]): Generator<T[]> {
  if (items.length <= 1) {
    yield [...items];
    return;
  }
  for (let i = 0; i < items.length; i++) {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const perm of permutations(rest)) {
      yield [items[i], ...perm];
    }
  }
}

function bruteForceMinChanges(
  activeUserIds: string[],
  currentAssignments: DropAssignment[],
  exclusions: DropExclusion[]
): number | null {
  const prevMap = new Map(currentAssignments.map((a) => [a.santaId, a.gifteeId]));
  const blocked = new Set<string>();
  for (const ex of exclusions) {
    blocked.add(`${ex.memberAId}:${ex.memberBId}`);
    blocked.add(`${ex.memberBId}:${ex.memberAId}`);
  }

  let best: number | null = null;
  for (const perm of permutations(activeUserIds)) {
    let valid = true;
    let diffs = 0;
    for (let i = 0; i < activeUserIds.length; i++) {
      const santa = activeUserIds[i];
      const giftee = perm[i];
      if (santa === giftee || blocked.has(`${santa}:${giftee}`)) {
        valid = false;
        break;
      }
      if (prevMap.get(santa) !== giftee) {
        diffs++;
      }
    }
    if (valid && (best === null || diffs < best)) {
      best = diffs;
    }
  }
  return best;
}

// Case 1: 4 members, simple drop (only 1 Assignment changes)
{
  const current: DropAssignment[] = [
    { santaId: 'A', gifteeId: 'B' },
    { santaId: 'B', gifteeId: 'C' },
    { santaId: 'C', gifteeId: 'D' },
    { santaId: 'D', gifteeId: 'A' },
  ];
  const active = ['A', 'B', 'C'];
  for (let i = 0; i < 200; i++) {
    const changed = computeDrop({
      activeUserIds: active,
      currentAssignments: current,
      droppedUserId: 'D',
      exclusions: [],
    });
    assert.equal(changed.length, 1, 'Simple case must change only 1 assignment');
    assert.deepEqual(changed[0], { santaId: 'C', gifteeId: 'A' });
    applyAndVerify(active, current, 'D', [], changed);
  }
  console.log('PASS: Case 1 (4 members simple drop, 200 runs, changedCount=1)');
}

// Case 2: S === G forces a second change (2-cycle A<->D, B<->C)
{
  const current: DropAssignment[] = [
    { santaId: 'A', gifteeId: 'D' },
    { santaId: 'D', gifteeId: 'A' },
    { santaId: 'B', gifteeId: 'C' },
    { santaId: 'C', gifteeId: 'B' },
  ];
  const active = ['A', 'B', 'C'];
  for (let i = 0; i < 200; i++) {
    const changed = computeDrop({
      activeUserIds: active,
      currentAssignments: current,
      droppedUserId: 'D',
      exclusions: [],
    });
    assert.equal(changed.length, 2, 'S === G must change exactly 2 assignments');
    applyAndVerify(active, current, 'D', [], changed);
  }
  console.log('PASS: Case 2 (S === G forces 2 changes, 200 runs)');
}

// Case 3: 5 members, E drops, exclusion (D, A) blocks simple S->G and forces 2 changes
{
  const current: DropAssignment[] = [
    { santaId: 'A', gifteeId: 'B' },
    { santaId: 'B', gifteeId: 'C' },
    { santaId: 'C', gifteeId: 'D' },
    { santaId: 'D', gifteeId: 'E' },
    { santaId: 'E', gifteeId: 'A' },
  ];
  const active = ['A', 'B', 'C', 'D'];
  const exclusions: DropExclusion[] = [{ memberAId: 'D', memberBId: 'A' }];
  const changed = computeDrop({
    activeUserIds: active,
    currentAssignments: current,
    droppedUserId: 'E',
    exclusions,
  });
  assert.equal(changed.length, 2, 'Exclusion (D, A) must force minimal 2 changes');
  applyAndVerify(active, current, 'E', exclusions, changed);
  console.log('PASS: Case 3 (5 members, exclusion forces minimal 2 changes)');
}

// Case 4: Impossible case (remaining 3 members with 1 exclusion C <-> A)
{
  const current: DropAssignment[] = [
    { santaId: 'A', gifteeId: 'B' },
    { santaId: 'B', gifteeId: 'C' },
    { santaId: 'C', gifteeId: 'D' },
    { santaId: 'D', gifteeId: 'A' },
  ];
  const active = ['A', 'B', 'C'];
  const exclusions: DropExclusion[] = [{ memberAId: 'C', memberBId: 'A' }];
  assert.throws(
    () =>
      computeDrop({
        activeUserIds: active,
        currentAssignments: current,
        droppedUserId: 'D',
        exclusions,
      }),
    /No valid reassignment is possible with these exclusions\./
  );
  console.log('PASS: Case 4 (impossible case throws cleanly)');
}

// Case 5: Exhaustive brute-force cross-check over 100 random small groups
{
  const allNames = ['A', 'B', 'C', 'D', 'E'];
  for (let trial = 0; trial < 100; trial++) {
    const n = randomInt(4, 6); // 4 or 5 initial members
    const members = allNames.slice(0, n);

    // Build a random valid derangement for initial assignments
    const validInitial: string[][] = [];
    for (const perm of permutations(members)) {
      if (perm.every((g, i) => g !== members[i])) {
        validInitial.push(perm);
      }
    }
    const chosenPerm = validInitial[randomInt(0, validInitial.length)];
    const current: DropAssignment[] = members.map((s, i) => ({
      santaId: s,
      gifteeId: chosenPerm[i],
    }));

    const dropped = members[randomInt(0, n)];
    const active = members.filter((m) => m !== dropped);

    // Generate 0..3 random exclusions among remaining active members
    const exCount = randomInt(0, 4);
    const exclusions: DropExclusion[] = [];
    for (let e = 0; e < exCount; e++) {
      const a = active[randomInt(0, active.length)];
      const b = active[randomInt(0, active.length)];
      if (a !== b) {
        exclusions.push({ memberAId: a, memberBId: b });
      }
    }

    const expectedMin = bruteForceMinChanges(active, current, exclusions);
    if (expectedMin === null) {
      assert.throws(() =>
        computeDrop({
          activeUserIds: active,
          currentAssignments: current,
          droppedUserId: dropped,
          exclusions,
        })
      );
    } else {
      const changed = computeDrop({
        activeUserIds: active,
        currentAssignments: current,
        droppedUserId: dropped,
        exclusions,
      });
      assert.equal(
        changed.length,
        expectedMin,
        `Trial ${trial}: expected minimal ${expectedMin} changes, got ${changed.length}`
      );
      applyAndVerify(active, current, dropped, exclusions, changed);
    }
  }
  console.log('PASS: Case 5 (100 random trials matched brute-force optimality)');
}
