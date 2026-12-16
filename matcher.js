// Binary Dice similarity. Integral image rejects windows with incompatible ink counts.
function match(data, W, H, t, limit) {
  const { w, h, bits } = t,
    offsets = [];
  for (let i = 0; i < bits.length; i++)
    if (bits[i]) offsets.push(Math.floor(i / w) * W + (i % w));
  const n = offsets.length,
    stride = W + 1,
    sums = new Uint32Array(stride * (H + 1));
  if (!n) return [];
  for (let y = 0; y < H; y++) {
    let row = 0;
    for (let x = 0; x < W; x++) {
      const k = y * stride + x + 1;
      sums[k + stride] = sums[k] + (row += data[y * W + x]);
    }
  }
  const candidates = [],
    low = (n * limit) / (2 - limit),
    high = (n * (2 - limit)) / limit;
  // Evenly spaced probes cheaply skip unrelated marks in dense drawings.
  const probes = Array.from(
    { length: 24 },
    (_, i) => offsets[Math.floor((i * n) / 24)],
  );
  for (let y = 0; y <= H - h; y++)
    for (let x = 0; x <= W - w; x++) {
      const a = y * stride + x,
        b = a + h * stride,
        m = sums[b + w] - sums[b] - sums[a + w] + sums[a];
      if (m < low || m > high) continue;
      const base = y * W + x;
      let hits = 0;
      for (let j = 0; j < 24; j++) hits += data[base + probes[j]];
      if (hits < Math.floor(24 * limit * 0.55)) continue;
      let overlap = 0;
      for (let j = 0; j < n; j++) overlap += data[base + offsets[j]];
      const score = (2 * overlap) / (n + m);
      if (score >= limit) candidates.push({ x, y, w, h, score });
      if (candidates.length > 40000)
        throw Error("Too many candidates. Select a more distinctive symbol.");
    }
  const result = [],
    grid = new Map();
  for (const c of candidates.sort((a, b) => b.score - a.score)) {
    const gx = Math.floor(c.x / w),
      gy = Math.floor(c.y / h);
    let duplicate = false;
    for (let i = gx - 1; i <= gx + 1; i++)
      for (let j = gy - 1; j <= gy + 1; j++)
        if (
          grid
            .get(i + "," + j)
            ?.some(
              (p) =>
                Math.abs(p.x - c.x) < w * 0.65 &&
                Math.abs(p.y - c.y) < h * 0.65,
            )
        )
          duplicate = true;
    if (duplicate) continue;
    const key = gx + "," + gy;
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(c);
    result.push(c);
  }
  return result;
}
if (typeof self !== "undefined")
  self.onmessage = ({ data: { data, W, H, templates, limit } }) => {
    try {
      self.postMessage(
        templates.flatMap((t, id) =>
          match(data, W, H, t, limit).map((c) => ({ ...c, id })),
        ),
      );
    } catch (e) {
      self.postMessage({ error: e.message });
    }
  };
if (typeof module !== "undefined") module.exports = match;
