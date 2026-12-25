import { profile, save, tau } from './mesh.mjs';
import { portrait, arch, clamp, mix, repeat } from './portrait.mjs';
const { PI, sin, cos } = Math;

function head({ form }, size = 1) {
  form(
    [
      [115, 8, 10],
      [150, 82, 92],
      [210, 126, 138],
      [295, 142, 157],
      [365, 132, 147, 12],
      [419, 109, 123, 29],
      [460, 79, 94, 45],
      [490, 46, 63, 68],
      [503, 15, 16, 98],
      [504, 4, 5, 99],
    ].map(([y, w, d, z]) => [y, w * size, d * size, z]),
  );
  form([
    [330, 87, 96, -14],
    [460, 85, 94, -14],
    [543, 85, 94, -14],
    [616, 101, 108, -13],
    [692, 145, 144, -11],
  ]);
}

// Crown height, cuff edges, radii, rib count and a plain interval on
// the folded band. Appliqués are carried only on the front of the cuff.
const beanies = [
  ['ruby', 22, 148, 286, 182, 198, 44, 157, 391, []],
  ['onyx', 24, 157, 288, 179, 198, 56, 157, 391, []],
  [
    'petal',
    22,
    156,
    296,
    181,
    198,
    48,
    203,
    232,
    [
      [158, 245, 42],
      [280, 226, 43],
      [400, 245, 42],
    ],
  ],
  ['nova', 99, 202, 333, 162, 182, 38, 252, 380, [[176, 270, 60]]],
];
export async function hats() {
  for (const [name, top, rim, hem, crown, width, ribs, lo, hi, badges] of beanies) {
    const id = name + '-beanie';
    const kit = await portrait(id, 277, 17);
    head(kit, name === 'nova' ? 0.94 : 1);
    const { panel, wrap } = kit;
    // Dome and rolled turn-up share a slanted base. The rib relief affects
    // the silhouette as well as the shading at grazing angles.
    const dome = (t, v) => {
      const angle = mix(0.002, PI / 2, v);
      const s = sin(angle),
        c = cos(angle);
      const x = sin(t),
        f = cos(t);
      const r = (crown + 1.7 * cos(t * ribs)) * s;
      const y = top + (rim + 100 - top) * (1 - c) - 64 * f * s * s;
      const tx = Math.asin(sin(2 * t)) * 0.515 * s * crown;
      return [
        277 + x * r,
        y,
        f * (r * 1.08),
        277 + tx,
        top + 7 + (rim - top - 16) * (1 - c) + 37 * (1 - arch(tx / crown)),
      ];
    };
    panel(160, 32, (u, v) => dome((u - 0.5) * tau, 1 - v), true);
    const roll = profile([
      [0, -92, -10],
      [0.055, -39, 3],
      [0.15, -14, 1],
      [0.3, -2, 0],
      [0.65, 1, 1],
      [0.93, -5, 3],
      [1, -26, 7],
    ]);
    wrap(104, 42, (t, v, front) => {
      const x = sin(t),
        f = cos(t);
      const [offset, dy] = roll(v);
      const slant = (1 - f) * (hem - rim) * 0.58;
      const y = mix(hem + slant, rim + slant * 0.73, v) + dy;
      const sx = 277 + (width - 12) * x;
      const row = clamp((v - 0.095) / 0.905);
      const sy = mix(
        hem - 7 + 70 * (1 - arch((sx - 277) / width)),
        rim + 6 + 57 * (1 - arch((sx - 277) / width)),
        row,
      );
      const face = front && Math.abs(t) < 1.03;
      const detail = face
        ? badges.reduce(
            (z, [bx, by, r]) => z + 11 * clamp(1 - ((sx - bx) / r) ** 2 - ((sy - by) / r) ** 2),
            0,
          )
        : 0;
      const r = width + offset + detail + 2.1 * cos(t * ribs);
      return [
        277 + x * r,
        y,
        f * r * 1.085,
        face ? sx : repeat((t - PI / 2) * width, lo, hi),
        face ? sy : mix(hem - 9, rim + 10, row),
      ];
    });
    if (name === 'nova') {
      // Cloud-blue pompom
      panel(
        96,
        48,
        (u, v) => {
          const t = tau * u,
            a = (v - 0.5) * 3.137;
          const r = 74 + 3 * cos(22 * t) * cos(33 * a) + 2 * sin(27 * t + 18 * a);
          return [
            277 + r * sin(t) * cos(a),
            86 - r * sin(a),
            r * cos(t) * cos(a),
            277 + 62 * sin(t) * cos(a),
            65 - 36 * sin(a),
          ];
        },
        true,
      );
    }
    await save(id);
  }
  await bucket();
}

async function bucket() {
  const id = 'sunny-bucket-hat',
    kit = await portrait(id, 277, 17);
  head(kit, 0.98);
  // Follow the bands of yellow and cream across the crown.
  const bands = profile([
    [0, 40, 2],
    [0.06, 46, 62],
    [0.17, 83, 113],
    [0.41, 121, 144],
    [0.66, 159, 154],
    [0.89, 200, 160],
    [1, 216, 165],
  ]);
  kit.panel(
    128,
    48,
    (u, v) => {
      const a = (u - 0.5) * tau,
        [y, w] = bands(1 - v);
      const x = Math.asin(sin(2 * a)) * 0.53 * w;
      return [
        277 + w * sin(a),
        y - 22 * cos(a) * (1 - v),
        cos(a) * w * 1.075,
        277 + 0.87 * x,
        45 + (y - 40) * 0.76 + 55 * (1 - arch(x / 166)),
      ];
    },
    true,
  );
  // A fluted brim slopes lower towards the back. Continue the two
  // yarn colours from clean rows above the folded edge.
  kit.panel(
    224,
    60,
    (u, v) => {
      const a = (u - 0.5) * tau,
        r = Math.min(1, (1 - v) * 1.1),
        wave = cos(13 * a + 0.94);
      const width = 165 + r * 89 + r * r * 19 * wave - 140 * Math.max(0, 0.09 - v);
      const y =
        216 - 22 * cos(a) + r * (168 - 78 * cos(a)) + r * r * 31 * wave + 6 * sin(PI * clamp(v / 0.09));
      const x = repeat(a * 232, -65, 65);
      const sy = r < 0.77 ? repeat(r * 186, 123, 149) : repeat(v * 152, 85, 108);
      return [277 + width * sin(a), y, width * cos(a) * 1.075, 277 + x, sy + 0.0014 * x * x];
    },
    true,
  );
  await save(id);
}
