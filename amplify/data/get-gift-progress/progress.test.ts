import assert from 'node:assert/strict';
import { computeGiftProgress, isValidGiftStatus } from './progress';

// 1. All not_started when no GiftStatus rows exist
{
  const res = computeGiftProgress(['u1', 'u2', 'u3'], []);
  assert.deepEqual(res, {
    total: 3,
    notStarted: 3,
    bought: 0,
    wrapped: 0,
    delivered: 0,
  });
  console.log('PASS: Case 1 (no rows -> all notStarted)');
}

// 2. Mixed statuses + dropped member's row ignored
{
  const res = computeGiftProgress(
    ['u1', 'u2', 'u3', 'u4'],
    [
      { ownerId: 'u1', status: 'bought' },
      { ownerId: 'u2', status: 'wrapped' },
      { ownerId: 'u3', status: 'delivered' },
      { ownerId: 'dropped_u5', status: 'delivered' }, // must be ignored
    ]
  );
  assert.deepEqual(res, {
    total: 4,
    notStarted: 1,
    bought: 1,
    wrapped: 1,
    delivered: 1,
  });
  console.log('PASS: Case 2 (mixed statuses, dropped member row ignored)');
}

// 3. Status validation
assert.equal(isValidGiftStatus('bought'), true);
assert.equal(isValidGiftStatus('invalid'), false);
console.log('PASS: Case 3 (status validation)');
