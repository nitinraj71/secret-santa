import assert from 'node:assert/strict';
import {
  buildAmazonSearchUrl,
  matchCategories,
  normalizeTitle,
  suggestGiftIdeas,
} from './ideas';

// 1. Whole-word, case-insensitive keyword matching
{
  const cats1 = matchCategories(['Steak knives', 'Team jersey', 'Hardcover notebook']);
  assert.ok(!cats1.has('tea'), '"tea" must not match "steak" or "team"');
  assert.ok(!cats1.has('books'), '"book" must not match "notebook"');
  assert.ok(cats1.has('stationery'), '"notebook" should match stationery');

  const cats2 = matchCategories(['FRENCH PRESS', 'Matcha green tea', 'Sci-fi Book']);
  assert.ok(cats2.has('coffee'));
  assert.ok(cats2.has('tea'));
  assert.ok(cats2.has('books'));
  console.log('PASS: Case 1 (whole-word, case-insensitive keyword matching)');
}

// 2. Empty wishlist -> isGeneral: true, 1-5 ideas
{
  const res = suggestGiftIdeas([], 500);
  assert.equal(res.isGeneral, true);
  assert.ok(res.ideas.length >= 1 && res.ideas.length <= 5);
  console.log('PASS: Case 2 (empty wishlist returns general ideas)');
}

// 3. No keyword matches -> isGeneral: true, 1-5 ideas
{
  const res = suggestGiftIdeas(['Unicorn sculpture', 'Something mysterious'], 600);
  assert.equal(res.isGeneral, true);
  assert.ok(res.ideas.length >= 1 && res.ideas.length <= 5);
  console.log('PASS: Case 3 (no keyword match returns general ideas)');
}

// 4. Never repeats a wishlist item (normalized title comparison) & no duplicate ideas
{
  const wishlist = ['  insulated   travel COFFEE tumbler ', 'Specialty Arabica Coffee Beans Sampler'];
  const normalizedWishlist = new Set(wishlist.map(normalizeTitle));
  for (let i = 0; i < 30; i++) {
    const res = suggestGiftIdeas(wishlist, 1000);
    assert.equal(res.isGeneral, false);
    assert.ok(res.ideas.length >= 1 && res.ideas.length <= 5);
    const seen = new Set<string>();
    for (const idea of res.ideas) {
      const norm = normalizeTitle(idea.title);
      assert.ok(!normalizedWishlist.has(norm), `Repeated wishlist item: ${idea.title}`);
      assert.ok(!seen.has(norm), `Duplicate idea: ${idea.title}`);
      seen.add(norm);
    }
  }
  console.log('PASS: Case 4 (never repeats wishlist items, no duplicates)');
}

// 5. Budget edge cases (0, negative, NaN, huge)
{
  for (const badBudget of [0, -100, Number.NaN, Infinity, 1_000_000]) {
    const res = suggestGiftIdeas(['Coffee mug', 'Sci-fi book'], badBudget);
    assert.ok(
      res.ideas.length >= 1 && res.ideas.length <= 5,
      `Expected 1-5 ideas for budget=${badBudget}, got ${res.ideas.length}`
    );
  }
  console.log('PASS: Case 5 (budget edge cases: 0, negative, NaN, Infinity, huge)');
}

// 6. Odd characters and very long titles don't break
{
  const longTitle = 'A'.repeat(500) + ' coffee & tea <script>alert(1)</script> 🚀';
  const res = suggestGiftIdeas([longTitle], 500);
  assert.ok(res.ideas.length >= 1 && res.ideas.length <= 5);
  console.log('PASS: Case 6 (odd characters and very long titles)');
}

// 7. URL encoding
{
  const url = buildAmazonSearchUrl('Coffee & Tea Mug (600ml)');
  assert.equal(
    url,
    'https://www.amazon.in/s?k=Coffee%20%26%20Tea%20Mug%20(600ml)'
  );
  console.log('PASS: Case 7 (Amazon search URL encoding)');
}
