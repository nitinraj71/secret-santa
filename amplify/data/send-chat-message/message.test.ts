import assert from 'node:assert/strict';
import { sanitizeMessageBody, validateMessageBody } from './message';

// 1. Empty & whitespace-only rejected
assert.throws(() => validateMessageBody(''), /Message cannot be empty\./);
assert.throws(() => validateMessageBody('   \n\t  '), /Message cannot be empty\./);

// 2. 500 vs 501 chars (counted after sanitising)
const exact500 = 'a'.repeat(500);
assert.equal(validateMessageBody(exact500).length, 500);
assert.throws(
  () => validateMessageBody('a'.repeat(501)),
  /Message must be 500 characters or fewer\./
);

// Control chars stripped before counting 500
const withControl = 'a'.repeat(500) + '\x00\x07\x1B\x7F';
assert.equal(validateMessageBody(withControl).length, 500);

// 3. Newlines preserved, other control chars stripped
assert.equal(
  sanitizeMessageBody('Line 1\r\nLine 2\x00\x07!'),
  'Line 1\nLine 2!'
);

// 4. HTML/script text stays as plain text
const html = '<script>alert("xss")</script> <b>hi</b>';
assert.equal(validateMessageBody(html), html);

console.log('PASS: all send-chat-message validation tests passed');
