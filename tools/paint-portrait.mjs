// Sets assets/img/profile.jpg into a painted seascape: the sea and sky at the
// photo's edges are carried outward as watercolour strokes that run dry on the
// page. The photo itself is untouched away from its outer edge.
//
//   npm i --no-save sharp && node tools/paint-portrait.mjs
//
// The edge handling is tuned to this photo (square, open water on both sides).

import path from "node:path";
import { createRequire } from "node:module";
const sharp = createRequire(path.join(process.cwd(), "/"))("sharp");

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const img = path.join(root, "assets/img");
const S = 1024, L = 300, RIGHT = 900, W = L + S + RIGHT, H = S;

const { data: px } = await sharp(path.join(img, "profile.jpg")).resize(S, S).removeAlpha().raw().toBuffer({ resolveWithObject: true });

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, n = 4) { let v = 0, a = 0.5, s = 0; for (let k = 0; k < n; k++) { v += a * noise(x, y); s += a; x = x * 2.03 + 17; y = y * 2.03 + 9; a *= 0.5; } return v / s; }

// average colour of each row at the photo's left and right edges, lightly smoothed down the page
function profile(x0, x1) {
  const rows = [];
  for (let y = 0; y < S; y++) {
    const c = [0, 0, 0];
    for (let x = x0; x < x1; x++) for (let k = 0; k < 3; k++) c[k] += px[(y * S + x) * 3 + k];
    rows.push(c.map((v) => v / (x1 - x0)));
  }
  return rows.map((_, y) => [0, 1, 2].map((k) => {
    let v = 0, n = 0;
    for (let d = -2; d <= 2; d++) if (rows[y + d]) { v += rows[y + d][k]; n++; }
    return v / n;
  }));
}
const left = profile(0, 60), right = profile(1002, 1022);
const at = (rows, y, k) => { y = clamp(y, 0, S - 1.001); const i = Math.floor(y), f = y - i; return rows[i][k] * (1 - f) + rows[i + 1][k] * f; };
const HORIZON = 535;

const out = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y++) {
  // how far in from each side the photo may be painted over without touching the figure
  const inL = 110, inR = 100 - 84 * smooth(700, 900, y);
  for (let x = 0; x < W; x++) {
    const sx = x - L, o = (y * W + x) * 4;
    const wob = (fbm(x / 70, y / 16, 3) - 0.5);
    const paint = Math.max(1 - smooth(0, inL, sx + wob * 90), smooth(S - inR, S, sx + wob * inR * 0.8), sx < 0 || sx >= S ? 1 : 0);

    const rows = sx < S / 2 ? left : right;
    const near = Math.min(1, Math.abs(y - HORIZON) / 60);            // the horizon stays level
    const sea = y > HORIZON;
    const drift = near * (fbm(x / (sea ? 190 : 260), y / (sea ? 22 : 60) + 40) - 0.5) * (sea ? 90 : 190);
    let ys = y + drift;
    ys = sea ? Math.max(ys, HORIZON + 4) : Math.min(ys, HORIZON - 6);
    // layered washes: a soft field cut into glazes, each with a slightly darker lip
    const f = fbm(x / (sea ? 150 : 210) + 7, y / (sea ? 15 : 55) + 3) * 5;
    const step = Math.floor(f) + smooth(0.0, 0.16, f % 1), lip = Math.exp(-(((f % 1) - 0.12) ** 2) / 0.004);
    const glaze = (step - 2.5) * (sea ? -13 : -8) - lip * (sea ? 9 : 5);
    const grain = (hash(x, y) - 0.5) * 7 + (noise(x / 2.2, y / 2.2) - 0.5) * 10;

    const away = sx < 0 ? -sx / L : sx > S ? (sx - S) / RIGHT : 0;
    const p = sx < 0 ? 0 : Math.min(S - 1, sx);
    for (let k = 0; k < 3; k++) {
      let c = at(rows, ys, k) + glaze + grain;
      c = c + (255 - c) * 0.22 * away;
      out[o + k] = clamp(c * paint + px[(y * S + p) * 3 + k] * (1 - paint), 0, 255);
    }

    // where the brush lifts: long dry strokes at the ends, a torn wet edge top and bottom
    const stroke = 0.5 + (fbm(x / 300 + 3, y / 13, 3) * 0.65 + fbm(x / 90, y / 60, 3) * 0.35 - 0.5) * 2.3;
    const endT = sx < 0 ? smooth(0.0, 0.95, away) : smooth(0.12, 0.98, away);
    let a = sx >= 0 && sx < S ? 1 : smooth(-0.03, 0.03, stroke - (endT * 2.1 - 0.75));
    const lift = 34 * fbm(x / 150, 5, 3) + 7 * fbm(x / 26, 9, 3) + 90 * endT * fbm(x / 160, 2, 3);
    a *= smooth(-1.5, 1.5, y - lift * 0.9) * smooth(-1.5, 1.5, H - 1 - y - lift * 0.7);
    if (x < 4 || x > W - 5) a = 0;
    out[o + 3] = Math.round(a * 255);
  }
}
const art = sharp(out, { raw: { width: W, height: H, channels: 4 } });
for (const w of [1100, W]) {
  await art.clone().resize({ width: w }).webp({ quality: 82, alphaQuality: 90 }).toFile(path.join(img, `portrait-${w}.webp`));
}
console.log(`portrait\t${W}x${H}\tphoto starts at x=${L}`);
