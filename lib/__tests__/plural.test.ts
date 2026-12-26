import assert from 'node:assert/strict';
import { test } from 'node:test';

import { countLabel } from '../plural';

test('countLabel uses the singular for exactly one', () => {
  assert.equal(countLabel(1, 'person', 'people'), '1 person');
});

test('countLabel uses the plural for zero', () => {
  assert.equal(countLabel(0, 'child', 'children'), '0 children');
});

test('countLabel uses the plural for more than one', () => {
  assert.equal(countLabel(21, 'program', 'programs'), '21 programs');
});
