// Rebuild the illustrative models with node scripts/models/designs.mjs
import sharp from 'sharp';
import { ife } from './ife.mjs';
import {
  tau,
  surface,
  ring,
  loft,
  profile,
  oval,
  cord,
  around,
  yarn,
  save,
  gold,
  wood,
  linen,
} from './mesh.mjs';
const { sin, cos, abs, max, PI } = Math;
const cream = '#fff1cf',
  blue = '#285780',
  cocoa = '#603425',
  pink = '#ff9d9a';
const sides = [-1, 1];
const repeat = (x, y) => (u, v) => [u * x, (1 - v) * y];
const band = (y, h, color) => `<rect width="100%" y="${y}" height="${h}" fill="${color}"/>`;
function stripes(colors, h = 20) {
  return yarn(
    colors[0],
    160,
    h * colors.length,
    colors.map((c, i) => band(h * i, h, c)).join(''),
    12,
    Math.round((h * colors.length) / 13),
  );
}
function pedestal(bottom, top, r) {
  oval(wood, [0, bottom + 0.8, 0], [r, 0.8, r], 0, 0, 48);
  oval(gold, [0, bottom + 1.3, 0], [r * 0.92, 0.55, r * 0.92], 0, 0, 48);
  cord(
    gold,
    [
      [0, bottom + 1, 0],
      [0, top, 0],
    ],
    1.45,
  );
}
const form = profile([
  [-2, 17, 11],
  [4, 19, 12],
  [15, 19.7, 13.5],
  [25, 16.8, 11.8],
  [34, 13.4, 9.8],
  [41, 14.2, 10.4],
  [49, 16.4, 11.1],
  [55, 17.6, 12.4],
  [64, 18.5, 10.6],
  [69, 19, 9.4],
  [71, 16.5, 8.6],
  [74, 7, 7],
  [76, 6.4, 6.4],
  [81, 6.4, 6.4],
]);
function body(t, y, pad = 0) {
  const [w, d] = form(y);
  const bust = Math.exp(-(((y - 55) / 5.3) ** 2)) * max(0, cos(t)) ** 2 * (1.3 + 2.6 * sin(t * 3) ** 2);
  return [(w + pad) * sin(t), y, (d + pad) * cos(t) + bust];
}
function mannequin(cut, base = cut - 11) {
  ring(linen, cut, 81, bodyPoint, 64, 64);
  function bodyPoint(t, y) {
    return body(t, y);
  }
  const [w, d] = form(cut);
  oval(linen, [0, cut, 0], [w, 0.6, d], 0, 0, 48);
  oval(wood, [0, 81, 0], [6.7, 1.2, 6.7], 0, 0, 40);
  oval(gold, [0, 82, 0], [5.4, 0.45, 5.4], 0, 0, 32);
  oval(wood, [0, 83.4, 0], [2, 2, 2]);
  pedestal(base, cut + 1, 13);
}
function head() {
  loft(linen, [
    [0, 8, 6, 0],
    [3, 6, 5, 0],
    [10, 5.2, 5, -1],
    [14, 5.4, 6.6, 0.5],
    [17, 6.8, 8.6, 0.9],
    [23, 8.5, 10, 1],
    [31, 8, 9, 0],
    [35, 4, 6, 0],
    [36, 0.1, 0.1, 0],
  ]);
  oval(gold, [0, 0, 0], [8.6, 0.6, 6.7], 0, 0, 36);
}
for (const [id, colour] of Object.entries({
  'ruby-beanie': '#9d0f2c',
  'onyx-beanie': '#232127',
  'petal-beanie': '#ff9ea9',
  'nova-beanie': '#14234b',
})) {
  head();
  const rib = await yarn(
    colour,
    216,
    168,
    Array.from(
      { length: 6 },
      (_, i) => `<rect x="${36 * i + 10}" width="15" height="168" fill="black" opacity=".35"/>`,
    ).join(''),
    12,
    12,
  );
  for (const cuff of [false, true]) {
    const radius = profile(
      cuff
        ? [
            [20, 10],
            [21, 11],
            [26, 11.3],
            [27, 10.6],
          ]
        : [
            [21, 10],
            [29, 10],
            [35, 8.5],
            [38, 5.5],
            [39, 0.1],
          ],
    );
    ring(
      rib,
      cuff ? 20 : 21,
      cuff ? 27 : 39,
      (t, y) => {
        const r = radius(y)[0] * (1 + 0.026 * cos(36 * t));
        return [sin(t) * r, y + 2 * cos(t) * Math.min(1, (39 - y) / 6), cos(t) * r * 1.16 + 0.6];
      },
      144,
      24,
      repeat(6, cuff ? 0.9 : 2.5),
    );
  }
  if (id === 'petal-beanie') {
    for (const t of [-0.66, 0, 0.66]) {
      const x = 11.6 * sin(t),
        y = 23.5 + 2 * cos(t),
        z = 13.4 * cos(t) + 0.6;
      for (let i = 0; i < 6; i++) {
        const a = (tau * i) / 6,
          offset = 1.28 * sin(a);
        oval(
          cream,
          [x + cos(t) * offset, y + 1.28 * cos(a), z - sin(t) * offset],
          [0.72, 1.1, 0.64],
          -a,
          t,
        );
      }
      oval('#efa914', [x + 0.55 * sin(t), y, z + 0.55 * cos(t)], [0.81, 0.81, 0.6], 0, t);
    }
  }
  if (id === 'nova-beanie') {
    const sky = '#91bdec',
      star = await yarn(sky);
    const patch = (t, r) => {
      const a = -0.51 + (sin(t) * r) / 11.7;
      return [11.8 * sin(a), 23.5 + cos(t) * r + 2 * cos(a), 13.6 * cos(a) + 0.6];
    };
    const outline = around((t) => patch(t, Math.cos(t * 5) > 0 ? 3.1 : 1.55), 10);
    surface(
      star,
      10,
      8,
      (u, v) => patch(tau * u, 0.01 + v * (cos(5 * tau * u) > 0 ? 3.09 : 1.54)),
      true,
    );
    cord(sky, outline, 0.34, true);
    oval(sky, [0, 41.6, 0.6], [3.9, 3.8, 3.9]);
    // Short tufts distributed around the crown using the golden angle.
    for (let i = 0; i < 220; i++) {
      const h = 1 - (2 * i) / 220,
        a = i * 2.399963,
        r = Math.sqrt(1 - h * h);
      oval(
        i % 3 === 0 ? '#aed0ef' : sky,
        [3.7 * r * sin(a), 41.6 + 3.7 * h, 0.6 + 3.7 * r * cos(a)],
        [0.58, 0.79, 0.58],
        i,
        0,
        8,
      );
    }
  }
  await save(id);
}

