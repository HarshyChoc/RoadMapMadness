import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { RoadmapSchema } from '../src/lib/roadmap/schema';
import { validateSemantic } from '../src/lib/roadmap/validateSemantic';
import { categoryStats, computeStreaks, emptyProgress, toggleSolved } from '../src/lib/roadmap/progress';

const sample = () => RoadmapSchema.parse(JSON.parse(readFileSync('public/roadmaps/sample_neetcode_style.json', 'utf8')));

test('bundled samples have valid shape and reference graphs', () => {
  for (const path of ['public/roadmaps/sample_neetcode_style.json', 'public/roadmaps/python_basics.json']) {
    validateSemantic(RoadmapSchema.parse(JSON.parse(readFileSync(path, 'utf8'))));
  }
});
test('rejects unsupported format/version instead of silently treating them as v1', () => {
  assert.equal(RoadmapSchema.safeParse({ ...sample(), format_version: 2 }).success, false);
  assert.equal(RoadmapSchema.safeParse({ ...sample(), format_id: 'unknown' }).success, false);
});
test('rejects duplicate ids and dangling references', () => {
  const data = sample();
  data.roadmap.categories.push(data.roadmap.categories[0]);
  assert.throws(() => validateSemantic(data), /Duplicate category/);
  const broken = sample(); broken.problems[0].category_id = 'missing';
  assert.throws(() => validateSemantic(broken), /invalid category_id/);
});
test('rejects category prerequisite cycles', () => {
  const data = sample(); const [a, b] = data.roadmap.categories;
  a.prereq_category_ids = [b.id]; b.prereq_category_ids = [a.id];
  assert.throws(() => validateSemantic(data), /Category graph contains a cycle/);
});
test('rejects problem prerequisite cycles that would make practice impossible', () => {
  const data = sample(); const [a, b] = data.problems;
  a.prereq_problem_ids = [b.id]; b.prereq_problem_ids = [a.id];
  assert.throws(() => validateSemantic(data), /Problem graph contains a cycle/);
});
test('recommended paths cannot repeat a category', () => {
  const data = sample(); data.roadmap.recommended_path = [data.roadmap.categories[0].id, data.roadmap.categories[0].id];
  assert.throws(() => validateSemantic(data), /Duplicate recommended_path/);
});
test('solving and unsolving are immutable and clean up streak buckets', () => {
  const initial = emptyProgress(); const solved = toggleSolved(initial, 'p1', '2026-09-09');
  assert.deepEqual(initial, emptyProgress());
  assert.deepEqual(solved.solved_by_date, { '2026-09-09': ['p1'] });
  assert.deepEqual(toggleSolved(solved, 'p1', '2026-09-10'), emptyProgress());
});
test('streaks bridge month boundaries and exclude empty days', () => {
  assert.deepEqual(computeStreaks({ '2026-08-30': ['a'], '2026-08-31': ['b'], '2026-09-01': ['c'], '2026-09-02': [] }, new Date(2026, 8, 1)), { current: 3, best: 3 });
});
test('a prerequisite category completes only when all its problems are solved', () => {
  const data = sample(); const first = data.roadmap.categories[0].id;
  const ids = data.problems.filter((p) => p.category_id === first).map((p) => p.id);
  assert.equal(categoryStats(data, new Set()).completed.has(first), false);
  assert.equal(categoryStats(data, new Set(ids)).completed.has(first), true);
});
