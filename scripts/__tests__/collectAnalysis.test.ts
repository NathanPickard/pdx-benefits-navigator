import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sumUsage } from '../lib/collectAnalysis';

test('sumUsage adds the tokens of every request and counts the requests', () => {
  const usage = { inputTokens: 100, cacheWriteTokens: 20, cacheReadTokens: 3000, outputTokens: 500 };

  assert.deepEqual(sumUsage([usage, { ...usage, outputTokens: 700 }]), {
    requests: 2,
    inputTokens: 200,
    cacheWriteTokens: 40,
    cacheReadTokens: 6000,
    outputTokens: 1200,
  });
});

test('sumUsage of no requests is all zeros', () => {
  assert.deepEqual(sumUsage([]), {
    requests: 0, inputTokens: 0, cacheWriteTokens: 0, cacheReadTokens: 0, outputTokens: 0,
  });
});
