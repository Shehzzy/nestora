import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatPKR, areaToSqft, slugify, buildListingFilter, canTransition, needsReReview, sortFor } from '../src/lib/listings.js';

test('formatPKR uses lakh and crore', () => {
  assert.equal(formatPKR(12_500_000), '1.25 Crore');
  assert.equal(formatPKR(100_000_000), '10 Crore');
  assert.equal(formatPKR(8_500_000), '85 Lakh');
  assert.equal(formatPKR(150_000), '1.5 Lakh');
  assert.equal(formatPKR(45_000), '45,000');
  assert.equal(formatPKR('abc'), '');
});

test('areaToSqft converts local units', () => {
  assert.equal(areaToSqft(10, 'marla'), 2250);
  assert.equal(areaToSqft(1, 'kanal'), 4500);
  assert.equal(areaToSqft(200, 'sqyd'), 1800);
  assert.throws(() => areaToSqft(1, 'acre'), /Unknown/);
});

test('slugify', () => {
  assert.equal(slugify('  10 Marla House – DHA Phase 6!  '), '10-marla-house-dha-phase-6');
});

test('buildListingFilter only returns approved listings and parses filters', () => {
  const f = buildListingFilter({ purpose: 'sale', type: 'house', city: 'Lahore', minPrice: '5000000', maxPrice: '20000000', beds: '3', minArea: '5', maxArea: '1', areaUnit: 'kanal' });
  assert.equal(f.status, 'approved');
  assert.equal(f.purpose, 'sale');
  assert.equal(f.type, 'house');
  assert.ok(f.city.test('lahore') && !f.city.test('Lahore Cantt'));
  assert.deepEqual(f.price, { $gte: 5_000_000, $lte: 20_000_000 });
  assert.deepEqual(f.bedrooms, { $gte: 3 });
  assert.deepEqual(f.areaSqft, { $gte: 22_500, $lte: 4500 });
});

test('buildListingFilter ignores bad input and escapes search', () => {
  const f = buildListingFilter({ purpose: 'steal', type: 'castle', minPrice: '-5', beds: 'x', status: 'pending', q: 'a.*(b' });
  assert.deepEqual(Object.keys(f).sort(), ['$or', 'status']);
  assert.equal(f.status, 'approved');
  assert.ok(f.$or[0].title.test('xa.*(by'));
  assert.ok(!f.$or[0].title.test('aXXb'));
});

test('buildListingFilter map bounds', () => {
  const f = buildListingFilter({ bounds: '31.4,74.2,31.6,74.5' });
  assert.deepEqual(f['location.lat'], { $gte: 31.4, $lte: 31.6 });
  assert.equal(buildListingFilter({ bounds: '31.6,74.2,31.4,74.5' })['location.lat'], undefined);
});

test('canTransition enforces the workflow', () => {
  assert.ok(canTransition('admin', 'pending', 'approved'));
  assert.ok(canTransition('agent', 'approved', 'sold', 'sale'));
  assert.ok(!canTransition('agent', 'approved', 'sold', 'rent'));
  assert.ok(canTransition('agent', 'approved', 'rented', 'rent'));
  assert.ok(!canTransition('agent', 'pending', 'approved'));
  assert.ok(!canTransition('buyer', 'approved', 'archived'));
});

test('needsReReview only for reviewed fields that changed', () => {
  const before = { title: 'A', price: 100, bedrooms: 3, images: ['x'] };
  assert.ok(needsReReview(before, { price: 120 }));
  assert.ok(!needsReReview(before, { price: 100, bedrooms: 4 }));
  assert.ok(needsReReview(before, { images: ['x', 'y'] }));
});

test('sortFor falls back to newest', () => {
  assert.deepEqual(sortFor('nope'), sortFor('newest'));
});
