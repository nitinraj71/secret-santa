import assert from 'node:assert/strict';
import { computeDraw, type DrawExclusion, type DrawMember } from './draw';

function verifyResult(
  members: DrawMember[],
  exclusions: DrawExclusion[],
  result: { santaId: string; gifteeId: string }[]
) {
  assert.equal(result.length, members.length, 'Every member must have an assignment');

  const memberIds = new Set(members.map((m) => m.userId));
  const santas = new Set(result.map((r) => r.santaId));
  const giftees = new Set(result.map((r) => r.gifteeId));

  assert.equal(santas.size, members.length, 'Every member must be Santa once');
  assert.equal(giftees.size, members.length, 'Every member must be giftee once');

  for (const id of memberIds) {
    assert.ok(santas.has(id), `Missing santa ${id}`);
    assert.ok(giftees.has(id), `Missing giftee ${id}`);
  }

  const excludedPairs = new Set<string>();
  for (const ex of exclusions) {
    excludedPairs.add(`${ex.memberAId}:${ex.memberBId}`);
    excludedPairs.add(`${ex.memberBId}:${ex.memberAId}`);
  }

  for (const { santaId, gifteeId } of result) {
    assert.notEqual(santaId, gifteeId, 'No self-draws allowed');
    assert.ok(
      !excludedPairs.has(`${santaId}:${gifteeId}`),
      `Excluded pair matched: ${santaId} -> ${gifteeId}`
    );
  }
}

// Case 1: 3 members, no exclusions (200 runs)
{
  const members: DrawMember[] = [
    { userId: 'u1', displayName: 'Alice' },
    { userId: 'u2', displayName: 'Bob' },
    { userId: 'u3', displayName: 'Carol' },
  ];
  for (let i = 0; i < 200; i++) {
    const res = computeDraw(members, []);
    verifyResult(members, [], res);
  }
  console.log('PASS: Case 1 (3 members, no exclusions, 200 runs)');
}

// Case 2: 4 members, two couples excluded (200 runs)
{
  const members: DrawMember[] = [
    { userId: 'u1', displayName: 'Alice' },
    { userId: 'u2', displayName: 'Bob' },
    { userId: 'u3', displayName: 'Carol' },
    { userId: 'u4', displayName: 'Dave' },
  ];
  const exclusions: DrawExclusion[] = [
    { memberAId: 'u1', memberBId: 'u2' },
    { memberAId: 'u3', memberBId: 'u4' },
  ];
  for (let i = 0; i < 200; i++) {
    const res = computeDraw(members, exclusions);
    verifyResult(members, exclusions, res);
  }
  console.log('PASS: Case 2 (4 members, 2 couples excluded, 200 runs)');
}

// Case 3: 3 members, 1 exclusion (impossible)
{
  const members: DrawMember[] = [
    { userId: 'u1', displayName: 'Alice' },
    { userId: 'u2', displayName: 'Bob' },
    { userId: 'u3', displayName: 'Carol' },
  ];
  const exclusions: DrawExclusion[] = [{ memberAId: 'u1', memberBId: 'u2' }];
  assert.throws(
    () => computeDraw(members, exclusions),
    /No valid draw is possible with these exclusions\./
  );
  console.log('PASS: Case 3 (3 members, 1 exclusion -> impossible)');
}

// Case 4: Member excluded from everyone (impossible, named)
{
  const members: DrawMember[] = [
    { userId: 'u1', displayName: 'Alice' },
    { userId: 'u2', displayName: 'Bob' },
    { userId: 'u3', displayName: 'Carol' },
    { userId: 'u4', displayName: 'Dave' },
  ];
  const exclusions: DrawExclusion[] = [
    { memberAId: 'u1', memberBId: 'u2' },
    { memberAId: 'u1', memberBId: 'u3' },
    { memberAId: 'u1', memberBId: 'u4' },
  ];
  assert.throws(
    () => computeDraw(members, exclusions),
    /Alice is over-constrained/
  );
  console.log('PASS: Case 4 (over-constrained member named)');
}

// Case 5: 4 members where only a 2-cycle swap solution exists (tests fallback)
{
  const members: DrawMember[] = [
    { userId: 'u1', displayName: 'Alice' },
    { userId: 'u2', displayName: 'Bob' },
    { userId: 'u3', displayName: 'Carol' },
    { userId: 'u4', displayName: 'Dave' },
  ];
  // Alice can only draw Bob, and Bob can only draw Alice -> forces Alice<->Bob and Carol<->Dave
  const exclusions: DrawExclusion[] = [
    { memberAId: 'u1', memberBId: 'u3' },
    { memberAId: 'u1', memberBId: 'u4' },
    { memberAId: 'u2', memberBId: 'u3' },
    { memberAId: 'u2', memberBId: 'u4' },
  ];
  for (let i = 0; i < 200; i++) {
    const res = computeDraw(members, exclusions);
    verifyResult(members, exclusions, res);
  }
  console.log('PASS: Case 5 (4 members, forced 2-cycle fallback, 200 runs)');
}
