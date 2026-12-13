import test from 'node:test';
import assert from 'node:assert/strict';
import { computeLedgerSummary, formatMoney } from './money';

const samplePacks = [
  { id: 'a', name: 'A', price: 2800, checkoutUrl: 'https://example.com/a' },
  { id: 'b', name: 'B', price: 3400, checkoutUrl: 'https://example.com/b' },
  { id: 'c', name: 'C', price: 2400, checkoutUrl: 'https://example.com/c' },
  { id: 'd', name: 'D', price: 3200, checkoutUrl: 'https://example.com/d' },
  { id: 'e', name: 'E', price: 3800, checkoutUrl: 'https://example.com/e' },
];

const bundle = { price: 11000, url: 'https://example.com/bundle' };

test('formatMoney handles whole dollars and cents without floating drift', () => {
  assert.equal(formatMoney(2800), '$28');
  assert.equal(formatMoney(11000), '$110');
  assert.equal(formatMoney(2450), '$24.50');
  assert.equal(formatMoney(0), '$0');
});

test('computeLedgerSummary defaults to full bundle when nothing is selected', () => {
  const summary = computeLedgerSummary(samplePacks, [], bundle);
  assert.equal(summary.isDefaultAllPacks, true);
  assert.equal(summary.effectiveTotal, 11000);
  assert.equal(summary.bundleSavings, 4600); // 15600 - 11000
  assert.equal(summary.checkoutMode, 'bundle');
  assert.equal(summary.checkoutUrl, bundle.url);
});

test('computeLedgerSummary routes single selection directly to pack checkout', () => {
  const summary = computeLedgerSummary(samplePacks, ['b'], bundle);
  assert.equal(summary.selectedCount, 1);
  assert.equal(summary.effectiveTotal, 3400);
  assert.equal(summary.bundleApplies, false);
  assert.equal(summary.checkoutMode, 'single');
  assert.equal(summary.checkoutUrl, 'https://example.com/b');
});

test('computeLedgerSummary uses receipt mode when multi-selection is below bundle price', () => {
  const summary = computeLedgerSummary(samplePacks, ['a', 'c'], bundle);
  assert.equal(summary.selectedCount, 2);
  assert.equal(summary.selectedTotal, 5200);
  assert.equal(summary.effectiveTotal, 5200);
  assert.equal(summary.bundleApplies, false);
  assert.equal(summary.checkoutMode, 'receipt');
});

test('computeLedgerSummary triggers bundle savings when selection meets or exceeds bundle price', () => {
  const summary = computeLedgerSummary(samplePacks, ['a', 'b', 'd', 'e'], bundle);
  assert.equal(summary.selectedTotal, 13200);
  assert.equal(summary.effectiveTotal, 11000);
  assert.equal(summary.bundleApplies, true);
  assert.equal(summary.bundleSavings, 2200);
  assert.equal(summary.checkoutMode, 'bundle');
  assert.equal(summary.checkoutUrl, bundle.url);
});
