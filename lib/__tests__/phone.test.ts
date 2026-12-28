import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PROGRAMS } from '../programs';
import { telHref } from '../phone';

test('telHref links a plain phone number', () => {
  assert.equal(telHref('503-823-1303'), 'tel:5038231303');
});

test('telHref keeps a short code such as 211', () => {
  assert.equal(telHref('211'), 'tel:211');
});

test('telHref dials the first number when the text lists two', () => {
  assert.equal(telHref('503-378-4988 or 800-356-4222'), 'tel:5033784988');
});

test('telHref ignores words after the number', () => {
  assert.equal(telHref('1-800-453-5511, option 1'), 'tel:18004535511');
});

test('telHref returns null when the text has no number', () => {
  assert.equal(telHref('Ask at the front desk'), null);
});

test('every program phone in the database produces a link', () => {
  const unlinked = PROGRAMS.filter((p) => p.contact_phone && !telHref(p.contact_phone)).map(
    (p) => p.id,
  );

  assert.deepEqual(unlinked, []);
});
