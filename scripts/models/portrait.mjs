import sharp from 'sharp';
import { cord, oval, surface, loft, wood, profile, tau } from './mesh.mjs';

export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t));
export const arch = (t) => Math.sqrt(Math.max(0, 1 - t * t));
// Reflect a strip of uninterrupted knit around the hidden parts of a design.
export const repeat = (x, a, b) => a + Math.abs(x - 2 * (b - a) * Math.round(x / (2 * (b - a))));

// All patterns are drafted in a common 555 by 692 portrait frame. Keep the
// original resolution in the texture, even for higher resolution portraits.
export async function portrait(id, centre, scale) {
  const fabric = await sharp('public/images/' + id + '.webp')
    .jpeg({ quality: 97, chromaSubsampling: '4:4:4' })
    .toBuffer();
  const point = ([x, y, z]) => [(x - centre) / scale, (692 - y) / scale, z / scale];
  // A pattern returns [x,y,depth, optional texture x, optional texture y].
  function panel(nx, ny, pattern, closed = false) {
    let uv;
    surface(
      fabric,
      nx,
      ny,
      (u, v) => {
        const p = pattern(u, v);
        uv = [(p[3] ?? p[0]) / 555, (p[4] ?? p[1]) / 692];
        return point(p);
      },
      closed,
      () => uv,
    );
  }
  // A seam at each side lets us continue the textile across the back
  // independently, without repeating buttons or front appliqués.
  function wrap(nx, ny, pattern) {
    for (const front of [true, false])
      panel(nx, ny, (u, v) => {
        const t = (u - 0.5) * Math.PI;
        return pattern(front ? t : Math.PI - t, v, front);
      });
  }
  const piping = (mat, path, r, loop = false) => cord(mat, path.map(point), r / scale, loop);
  const ball = (mat, p, r, n = 24) =>
    oval(
      mat,
      point(p),
      r.map((size) => size / scale),
      0,
      0,
      n,
    );
  function form(rows, split = false, mat = '#e3cbb0') {
    if (split) {
      const section = profile(rows);
      // A centre seam separates the two leg forms below the hip.
      surface(
        mat,
        128,
        96,
        (u, v) => {
          const t = tau * u,
            y = mix(692, rows[0][0], v);
          const [w, d] = section(y);
          const x = w * Math.sin(t);
          const crease = clamp((y - 536) / 114) * Math.exp(-((x / 35) ** 2));
          return point([centre + x, y - 55 * crease ** 6, Math.cos(t) * d * (1 - 0.86 * crease)]);
        },
        true,
      );
      for (const sign of [-1, 1]) ball(mat, [centre + sign * 76, 691, 0], [76, 2, 94], 48);
      return;
    }
    const [, w, d, z = 0] = rows.at(-1);
    loft(
      mat,
      rows.map(([y, a, b, c = 0]) => [(692 - y) / scale, a / scale, b / scale, c / scale]).reverse(),
      64,
      68,
    );
    ball(mat, [centre, rows.at(-1)[0], z], [w, 2, d], 64);
  }
  function cap(y, w) {
    ball(wood, [centre, y, 0], [w, w * 0.2, w], 40);
    ball('#774733', [centre, y - w * 0.13, 0], [w * 0.82, w * 0.14, w * 0.82]);
  }
  return { panel, wrap, piping, ball, form, cap };
}
