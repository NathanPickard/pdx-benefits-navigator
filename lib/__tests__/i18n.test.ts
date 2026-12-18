import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CHROME_EN } from '../i18n';
import { PROGRAM_BY_ID } from '../programs';

test('the eviction banner gives the phone number of the eviction program', () => {
  const phone = PROGRAM_BY_ID.get('multco-eviction-prev')?.contact_phone;

  assert.ok(phone, 'eviction program has a contact phone');
  assert.ok(
    CHROME_EN.urgencyEvictionBody.includes(`Call ${phone} today`),
    `banner should say to call ${phone}`
  );
});
