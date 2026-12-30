import { test } from 'node:test';
import assert from 'node:assert/strict';
import { todayInPortland } from '../today.js';

test('today is the date in Portland, not UTC', () => {
  assert.equal(todayInPortland(new Date('2027-01-26T05:00:00Z')), '2027-01-25');
});

test('the date changes at midnight in Portland, in winter and in summer', () => {
  assert.equal(todayInPortland(new Date('2027-01-01T07:59:59Z')), '2026-12-31');
  assert.equal(todayInPortland(new Date('2027-01-01T08:00:00Z')), '2027-01-01');
  assert.equal(todayInPortland(new Date('2027-07-01T06:59:59Z')), '2027-06-30');
  assert.equal(todayInPortland(new Date('2027-07-01T07:00:00Z')), '2027-07-01');
});