head();
const lemon = '#ffd353',
  sun = await stripes([lemon, cream], 50);
loft(cream, [
  [36, 8, 9],
  [37, 0.01, 0.01],
]);
const dome = profile([
  [24, 11],
  [31, 10.4],
  [35, 9],
  [36, 7.8],
  [37, 0.05],
]);
ring(
  sun,
  24,
  37,
  (t, y) => [sin(t) * dome(y)[0], y, cos(t) * dome(y)[0] * 1.1 + 0.5],
  64,
  36,
  repeat(7, 2),
);
function brim(t, r) {
  const s = (r - 10.9) / 6;
  return [sin(t) * r, 24 - 3 * s + 2 * sin(8 * t) * s ** 2 + 2 * s * cos(t), cos(t) * r * 1.1 + 0.5];
}
ring(sun, 17, 10.9, brim, 128, 12, repeat(9, 1.2));
cord(
  cream,
  around((t) => brim(t, 17), 100),
  0.35,
  true,
);
await save('sunny-bucket-hat');

const moss = '#777643',
  rust = '#ce572a',
  navy = '#182343';
// The texture coordinates below sample straight sections of the actual
// colourwork, away from the placket and buttons. Mirror at the repeat edges.
const foldUV = (x) => Math.abs(x - 2 * Math.round(x / 2));
const portrait = (x, y) => [x / 555, y / 692];
for (const id of ['dune-shirt', 'moss-camp-shirt', 'bloom-cardigan', 'indigo-vest']) {
  const knit = await sharp('public/images/' + id + '.webp')
      .jpeg({ quality: 98, chromaSubsampling: '4:4:4' })
      .toBuffer(),
    vest = id === 'indigo-vest',
    bloom = id === 'bloom-cardigan',
    check = id === 'moss-camp-shirt';
  const trim = vest ? navy : check ? moss : cream;
  const edging = await yarn(trim);
  const hem = bloom ? 30 : vest ? 11 : 7;
  mannequin(bloom ? 10 : vest ? 6 : hem + 4, bloom ? 2 : hem - 10);
  const cut = profile([
    [6, 25, 16],
    [32, 22, 14],
    [50, 22.5, 17],
    [58, 23, 17],
    [66, 22.5, 14],
    [69, 22, 12],
    [72, 18, 10],
    [74, 11, 9],
    [75, 7.4, 7.6],
  ]);
  function shirt(t, y, pad = 0) {
    const [w, d] = cut(y);
    return [(w + pad) * sin(t), y, (d + pad) * cos(t)];
  }
  const collar = (t) => 75 - (vest ? 18 : 10) * max(0, 1 - abs(t) / 0.94);

  function swatch(u, v) {
    if (bloom) return portrait(185 + 99 * foldUV(u), 185 + 213 * foldUV(v));
    if (check) return portrait(175 + 76 * foldUV(u), 326 + 108 * foldUV(v));
    return portrait(316 + 35 * foldUV(u), 300 + 165 * foldUV(v));
  }
  // Leave a curved opening at each side of the vest.
  const armhole = (y) => 0.61 * Math.sqrt(max(0, 1 - ((y - 59) / 11.5) ** 2));
  for (const side of [0, 1]) {
    const panel = (u, v) => {
      const t = (u - 0.5 + side) * PI;
      const y = hem + v * (collar(t) - hem);
      const angle = t - (vest ? armhole(y) * (2 * u - 1) ** 5 : 0);
      return { angle, y };
    };
    surface(
      knit,
      96,
      72,
      (u, v) => {
        const { angle, y } = panel(u, v);
        return shirt(angle, y);
      },
      false,
      (u, v) => {
        const { angle, y } = panel(u, v);
        const offset = angle / PI - side;
        if (vest) {
          const x = 282 + (158 * Math.asin(sin(1.62 * PI * offset))) / (PI / 2);
          const py = 618 - (y - hem) * 7.7;
          return portrait(x, py < 240 ? 179 + 61 * foldUV((py - 179) / 61) : py);
        }
        if (bloom) {
          const x = offset * 6;
          const red = Math.floor(x) % 2 !== 0;

          return portrait((red ? 185 : 310) + foldUV(x) * 93, 185 + 210 * foldUV((y - hem) / 21 + 0.5));
        }
        if (check) return swatch(1.5 + offset * 8, 1.34 + (y - hem) / 12);
        return swatch(1 + offset * 14, (y - hem) / 22);
      },
    );
  }
  cord(
    trim,
    around((t) => shirt(t, hem), 64),
    0.7,
    true,
  );
  if (!vest) {
    for (const s of sides) {
      const sleeveEnd = bloom ? 14 : 43;
      const sleeve = (t, y) => {
        const r = bloom ? 8.3 + 2 * sin((PI * (y - 14)) / 58) : 10.2;
        const scale = Math.sqrt(max(0.0001, 1 - (max(0, y - 61) / 9) ** 2));
        return [
          s * (18 + (61 - y) * (bloom ? 0.27 : 0.47)) + sin(t) * r * scale,
          y + s * sin(t) * (bloom ? 1.7 : 4) * scale,
          cos(t) * r * scale,
        ];
      };
      ring(knit, sleeveEnd, 70, sleeve, 64, 48, (u, v) => {
        if (bloom) return portrait(185 + 94 * foldUV(4 * u + 0.5), 185 + 210 * foldUV(v * 2.6 + 0.45));
        return check ? swatch(u * 6, v * 2.3) : swatch(u * 12, v * 1.4);
      });
      ring(
        edging,
        sleeveEnd - 1,
        sleeveEnd + (bloom ? 1.5 : 1),
        (t, y) => {
          const [x, h, z] = sleeve(t, y);
          return [x + 0.5 * sin(t), h, z + 0.5 * cos(t)];
        },
        48,
        6,
        repeat(7, 0.5),
      );
    }
    surface(
      edging,
      8,
      26,
      (u, v) => {
        const y = hem + (65 - hem) * v;
        return shirt((u - 0.5) * 0.21, y, 0.65);
      },
      false,
      repeat(0.5, 7),
    );
    for (let y = hem + 6; y < 65; y += bloom ? 10 : 12) {
      const z = shirt(0, y)[2] + 1.2;
      oval(bloom || check ? cream : cocoa, [0, y, z], [1.32, 1.32, 0.52]);
      for (const s of sides) oval(wood, [s * 0.33, y, z + 0.5], [0.14, 0.14, 0.09]);
    }
    for (const s of sides) {
      surface(
        bloom ? knit : edging,
        36,
        10,
        (u, v) => {
          const t = s * (0.015 + u * (PI - 0.015) + v * 0.24 * (1 - u) ** 5);
          const edge = 67 - 6 * Math.max(0, 1 - abs(u - 0.095) / 0.095) + 3 * sin((u * PI) / 2);
          const y = (collar(t) + 3 * Math.sin(PI * u) ** 0.4) * (1 - v) + edge * v;
          return shirt(t, y, 1.1 + v);
        },
        false,
        bloom ? (u, v) => portrait(192 + 85 * foldUV(u * 5), 299 + 91 * v) : repeat(5, 1),
      );
    }
  } else {
    for (const [i, colour] of [rust, cream].entries())
      cord(
        colour,
        around((t) => shirt(t, hem + 4 + i * 1.1, 0.7)),
        0.6,
        true,
      );
    ring(edging, hem - 0.2, hem + 4, (t, y) => shirt(t, y, 0.5), 64, 6, repeat(12, 0.55));
    for (const [i, color] of [navy, rust, cream, navy].entries()) {
      cord(
        color,
        around((t) => {
          const a = t > PI ? t - tau : t;
          return shirt(a, collar(a) - i * 1.1, 0.5);
        }, 80),
        0.77,
        true,
      );
    }
    for (const s of sides) {
      oval(linen, [17 * s, 60, 0], [3.3, 9, 8]);
      for (const [i, color] of [navy, cream, rust, navy].entries()) {
        cord(
          color,
          around((t) => {
            const y = 59 + (11.5 + i * 0.78) * sin(t);
            return shirt(s * (PI / 2 + (0.61 + i * 0.062) * cos(t)), y, 0.6);
          }, 64),
          0.56,
          true,
        );
      }
    }
  }
  await save(id);
}

