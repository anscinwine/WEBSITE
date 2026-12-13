import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPrompt } from './promptBuilder';

test('buildPrompt is strictly deterministic for identical inputs', () => {
  const first = buildPrompt('brutalist concrete staircase');
  const second = buildPrompt('brutalist concrete staircase');
  assert.deepEqual(first, second);
  assert.equal(first.isEmpty, false);
  assert.equal(first.blocks.length, 5);
});

test('buildPrompt falls back to calm example when input is empty or whitespace', () => {
  const empty = buildPrompt('   ');
  assert.equal(empty.isEmpty, true);
  assert.ok(empty.subject.length > 0);
  assert.equal(empty.blocks.length, 5);
});

test('buildPrompt applies mood and keyword parameter deltas without mutating defaults', () => {
  const baseline = buildPrompt('ceramic bowl');
  const warmFog = buildPrompt('warm ceramic bowl in fog');
  assert.ok(warmFog.matchedMoods.includes('warm'));
  assert.ok(warmFog.matchedMoods.includes('fog'));
  assert.ok(warmFog.params.warmth > baseline.params.warmth);
  assert.ok(warmFog.params.haze > baseline.params.haze);
});
