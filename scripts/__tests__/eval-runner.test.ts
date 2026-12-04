import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEvalArgs, eligibleSetsMatch, runFileName } from '../eval/run-eval';
import { ELIGIBILITY_EFFORT, ELIGIBILITY_MODEL } from '../../lib/eligibility';
import type { AnalysisOutput } from '../../types/program';

function out(ids: string[]): AnalysisOutput {
  return {
    matches: ids.map((id) => ({
      program_id: id, eligible: true, confidence: 'high' as const,
      estimated_annual_value: 0, reasoning: '', next_steps: [], required_documents: [],
    })),
    total_estimated_annual_value: 0, federal_only_value: 0, pdx_specific_value: 0,
    priority_application_order: [], warnings: [],
  };
}

test('parseEvalArgs: defaults to all cases, 1 run, and the production settings', () => {
  assert.deepEqual(parseEvalArgs([]), {
    caseIds: [], runs: 1, model: ELIGIBILITY_MODEL, effort: ELIGIBILITY_EFFORT,
  });
});

test('parseEvalArgs: picks up case ids and --runs N', () => {
  const { caseIds, runs } = parseEvalArgs(['maria', 'rose', '--runs', '3']);
  assert.deepEqual({ caseIds, runs }, { caseIds: ['maria', 'rose'], runs: 3 });
});

test('parseEvalArgs: --model and --effort override the production settings', () => {
  const args = parseEvalArgs(['maria', '--model', 'claude-sonnet-5-5', '--effort', 'medium']);
  assert.equal(args.model, 'claude-sonnet-5-5');
  assert.equal(args.effort, 'medium');
  assert.deepEqual(args.caseIds, ['maria']);
});

test('parseEvalArgs: --effort default means no effort is sent', () => {
  assert.equal(parseEvalArgs(['--effort', 'default']).effort, null);
});

test('parseEvalArgs: rejects a bad --effort and a missing --model', () => {
  assert.throws(() => parseEvalArgs(['--effort', 'tiny']), /--effort must be one of/);
  assert.throws(() => parseEvalArgs(['--effort']), /--effort must be one of/);
  assert.throws(() => parseEvalArgs(['--model']), /--model needs a model id/);
  assert.throws(() => parseEvalArgs(['--model', '--runs', '2']), /--model needs a model id/);
});

test('runFileName: runs on the same day with different settings or times do not collide', () => {
  const run = { date: '2026-11-29T19:37:18.343Z', model: 'claude-sonnet-5-5', effort: 'low' as const };
  const names = [
    runFileName(run),
    runFileName({ ...run, effort: null }),
    runFileName({ ...run, model: 'claude-sonnet-4-6' }),
    runFileName({ ...run, date: '2026-11-29T20:00:00.000Z' }),
  ];
  assert.equal(new Set(names).size, names.length);
  assert.equal(names[0], '2026-11-29T19-37-18-343Z-claude-sonnet-5-5-low.json');
  assert.equal(names[1], '2026-11-29T19-37-18-343Z-claude-sonnet-5-5-default.json');
});

test('runFileName: a model id with path separators stays one file in evals/runs', () => {
  const run = { date: '2026-11-29T19:37:18.343Z', effort: 'low' as const };
  assert.equal(
    runFileName({ ...run, model: 'us.anthropic/claude-sonnet-5-5' }),
    '2026-11-29T19-37-18-343Z-us.anthropic_claude-sonnet-5-5-low.json'
  );
  assert.ok(!runFileName({ ...run, model: '../../x' }).includes('/'));
  assert.ok(!runFileName({ ...run, model: 'a\\b' }).includes('\\'));
});

test('parseEvalArgs: rejects non-positive or non-numeric --runs', () => {
  for (const bad of ['0', '-1', 'abc', '2x']) {
    assert.throws(() => parseEvalArgs(['--runs', bad]), /--runs must be a positive integer/, bad);
  }
});

test('parseEvalArgs: rejects --runs with no value', () => {
  assert.throws(() => parseEvalArgs(['maria', '--runs']), /--runs must be a positive integer/);
});

test('eligibleSetsMatch: order-insensitive equality across attempts', () => {
  assert.equal(eligibleSetsMatch([out(['a', 'b']), out(['b', 'a'])]), true);
  assert.equal(eligibleSetsMatch([out(['a', 'b']), out(['a'])]), false);
  assert.equal(eligibleSetsMatch([out(['a'])]), true); // single attempt = stable
});
