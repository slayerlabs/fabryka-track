// The render endpoint accepts at most 20,000 points per series (ChartSeries in metric_charts.py), and a chart is
// at most 1,600 px wide. Runs that log every step pass that limit, so each series is reduced before it is sent:
// the visible x range is kept, then every bucket of consecutive points keeps its lowest and highest value, so spikes
// stay visible. The hover readout still uses the full series held by the page.
export const RENDER_POINTS = 4000;

type Bounds = [number, number];

export function reduceForRender(
  x: number[],
  y: number[],
  xlim?: Bounds,
  limit: number = RENDER_POINTS,
): { x: number[]; y: number[] } {
  let start = 0;
  let end = x.length;
  if (xlim) {
    // Keep one point beyond each edge so lines still reach the border of a zoomed view.
    while (start < end && x[start] < xlim[0]) start++;
    while (end > start && x[end - 1] > xlim[1]) end--;
    start = Math.max(0, start - 1);
    end = Math.min(x.length, end + 1);
  }
  const count = end - start;
  if (count <= limit) return { x: x.slice(start, end), y: y.slice(start, end) };
  const buckets = Math.floor(limit / 2);
  const keep: number[] = [];
  for (let b = 0; b < buckets; b++) {
    const lo = start + Math.floor((b * count) / buckets);
    const hi = start + Math.floor(((b + 1) * count) / buckets);
    let min = lo;
    let max = lo;
    for (let i = lo + 1; i < hi; i++) {
      if (y[i] < y[min]) min = i;
      if (y[i] > y[max]) max = i;
    }
    keep.push(Math.min(min, max));
    if (max !== min) keep.push(Math.max(min, max));
  }
  // The first and last points fix the line's ends (at most two points over the limit).
  if (keep[0] !== start) keep.unshift(start);
  if (keep[keep.length - 1] !== end - 1) keep.push(end - 1);
  return { x: keep.map((i) => x[i]), y: keep.map((i) => y[i]) };
}
