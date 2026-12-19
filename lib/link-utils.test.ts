import assert from 'node:assert/strict';
import { isAmazonHost, parseSafeHttpsUrl } from './link-utils';

// Valid Amazon hosts
assert.equal(isAmazonHost('amazon.in'), true);
assert.equal(isAmazonHost('www.amazon.in'), true);
assert.equal(isAmazonHost('amazon.com'), true);
assert.equal(isAmazonHost('www.amazon.co.uk'), true);
assert.equal(isAmazonHost('amazon.com.au'), true);

// Invalid / spoofed hosts must NOT match
assert.equal(isAmazonHost('amazon.evil.com'), false);
assert.equal(isAmazonHost('notamazon.com'), false);
assert.equal(isAmazonHost('shop.amazon.in'), false);
assert.equal(isAmazonHost('amazon.in.evil.com'), false);

// Safe HTTPS URL parsing
assert.equal(parseSafeHttpsUrl('https://www.amazon.in/dp/B0001')?.hostname, 'www.amazon.in');
assert.equal(parseSafeHttpsUrl('http://www.amazon.in/dp/B0001'), null);
assert.equal(parseSafeHttpsUrl('javascript:alert(1)'), null);
assert.equal(parseSafeHttpsUrl(''), null);
assert.equal(parseSafeHttpsUrl(null), null);

console.log('PASS: all link-utils tests passed');
