import { profile, save } from './mesh.mjs';
import { portrait, arch, mix, clamp, repeat } from './portrait.mjs';
const { abs, cos, sin, PI } = Math;

// Draft the visible dress form as well as the garment. Use the same
// cross-sections to position ties against the neck, back and hips.
export async function fitting(id, cx, scale, rows) {
  const kit = await portrait(id, cx, scale);
  kit.form(rows, id.endsWith('-bikini'));
  kit.cap(rows[0][0], rows[0][1]);
  const section = profile(rows);
  function depth(x, y, pad = 0) {
    const [w, d] = section(y);
    return (d + pad) * arch((x - cx) / (w + pad));
  }
  return { ...kit, cx, section, depth };
}

async function mini() {
  const id = 'sorbet-mini',
    cx = 278;
  const { wrap, panel, depth } = await fitting(id, cx, 8.6, [
    [19, 48, 49],
    [51, 55, 52],
    [73, 124, 68],
    [98, 164, 77],
    [139, 155, 82],
    [194, 119, 94],
    [258, 96, 75],
    [318, 82, 65],
    [404, 112, 83],
    [504, 134, 96],
    [692, 122, 94],
  ]);
  const section = profile([
    [134, 112, 95],
    [155, 120, 102],
    [193, 133, 116],
    [245, 111, 95],
    [300, 97, 76],
    [334, 101, 79],
    [399, 130, 98],
    [454, 148, 106],
    [526, 163, 113],
    [606, 174, 124],
    [672, 182, 133],
  ]);
  wrap(104, 110, (t, v) => {
    const s = sin(t),
      f = cos(t);
    const y = mix(671, 154 - 13 * s * s + 58 * s ** 10, v);
    const [w, d] = section(y);
    const fold = (1 - v) ** 2 * 2.6 * cos(15 * t);
    const hem = 4 * (1 - v) ** 24 * cos(28 * t);
    const bust = clamp(1 - ((y - 193) / 51) ** 2) * clamp(f) * 12 * sin(3 * t) ** 2;
    const a = Math.asin(s),
      sample = abs(a) < 1 ? s : Math.sign(s) * (0.84 - 0.61 * (abs(a) - 1));
    return [
      cx + (w + fold) * s,
      y + hem,
      (d + fold + bust) * f,
      cx + (w - 6) * sample,
      clamp(y, 160, 664),
    ];
  });
  // Broad straps pass over the shoulders and meet the back neckline.
  for (const side of [-1, 1]) {
    panel(16, 48, (u, v) => {
      const a = PI * v;
      const x = cx + side * (95 + 6 * sin(a)) + (u - 0.5) * 36;
      const y = 164 - 106 * sin(a) + 22 * (1 - sin(a)) ** 5 * (0.5 + side * (u - 0.5)) ** 3;
      const [w, d] = section(y);
      const z = mix(
        d * arch((x - cx) / w) - 4,
        Math.max(
          Math.abs(cos(a)) * (88 - 0.62 * (abs(x - cx) - 80)),
          depth(x, y, 8) * clamp((y - 58) / 12),
        ),
        clamp(sin(a) * 6),
      );
      return [x, y, Math.sign(cos(a)) * z, cx + side * 100 + (u - 0.5) * 27, clamp(y, 66, 157)];
    });
  }
  await save(id);
}

function skirt({ wrap }) {
  const section = profile([
    [381, 107, 87],
    [420, 128, 104],
    [497, 158, 124],
    [555, 174, 136],
    [643, 184, 154],
  ]);
  wrap(128, 72, (t, v, front) => {
    const f = cos(t),
      s = sin(t);
    const y = mix(618 + 21 * f + 12 * cos(14 * t), 392 + 8 * f - 6 * s * s, v);
    const [w, d] = section(y);
    const wave = 4 * cos(14 * t) * (1 - v) ** 2;
    const a = abs(Math.asin(s));
    const sx = 274 + (w - 5) * (a < 1.1 ? s : Math.sign(s) * (0.89 - 0.53 * (a - 1.1)));
    const textile = front && a < 1.18 ? sx : repeat((t - PI) * 159, 197, 356);
    // The back continues the openwork, clear of the front central daisy.
    const ty =
      front && a < 1.18
        ? clamp(y, 403, 617 - 24 * s * s)
        : y < 419
          ? repeat(y - 401, 405, 418)
          : repeat(y - 419, 558, 599);
    return [274 + (w + wave) * s, y, (d + wave) * f, textile, ty];
  });
}

