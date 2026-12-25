import { CatmullRomCurve3, Vector3 } from 'three';
import { fitting } from './summer.mjs';
import { mix, repeat } from './portrait.mjs';
import { profile, save } from './mesh.mjs';
const { PI, sin, cos, abs } = Math;

// Curves along the actual scallops of each cup. Left and right are
// mirrored in shape but use the yarn from their own half of the photo.
const shellEdge = [
  [184, 163],
  [198, 168],
  [205, 183],
  [221, 181],
  [232, 191],
  [234, 204],
  [248, 211],
  [251, 227],
  [247, 232],
  [260, 240],
  [260, 254],
  [250, 264],
  [247, 276],
  [228, 284],
  [214, 284],
  [188, 292],
  [167, 289],
  [148, 287],
  [135, 276],
  [134, 269],
  [119, 259],
  [116, 244],
  [125, 229],
  [120, 218],
  [125, 207],
  [136, 203],
  [141, 188],
  [152, 180],
  [164, 181],
  [171, 169],
];
const cherryEdge = [
  [181, 115],
  [196, 122],
  [195, 132],
  [209, 136],
  [213, 148],
  [207, 154],
  [224, 162],
  [228, 173],
  [218, 188],
  [240, 195],
  [244, 207],
  [240, 220],
  [258, 230],
  [260, 244],
  [249, 258],
  [151, 274],
  [136, 271],
  [135, 258],
  [119, 246],
  [117, 232],
  [128, 217],
  [116, 201],
  [120, 190],
  [143, 181],
  [138, 160],
  [147, 145],
  [164, 145],
  [169, 126],
];

function cup(kit, side, shell) {
  const { panel, cx, depth } = kit;
  const curve = new CatmullRomCurve3(
    (shell ? shellEdge : cherryEdge).map(([x, y]) => new Vector3(x, y, 0)),
    true,
  );
  const midX = shell ? 186 : 185,
    midY = shell ? 235 : 212;
  panel(
    112,
    24,
    (u, v) => {
      const p = curve.getPoint(u),
        r = 1 - 0.999 * v;
      const x = mix(midX, p.x, r),
        y = mix(midY, p.y, r);
      const world = cx + side * (cx - x);
      const z = depth(world, y, 11) + 35 * (1 - r * r);
      const sx = side < 0 ? x : 2 * cx - x;
      return [world, y, z, mix(cx + side * (cx - midX), sx, 0.953), mix(midY, y, 0.946)];
    },
    true,
  );
}

function bow({ piping, ball }, p, color, side) {
  const [x, y, z] = p;
  const path = (points) =>
    piping(
      color,
      points.map(([a, b, c]) => [x + a * side, y + b, z + c]),
      4,
    );
  ball(color, p, [10, 10, 10]);
  path([
    [0, 0, 0],
    [30, -2, 15],
    [55, 18, 22],
    [49, 33, 26],
    [22, 22, 23],
    [0, 0, 0],
    [8, 31, 26],
    [2, 59, 43],
    [-12, 51, 46],
    [-8, 25, 34],
    [0, 0, 0],
  ]);
  for (const i of [0, 1]) {
    path([
      [0, 0, 0],
      [17 + i * 9, 46, 40],
      [24 + i * 12, 103, 54],
      [30 + i * 13, 190 - i * 48, 67],
    ]);
    ball(color, [x + (30 + i * 13) * side, y + 190 - i * 48, z + 67], [5, 8, 5]);
  }
}

