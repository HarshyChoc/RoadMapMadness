import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadProgressLocal, loadRoadmapIndex } from '../src/lib/roadmap/storage';

test('malformed local metadata and progress do not crash the roadmap view', () => {
  const values = new Map<string, string>();
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: { getItem: (key: string) => values.get(key) ?? null } } });
  try {
    values.set('cg:roadmaps:index', JSON.stringify([null, {}, { id: 'ok', title: 'Python', format_id: 'roadmap_v1', format_version: 1, created_at: '2026-09-09' }]));
    assert.deepEqual(loadRoadmapIndex().map((item) => item.id), ['ok']);
    values.set('cg:roadmap:ok:progress', JSON.stringify({ solved_problem_ids: [null], solved_by_date: { today: null }, notes_by_problem: { p1: 12 } }));
    assert.deepEqual(loadProgressLocal('ok'), { solved_problem_ids: [], solved_by_date: {}, notes_by_problem: {} });
  } finally {
    if (prior) Object.defineProperty(globalThis, 'window', prior);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});
