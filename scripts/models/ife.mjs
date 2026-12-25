import sharp from 'sharp';
import { cord, loft, oval, profile, surface, save, tau } from './mesh.mjs';
const { sin, cos, PI } = Math;

// Match the original 555 x 692 portrait. Cross-sections are traced from the hem,
// knee, hip, waist and bust, with depth estimated from a dress form.
export async function ife() {
  const lace = await sharp('public/images/ivory-maxi.webp')
    .jpeg({ quality: 98, chromaSubsampling: '4:4:4' })
    .toBuffer();
  const section = profile([
    [32, 58, 34],
    [60, 59, 42],
    [96, 62, 51],
    [110, 61, 55],
    [140, 52, 43],
    [166, 47, 37],
    [190, 53, 41],
    [225, 68, 49],
    [265, 75, 53],
    [300, 73, 52],
    [355, 64, 49],
    [400, 63, 46],
    [455, 68, 50],
    [515, 77, 57],
    [580, 83, 63],
    [636, 94, 71],
    [685, 102, 78],
  ]);
  const cm = 4.25;
  const height = (y) => (685 - y) / cm;
  // The side panels continue the stitch pattern, turning at each panel boundary.
  function skirt(u, v) {
    const t = (u - 0.5) * tau;
    const y = 102 + (1 - v) * 580;
    const [w, d] = section(y);
    const fold = Math.max(0, (y - 395) / 292) ** 2;
    const scallop = cos(t * 14);
    const radius = fold * (2.5 * scallop + 1.7 * sin(t * 9));
    const depth =
      d +
      radius +
      Math.exp(-(((y - 105) / 23) ** 2)) * Math.max(0, cos(t)) ** 2 * (4 + 9 * sin(t * 3) ** 2);
    const centre = 277 + ((y - 102) / 580) * -1.4;
    const local = Math.asin(sin(2 * t)) * 0.5;
    const sampleX = centre + (w - 3) * (sin(local) + 0.293 * ((local * 4) / PI) ** 5);
    return {
      pos: [((w + radius) * sin(t)) / cm, height(y + 5 * scallop * fold), (depth * cos(t)) / cm],
      uv: [sampleX / 555, Math.min(y, 677) / 692],
    };
  }
  surface(
    lace,
    128,
    120,
    (u, v) => skirt(u, v).pos,
    true,
    (u, v) => skirt(u, v).uv,
  );
  const ivory = '#ffeac7';
  cord(
    ivory,
    Array.from({ length: 168 }, (_, i) => skirt(i / 168, 0).pos),
    0.27,
    true,
  );

  // Scoop neckline, broad armholes and open shoulders. Each half uses the
  // corresponding strap in the original photo, joined over the shoulder.
  const shoulder = profile([
    [0, 0, 61.6, 102],
    [0.08, 0, 61, 96],
    [0.21, 24, 59, 90],
    [0.35, 34, 59, 81],
    [0.6, 40, 57, 60],
    [0.85, 41, 56, 39],
    [1, 42, 57, 32],
  ]);
  for (const side of [-1, 1])
    for (const face of [-1, 1]) {
      function strap(u, v) {
        const [inside, outside, y] = shoulder(v);
        const angle = (u * PI) / 2;
        const blend = Math.min(1, v * 4);
        const x = inside + (outside - inside) * ((1 - blend) * sin(angle) + blend * u);
        const [w, d] = section(y);
        const underArm = Math.max(0, 1 - (x / w) ** 2) ** 0.5;

        const depth =
          d * underArm +
          Math.max(0, face) *
            Math.exp(-(((y - 105) / 23) ** 2)) *
            underArm ** 3 *
            (4 + 9 * sin(Math.asin(Math.min(1, x / w)) * 3) ** 2);
        const bridge = Math.sqrt(Math.max(0, 1 - ((x - 2) / 79) ** 2)) * 38;
        const z = Math.max(depth, bridge * Math.min(1, v * 3)) * Math.min(1, Math.sqrt((1 - v) * 7));
        return {
          pos: [(side * x) / cm, height(y), (face * z) / cm],
          uv: [(277 + side * x) / 555, y / 692],
        };
      }
      surface(
        lace,
        40,
        40,
        (u, v) => strap(u, v).pos,
        false,
        (u, v) => strap(u, v).uv,
      );
      for (const edge of [0, 1])
        cord(
          ivory,
          Array.from({ length: 32 }, (_, i) => strap(edge, i / 31).pos),
          0.32,
        );
    }
  const canvas = '#dbb992';
  loft(
    canvas,
    [
      [height(155), 10, 7],
      [height(100), 13, 9],
      [height(67), 16.6, 8.7],
      [height(49), 17.8, 8.1],
      [height(40), 16.8, 7.7],
      [height(32), 10.4, 6.7],
      [height(25), 5.9, 5.3],
      [height(-1), 5.1, 5.1],
    ],
    64,
    60,
  );
  oval(canvas, [0, height(-1), 0], [5.1, 0.4, 5.1], 0, 0, 40);
  await save('ivory-maxi');
}
