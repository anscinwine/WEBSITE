import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMaskedPreview } from './preview';

test('buildMaskedPreview deterministically generates mask preserving word count and lengths', () => {
  const sample = 'Role: Director. Frame subject off center with soft rim.';
  const lengths = [4, 7, 5, 6];
  const a = buildMaskedPreview(sample, lengths, 'pack-01-p01', 0);
  const b = buildMaskedPreview(sample, lengths, 'pack-01-p01', 0);

  assert.equal(a.readableText, b.readableText);
  assert.equal(a.maskedText, b.maskedText);
  assert.ok(a.readableText.length < sample.length);
  assert.ok(a.maskedText.length > 0);
  const maskedTokens = a.maskedText.split(' ');
  assert.equal(maskedTokens.length, a.remainingWordCount);
});

test('buildMaskedPreview develops readable portion monotonically as hold progresses', () => {
  const sample = 'One two three four five six seven eight nine ten eleven twelve';
  const lengths = [5, 5, 5];
  const start = buildMaskedPreview(sample, lengths, 'seed-key', 0);
  const developed = buildMaskedPreview(sample, lengths, 'seed-key', 1);

  assert.ok(developed.readableText.length > start.readableText.length);
  assert.equal(developed.readableText, sample);
  assert.equal(developed.remainingWordCount, lengths.length);
});