function flower(t, y, size) {
  const [x, , z] = body(t, y, 2.2);
  for (let i = 0; i < 9; i++) {
    const a = (tau * i) / 9,
      offset = size * 0.61 * sin(a);
    oval(
      cream,
      [x + cos(t) * offset, y + size * 0.61 * cos(a), z - sin(t) * offset],
      [size * 0.205, size * 0.46, 0.86],
      -a,
      t,
      10,
    );
  }
  oval('#ebb14b', [x + cos(PI / 2 - t), y, z + cos(t)], [size * 0.29, size * 0.29, 0.95], 0, t);
}
function backTie(y, color) {
  const depth = (h) => -form(h)[1] - 1.5;
  for (const s of sides) {
    cord(
      color,
      [
        [0, y, depth(y)],
        [s * 6, y + 1, depth(y) - 1],
        [s * 5, y - 2, depth(y - 2) - 1],
        [0, y, depth(y)],
      ],
      0.46,
    );
    const tail = Array.from({ length: 10 }, (_, i) => {
      const h = y - i * (1.32 + s * 0.24);
      return [s * (i * 0.36 + sin(i * 0.55)), h, depth(h) - 1];
    });
    cord(color, tail, 0.47);
  }
  oval(color, [0, y, depth(y)], [1, 0.9, 1.4]);
}
function bow([x, y, z], color, s) {
  const p = (a, b, c) => [x + s * a, y + b, z + s * c];
  for (const d of sides) {
    cord(color, [p(0, 0, 0), p(2, 1, d * 4), p(4, -2, d * 5), p(0, 0, 0)], 0.44);
    cord(color, [p(0, 0, 0), p(2, -5, d * 1.4), p(3, -14 + d * 2, d * 3)], 0.44);
  }
  oval(color, [x, y, z], [1, 0.9, 1]);
}
// The front panels follow the bust. Shoulder ties lead over the form to the nape.
for (const id of ['cocoa-halter', 'daisy-set', 'cherry-bikini', 'shell-bikini']) {
  const daisy = id === 'daisy-set',
    halter = id === 'cocoa-halter',
    shell = id === 'shell-bikini',
    swim = shell || id === 'cherry-bikini';
  const color = halter ? cocoa : shell ? blue : daisy ? '#95102d' : '#ba0d30';
  const fabric = halter ? await stripes([cocoa, cocoa, cream], 24) : await yarn(shell ? cream : color);
  mannequin(halter ? 26 : 0);
  if (!swim) {
    const hem = halter ? 34 : 42;
    ring(
      fabric,
      hem,
      50,
      (t, y, v) => body(t, y + (daisy ? 1.15 * cos(t * 14) * (1 - v) : 0), 1),
      96,
      20,
      repeat(9, halter ? 2 : 0.8),
    );
    if (halter) ring(await yarn(cocoa), 34, 38, (t, y) => body(t, y, 1.35), 64, 8, repeat(11, 0.5));
  } else {
    cord(
      color,
      around((t) => body(t, 49, 1.05)),
      0.5,
      true,
    );
    backTie(49, color);
  }
  for (const s of sides) {
    const cup = (u, v) => {
      const top = 0.56,
        half = (shell ? 0.64 : 0.7) * (1 - (shell ? 0.76 : 0.98) * v ** 1.5);
      const t = s * (top + 0.14 * (1 - v) + half * (2 * u - 1));
      const y = 49 + v * (shell ? 15 : 17) + (shell ? sin(u * PI) * 2 : 0) * v;
      return body(t, y, 1.35 + 0.4 * sin(v * PI));
    };
    surface(fabric, 32, 24, cup, false, repeat(2, halter ? 2 : 1.8));
    for (const edge of [0, 1]) {
      const points = Array.from({ length: 36 }, (_, i) => {
        const [x, y, z] = cup(edge, i / 35);
        return [x + (id === 'cherry-bikini' ? 0.8 * sin(i * 1.6) : 0), y, z + 0.2];
      });
      cord(shell ? blue : swim ? pink : color, points, swim ? 0.75 : 0.45);
    }
    const start = cup(0.5, 1);
    const strap = [
      start,
      [s * 9, 69, 9],
      [s * 7, 74, 7],
      [s * 7.1, 75, 0],
      [s * 5, 75, -5],
      [0, 74.5, -7.8],
    ];
    cord(color, strap, swim ? 0.53 : 1);
    if (halter)
      cord(
        cream,
        strap.map(([x, y, z]) => [x + s * 0.9, y, z + 0.55]),
        0.45,
      );
    if (daisy) flower(s * 0.78, 55, 4.9);
  }
  backTie(74.5, color);
  if (halter || daisy) flower(0, 50, halter ? 5.6 : 4.5);
  if (daisy) {
    const skirt = (t, y, v) => body(t, y + 1.3 * cos(14 * t) * (1 - v), 1.4 + 1.8 * (1 - v) ** 2);
    ring(fabric, 4, 30, skirt, 112, 32, repeat(11, 2.6));
    for (const v of [0, 1])
      cord(
        color,
        around((t) => skirt(t, 4 + 26 * v, v), 112),
        0.85,
        true,
      );
    for (const t of around((t) => t, 8)) flower(t, 19, 5);
  }
  if (swim) {
    // Two curved panels narrow between the thighs, with a separate tied hip cord.
    for (const back of [false, true]) {
      const panel = (u, v) => {
        const t = (back ? PI : 0) + (2 * u - 1) * (0.16 + (back ? 1.14 : 0.74) * v ** 1.3);
        return body(t, 1 + v * ((back ? 20 : 16) + 4 * (2 * u - 1) ** 2), 1.05);
      };
      surface(fabric, 32, 24, panel, false, repeat(3, 2));
      for (const edge of [0, 1]) {
        cord(
          shell ? blue : pink,
          Array.from({ length: 40 }, (_, i) => {
            const [x, y, z] = panel(edge, i / 39);
            return [x + (shell ? 0 : 0.65 * sin(i * 1.6)), y, z + (back ? -0.35 : 0.35)];
          }),
          0.72,
        );
      }
      cord(
        color,
        Array.from({ length: 33 }, (_, i) => panel(i / 32, 1)),
        0.55,
      );
      for (const s of sides) {
        const hip = [s * 20.6, 24, 0];
        cord(color, [panel(s < 0 !== back ? 0 : 1, 1), [s * 20, 24, back ? -4 : 6], hip], 0.5);
        if (!back) bow(hip, color, s);
      }
    }
    if (shell) {
      for (const t of [0, 0.68, -0.68]) {
        const y = t === 0 ? 5 : 50;
        for (let i = -3; i <= 3; i++) {
          const ray = (v) => body(t + i * v * 0.19, y + v * (15 - i * i * 0.84), 2.4);
          cord('#ffe9bc', [ray(0), ray(0.45), ray(1)], 1.22);
          const tip = ray(1);
          oval(blue, tip, [1.85, 1.6, 1.5]);
          oval(cream, [tip[0] + sin(t), tip[1] - 0.3, tip[2] + cos(t)], [1.42, 1.36, 1.12]);
        }
      }
    }
  }
  await save(id);
}

