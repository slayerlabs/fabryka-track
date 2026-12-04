import assert from "node:assert/strict";
import test from "node:test";
import { pointsPerSeries, reduceForRender } from "../frontend/src/pages/ChartReduce.ts";

const steps = (n) => Array.from({ length: n }, (_, i) => i + 1);

test("a series that logs every step is reduced below the render limit and keeps its ends and spikes", () => {
  const x = steps(20606);
  const y = x.map((s) => 3 + Math.sin(s / 50) * 0.1);
  y[3197] = 5.2; // the loss spike when Polish rows entered
  const out = reduceForRender(x, y);
  assert.ok(out.x.length <= 4002 && out.x.length === out.y.length);
  assert.equal(out.x[0], 1);
  assert.equal(out.x.at(-1), 20606);
  assert.ok(out.y.includes(5.2));
  assert.deepEqual(out.x, [...out.x].sort((a, b) => a - b));
});

test("short series are sent unchanged", () => {
  const x = steps(1000);
  const y = x.map((s) => s * 2);
  assert.deepEqual(reduceForRender(x, y), { x, y });
});

test("a zoomed view keeps full detail of the visible range plus one point past each edge", () => {
  const x = steps(20606);
  const y = x.map((s) => s);
  const out = reduceForRender(x, y, [10000, 12000]);
  assert.equal(out.x[0], 9999);
  assert.equal(out.x.at(-1), 12001);
  assert.equal(out.x.length, 2003);
});

test("twenty long series together stay within the 50,000-point request limit", () => {
  const x = steps(20606);
  const y = x.map((s) => 1 / s);
  const limit = pointsPerSeries(20);
  const total = Array.from({ length: 20 }, () => reduceForRender(x, y, undefined, limit).x.length).reduce((a, b) => a + b, 0);
  assert.ok(total <= 50000, `${total} points`);
  assert.equal(pointsPerSeries(1), 4000);
});
