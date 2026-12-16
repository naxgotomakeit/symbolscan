const assert = require("node:assert/strict");
const match = require("./matcher.js");
const w = 9,
  h = 9,
  W = 100,
  H = 100;
const bits = Uint8Array.from(
  { length: w * h },
  (_, i) => +(i % 9 === 4 || Math.floor(i / 9) === 4),
);
const data = new Uint8Array(W * H);
for (const pos of [0, 3030, 9191])
  for (let i = 0; i < w * h; i++)
    data[pos + Math.floor(i / w) * W + (i % w)] = bits[i];
assert.deepEqual(
  match(data, W, H, { bits, w, h }, 0.78).map(({ x, y }) => [x, y]),
  [
    [0, 0],
    [30, 30],
    [91, 91],
  ],
);
data[4] = 0;
assert.equal(match(data, W, H, { bits, w, h }, 1).length, 2);
assert.equal(match(data, W, H, { bits, w, h }, 0.78).length, 3);
assert.deepEqual(match(data.fill(0), W, H, { bits, w, h }, 0.78), []);
console.log("Matcher tests passed");