await ife();
{
  const hem = 1,
    coral = '#fb4965',
    colors = [coral, '#ff9597', '#ff9326', '#ffe664'];
  let design = '';
  for (let i = -1; i < 5; i++)
    design += `<path d="M0 ${i * 60} q20 -22 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 v90 H0Z" fill="${colors[(i + 4) % 4]}"/>`;
  const fabric = await yarn(coral, 240, 240, design, 24, 24);
  mannequin(1);
  function dress(t, y) {
    const wave = cos(20 * t) * max(0, 1 - (y - hem) / 4);
    if (y < 10) {
      const [x, , z] = body(t, 10, 1.35);
      const fold = (10 - y) * 0.22 * (1 + 0.32 * cos(t * 12));
      return [x + fold * sin(t), y + wave, z + fold * cos(t)];
    }
    return body(t, y + wave, 1.35);
  }
  ring(fabric, hem, 63, dress, 96, 86, repeat(6, 3));
  cord(
    coral,
    around((t) => dress(t, hem), 120),
    0.62,
    true,
  );
  cord(
    coral,
    around((t) => dress(t, 63)),
    0.65,
    true,
  );
  for (const s of sides) {
    surface(
      fabric,
      12,
      36,
      (u, v) => {
        const a = v * PI;
        const x = 12 + (u - 0.5) * 5;
        const y = 62.6 + (11.6 - 0.23 * (x - 10)) * sin(a);
        const z = profile([
          [0, 0],
          [0.35, 5.6],
          [0.66, 8.4],
          [1, 10.8],
        ])(abs(cos(a)))[0];
        return [s * x, y, Math.sign(cos(a)) * z * (1 - 0.035 * (x - 10))];
      },
      false,
      repeat(0.26, 1.7),
    );
  }
  await save('sorbet-mini');
}