// The two halters have different cup contours, underbust panels and straps.
async function halter(daisy) {
  const id = daisy ? 'daisy-set' : 'cocoa-halter',
    cx = daisy ? 274 : 280;
  const kit = await fitting(
    id,
    cx,
    daisy ? 7.9 : 12.7,
    daisy
      ? [
          [33, 37, 38],
          [84, 46, 43],
          [113, 147, 70],
          [155, 146, 81],
          [192, 127, 88],
          [235, 110, 84],
          [313, 84, 65],
          [353, 88, 68],
          [406, 106, 83],
          [518, 140, 104],
          [692, 127, 99],
        ]
      : [
          [23, 62, 63],
          [106, 78, 72],
          [165, 227, 99],
          [215, 241, 119],
          [319, 199, 134],
          [374, 176, 139],
          [446, 141, 114],
          [525, 126, 98],
          [592, 140, 108],
          [692, 182, 132],
        ],
  );
  const { wrap, panel, section, depth, piping } = kit;
  const outline = profile(
    daisy
      ? [
          [0, 217],
          [0.32, 167],
          [0.59, 138],
          [0.89, 170],
          [1, 226],
        ]
      : [
          [0, 355],
          [0.33, 272],
          [0.59, 221],
          [0.82, 263],
          [1, 358],
        ],
  );
  const fit = profile(
    daisy
      ? [
          [138, 127, 84],
          [191, 127, 102],
          [226, 125, 109],
          [256, 117, 101],
          [307, 99, 82],
          [333, 96, 78],
        ]
      : [
          [219, 198, 143],
          [311, 194, 171],
          [370, 196, 179],
          [443, 165, 141],
          [498, 145, 121],
          [546, 140, 115],
          [604, 153, 122],
        ],
  );
  const peak = daisy ? 141 : 222;
  const strap = daisy ? 4.5 : 16;
  const tieColor = daisy ? '#890729' : '#532d21';
  const band = daisy ? 222 : 354;
  wrap(112, 72, (t, v, front) => {
    const s = sin(t),
      f = cos(t);
    const bottom = daisy ? 322 + 8 * cos(12 * t) : 602 - 7 * s * s;
    const y = mix(bottom, front ? outline(abs(s))[0] : band, v);
    const [w, d] = fit(y);
    const a = abs(Math.asin(s));
    const sample = a < 1 ? s : Math.sign(s) * (0.84 - 0.62 * (a - 1));
    const fullness = front
      ? clamp(1 - ((y - band) / (daisy ? 66 : 116)) ** 2) * sin(t * 3) ** 2 * 24
      : 0;
    const flower = front
      ? 12 *
        clamp(
          1 - ((w * s) / (daisy ? 41 : 65)) ** 2 - ((y - (daisy ? 261 : 389)) / (daisy ? 40 : 64)) ** 2,
        )
      : 0;
    let tx = cx + (w - 6) * sample,
      ty = clamp(y + v ** 10 * 9, peak + 9, bottom - 12);
    if (!front) {
      tx = repeat((t - PI) * w, cx - 68, cx + 68);
      ty = daisy ? repeat(y - band, 298, 310) : repeat(y - band, 462, 590);
    }
    const back = section(y)[1] + 9;
    return [cx + w * s, y, (front ? d + fullness + flower : back) * f, tx, ty];
  });
  for (const side of [-1, 1]) {
    const x0 = cx + side * (daisy ? 76 : 115);
    const neckY = daisy ? 74 : 86;
    const neck = section(neckY)[0] + strap * 0.57;
    // From the front cup to the sides of the neck.
    panel(10, 36, (u, v) => {
      const x = mix(x0, cx + side * neck, v),
        y = mix(peak + 6, neckY, v);
      const z = Math.max(depth(x, y, 5), mix(daisy ? 68 : 116, 10, v));
      const turn = clamp(v ** 2 * 1.1);
      const sx = daisy ? mix(200, 228, v) : mix(162, 213, v);
      return [
        x + (u - 0.5) * strap * 2 * cos(turn * 1.35),
        y,
        z - side * (u - 0.5) * strap * 2 * sin(turn * 1.35),
        sx + (u - 0.5) * strap * 1.42,
        y,
      ];
    });
    piping(
      tieColor,
      Array.from({ length: 24 }, (_, i) => {
        const v = i / 23,
          x = mix(x0, cx + side * neck, v),
          y = mix(peak + 6, neckY, v);
        return [x, y, Math.max(depth(x, y, 5), mix(daisy ? 68 : 116, 10, v)) - 2];
      }),
      daisy ? 4 : 3,
    );
    piping(
      tieColor,
      [
        [cx + side * neck, neckY, 10],
        [cx + side * neck, neckY, -21],
        [cx + side * neck * 0.55, neckY, -neck * 0.93],
        [cx, neckY, -neck * 1.09],
      ],
      strap * 0.69,
    );
  }
  if (daisy) skirt(kit);
  await save(id);
}

export async function summer() {
  await mini();
  await halter(true);
  await halter(false);
}
