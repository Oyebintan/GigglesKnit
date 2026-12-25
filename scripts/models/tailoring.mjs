import { profile, save } from './mesh.mjs';
import { portrait, mix, clamp, repeat } from './portrait.mjs';
const { abs, cos, sin, PI } = Math;

// Neckline vertices (centre, collar seam, shoulder), body sections,
// sleeve sections (height, offset, half width, depth, cuff slope).
const patterns = [
  {
    id: 'dune-shirt',
    cx: 275,
    scale: 8.2,
    neck: [154, 46, 49, 126],
    hem: 656,
    sections: [
      [45, 166, 54],
      [123, 166, 81],
      [225, 151, 108],
      [352, 146, 107],
      [650, 170, 115],
    ],
    sleeve: [
      [104, 130, 3, 3, 0],
      [129, 133, 43, 57, 0],
      [182, 155, 52, 72, 12],
      [340, 211, 53, 65, 30],
    ],
    buttons: [178, 255, 341, 428, 518],
    placket: 274,
    swatch: [157, 247],
    trim: '#f7d29d',
  },
  {
    id: 'moss-camp-shirt',
    cx: 282,
    scale: 8.4,
    neck: [206, 52, 42, 130],
    hem: 682,
    sections: [
      [42, 179, 60],
      [130, 179, 90],
      [250, 169, 115],
      [394, 177, 121],
      [682, 202, 133],
    ],
    sleeve: [
      [103, 144, 4, 4, 0],
      [127, 147, 47, 63, 0],
      [201, 167, 54, 72, 18],
      [383, 208, 48, 74, 30],
    ],
    buttons: [245, 349, 464, 573],
    placket: 295,
    swatch: [216, 276],
    trim: '#6f632f',
  },
  {
    id: 'bloom-cardigan',
    cx: 285,
    scale: 8.5,
    neck: [178, 55, 46, 126],
    hem: 500,
    sections: [
      [46, 166, 58],
      [126, 166, 82],
      [229, 160, 115],
      [336, 150, 107],
      [498, 143, 97],
    ],
    sleeve: [
      [102, 126, 3, 3, 0],
      [131, 142, 41, 52, 0],
      [236, 176, 48, 60, 6],
      [383, 201, 47, 57, 6],
      [555, 210, 54, 54, 0],
      [675, 218, 48, 46, 0],
    ],
    buttons: [210, 294, 373, 458],
    placket: 296,
    swatch: [185, 275],
    trim: '#ffe0ba',
  },
  {
    id: 'indigo-vest',
    cx: 279,
    scale: 9,
    neck: [175, 59, 64, 134],
    hem: 671,
    sections: [
      [63, 200, 62],
      [134, 200, 86],
      [240, 181, 114],
      [306, 188, 119],
      [421, 168, 109],
      [580, 178, 114],
      [627, 170, 109],
      [671, 170, 108],
    ],
    buttons: [],
    swatch: [139, 240],
    trim: '#181935',
  },
];

function sleeves({ wrap }, item) {
  const { cx, sleeve, hem } = item;
  const section = profile(sleeve),
    bottom = sleeve.at(-1)[0];
  for (const side of [-1, 1]) {
    wrap(48, 68, (t, v) => {
      const y = mix(bottom, sleeve[0][0], v);
      const [x, w, d, tilt] = section(y);
      const s = sin(t),
        offset = side * s;
      const angle = Math.asin(s);
      const sample = Math.sign(angle) * repeat(abs(angle) * 0.94, 0, 0.8);
      const edge = (hem === 500 ? 3 * cos(18 * t) : 0) * (1 - v) ** 15;
      const tx = cx + side * x + w * sample + (hem === 500 && side < 0 ? 7 : 0);
      return [
        cx + side * x + w * s,
        y - tilt * offset + edge,
        cos(t) * d,
        tx,
        clamp(y - tilt * side * sample - 6 * (1 - v) ** 14, 125, bottom - 6 - tilt * side * sample),
      ];
    });
  }
}