function bottom(kit, shell, color) {
  const { panel, cx, depth, piping } = kit;
  const high = shell ? 494 : 463,
    knotY = high - 33,
    low = shell ? 657 : 646;
  const hip = kit.section(knotY)[0] + 10;
  const contour = profile(
    shell
      ? [
          [0, 517, 658],
          [18, 522, 651],
          [36, 525, 633],
          [57, 511, 607],
          [74, 505, 578],
          [93, 490, 550],
          [105, 489, 530],
          [111, 499, 509],
        ]
      : [
          [0, 499, 646],
          [17, 498, 632],
          [36, 494, 602],
          [54, 490, 575],
          [74, 482, 538],
          [92, 468, 510],
          [103, 466, 480],
        ],
  );
  function panelPoint(u, v, front) {
    const s = 2 * u - 1;
    if (front) {
      const offset = s * (shell ? 111 : 103);
      const [waist, leg] = contour(abs(offset));
      const scallop = sin(PI * abs(s)) * cos(6 * PI * s);
      const y = mix(leg + scallop * 7, waist, v);
      const x = cx + offset;
      const z =
        depth(x, y, 10) * (1 - 0.68 * Math.exp(-((offset / 31) ** 2)) * Math.max(0, (y - 548) / 111)) +
        5 * sin(v * PI);
      return [x, y, z, cx + offset * 0.976, mix(leg - 7, waist + 6, v)];
    }
    const y = mix(low - 6 * s * s, high + (1 - s * s) * (shell ? 28 : 37), v);
    const w = mix(11, 119, v);
    const x = cx + w * s;
    const z =
      depth(x, y, 10) * (1 - 0.68 * Math.exp(-(((x - cx) / 31) ** 2)) * Math.max(0, (y - 548) / 111)) +
      5 * sin(v * PI);
    const sx = repeat(x - cx, cx - 29, cx + 29);
    const sy = repeat(y, 544, 580);
    return [x, y, -z, sx, sy];
  }
  for (const front of [true, false]) {
    panel(96, 42, (u, v) => panelPoint(u, v, front));
    if (!front) {
      for (const u of [0, 1]) {
        piping(
          color,
          Array.from({ length: 64 }, (_, i) => panelPoint(u, i / 63, false)),
          4,
        );
      }
      piping(
        color,
        Array.from({ length: 64 }, (_, i) => panelPoint(i / 63, 1, false)),
        4,
      );
    } else
      for (const v of [0, 1]) {
        piping(
          shell ? color : '#fa9693',
          Array.from({ length: 96 }, (_, i) => panelPoint(i / 95, v, true)),
          shell ? 4.5 : v ? 3 : 6,
        );
      }
    for (const side of [-1, 1]) {
      const start = panelPoint((side + 1) / 2, 1, front);
      const end = [cx + side * hip, knotY, 0];
      piping(
        color,
        Array.from({ length: 15 }, (_, i) => {
          const q = i / 14;
          const x = mix(start[0], end[0], q),
            y = mix(start[1], end[1], q);
          const z = Math.max(depth(x, y, 10), start[2] * (front ? 1 : -1) * Math.sqrt(1 - q));
          return [x, y, (front ? 1 : -1) * z];
        }),
        4.5,
      );
      if (front) bow(kit, end, color, side);
    }
  }
  panel(16, 24, (u, v) => {
    const a = panelPoint(0.45 + 0.1 * u, 0, true);
    return [a[0], a[1] + 3 * sin(v * PI), a[2] * cos(v * PI), a[3], a[4] - v * 13];
  });
}

export async function swimwear() {
  for (const shell of [true, false]) {
    const id = shell ? 'shell-bikini' : 'cherry-bikini',
      cx = shell ? 277 : 281;
    const kit = await fitting(
      id,
      cx,
      9.8,
      shell
        ? [
            [10, 50, 52],
            [55, 61, 59],
            [96, 181, 81],
            [139, 189, 91],
            [214, 153, 101],
            [270, 132, 100],
            [357, 108, 83],
            [399, 109, 86],
            [464, 140, 104],
            [557, 163, 115],
            [692, 153, 113],
          ]
        : [
            [-6, 54, 53],
            [27, 72, 60],
            [72, 198, 87],
            [106, 199, 90],
            [192, 152, 104],
            [256, 131, 99],
            [361, 101, 80],
            [430, 135, 98],
            [536, 169, 121],
            [692, 158, 114],
          ],
    );
    const { piping, section, depth } = kit;
    const color = shell ? '#315878' : '#940b24';
    const band = shell ? 270 : 250;
    const [w, d] = section(band);
    const belt = Array.from({ length: 100 }, (_, i) => {
      const t = (i * PI) / 50;
      return [cx + (w + 6) * sin(t), band, (d + 6) * cos(t)];
    });
    piping(color, belt, 4.2, true);
    for (const side of [-1, 1]) {
      cup(kit, side, shell);
      const y = shell ? 172 : 122,
        top = shell ? 39 : 7;
      const strap = Array.from({ length: 17 }, (_, i) => {
        const h = mix(y, top, i / 16),
          x = cx + side * mix(98, 56, i / 16);
        return [x, h, Math.max(14, depth(x, h, 7))];
      });
      strap.push([cx + side * 65, top, -18], [cx + side * 45, top, -53], [cx, top, -67]);
      piping(color, strap, 4);
    }
    bottom(kit, shell, color);
    await save(id);
  }
}