export async function tailoring() {
  for (const item of patterns) {
    const { id, cx, scale, neck, hem, sections, placket, buttons, swatch, trim } = item;
    const kit = await portrait(id, cx, scale);
    const { form, cap, wrap, piping } = kit;
    const vest = !item.sleeve,
      cardigan = id === 'bloom-cardigan';
    const [vee, radius, top, shoulder] = neck;
    const section = profile(sections);
    const neckWidth = radius - 4;
    form([
      [14, neckWidth, neckWidth],
      [69, radius + 1, radius],
      [97, 86, 55],
      [132, vest ? 192 : 126, 65],
      [220, vest ? 183 : 130, 81],
      [264, vest ? 178 : 136, 86],
      [305, 138, 86],
      ...(cardigan
        ? [
            [420, 98, 76],
            [500, 114, 85],
            [584, 145, 108],
            [692, 148, 117],
          ]
        : vest
          ? [
              [628, 149, 88],
              [692, 155, 91],
            ]
          : []),
    ]);
    cap(14, neckWidth);
    const seam = Math.asin(radius / sections[0][1]);
    function bodice(t, v, front) {
      const s = sin(t),
        f = cos(t);
      const a = abs(Math.asin(clamp(s, -1, 1)));
      const high =
        a < seam
          ? mix(front ? vee : top + 10, top, a / seam)
          : mix(top, shoulder, (abs(s) - sin(seam)) / (1 - sin(seam)));
      const y = mix(hem, high, v);
      const [w, d] = section(y);
      const scallop = cardigan ? 3.3 * cos(32 * t) * (1 - v) ** 22 : 0;
      const x = cx + w * s;
      const collar = clamp(1 - abs(abs(x - cx) - 72) / 45) * clamp(1 - abs(y - 107) / 59);
      let relief = 0;
      if (front && !vest) {
        relief = collar * 18 + clamp(1 - abs(x - placket) / 18) * 4;
        for (const by of buttons)
          relief += 5 * clamp(1 - ((x - placket) / 11) ** 2 - ((y - by) / 11) ** 2);
      }
      const fold = sin(11 * t) * 2 * (1 - v) ** 3;
      const local = Math.sign(s) * (a < 1 ? sin(a) : 0.84147 - 0.65 * (a - 1));
      const opening = vest ? clamp(1 - ((y - 222) / 94) ** 2) * abs(s) ** 12 : 0;
      const sx = vest && y < 320 ? s * 0.986 : local;
      let tx = cx + (w - 3) * sx;
      let ty = clamp(y + v ** 14 * 8, top + 14, hem - 7);
      if (!front) {
        tx = vest ? cx + (w - 4) * sx : repeat(w * Math.asin(s) + (swatch[1] - swatch[0]), ...swatch);
        if (!vest && id !== 'dune-shirt') {
          // Mirror the other colour after each complete square.
          const stripe = swatch[1] - swatch[0];
          tx = repeat(w * Math.asin(s), swatch[0] - stripe, swatch[1]);
        }
        ty = y < 206 ? repeat(206 - y, 206, 315) : Math.min(y, hem - 8);
      }
      return [
        x + (fold - 8 * opening) * s,
        y + scallop,
        (d + relief + fold) * f + (front ? 1 : -1) * 48 * opening,
        tx,
        ty,
      ];
    }
    wrap(112, 96, bodice);
    // Reinforce the V and connect the front and rear shoulder seams.
    for (const side of [-1, 1]) {
      if (vest)
        for (const front of [true, false]) {
          const binding = Array.from({ length: 40 }, (_, i) =>
            bodice((side * PI) / 2, 1 - (0.34 * i) / 39, front),
          );
          piping(trim, binding, 3.2);
        }
      const edge = Array.from({ length: 25 }, (_, i) => bodice((side * seam * i) / 24, 1, true));
      piping(trim, edge, vest ? 4 : 2);
      kit.panel(32, 12, (u, v) => {
        const a = side * mix(seam, PI / 2 - 0.0005, u);
        const p = bodice(a, 1, true),
          q = bodice(PI - a, 1, false);
        return [p[0], p[1] - sin(v * PI) * 6, p[2] * (1 - v) + q[2] * v, p[3], p[4] + 40 * v];
      });
    }
    if (!vest) sleeves(kit, item);
    await save(id);
  }
}
