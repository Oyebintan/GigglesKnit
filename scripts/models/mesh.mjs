// Dimensions in centimetres. The mannequin faces +Z, Y is up.
import { Document, NodeIO } from '@gltf-transform/core';
import {
  BufferGeometry,
  Float32BufferAttribute,
  SphereGeometry,
  TubeGeometry,
  CatmullRomCurve3,
  Vector3,
  Color,
  Box3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const parts = new Map();
export const tau = 2 * Math.PI;

function add(geometry, material) {
  if (!parts.has(material)) parts.set(material, []);
  parts.get(material).push(geometry);
}

// Smooth cubic interpolation between cross sections, including unevenly spaced rings.
export function profile(rows) {
  return (y) => {
    if (y <= rows[0][0]) return rows[0].slice(1);
    const i = rows.findIndex((r) => r[0] >= y);
    if (i < 0) return rows.at(-1).slice(1);
    const a = rows[Math.max(0, i - 2)],
      b = rows[i - 1],
      c = rows[i],
      d = rows[Math.min(i + 1, rows.length - 1)];
    const h = c[0] - b[0],
      t = (y - b[0]) / h;
    return b
      .map(
        (x, j) =>
          x +
          (c[j] - x) * t * t * (3 - 2 * t) +
          h *
            t *
            (1 - t) *
            (((1 - t) * (c[j] - a[j])) / (c[0] - a[0]) - (t * (d[j] - x)) / (d[0] - b[0])),
      )
      .slice(1);
  };
}
export function surface(mat, nx, ny, point, closed = false, uv = (u, v) => [u, 1 - v]) {
  const mesh = new BufferGeometry(),
    positions = [],
    coords = [],
    indices = [];
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        v = j / ny,
        k = positions.length / 3;
      positions.push(...point(u, v));
      coords.push(...uv(u, v));
      if (i < nx && j < ny) indices.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1);
    }
  mesh.setAttribute('position', new Float32BufferAttribute(positions, 3));
  mesh.setAttribute('uv', new Float32BufferAttribute(coords, 2));
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  if (closed) {
    const n = mesh.attributes.normal;
    for (let k = 0; k < n.count; k += nx + 1) {
      const avg = new Vector3()
        .fromBufferAttribute(n, k)
        .add(new Vector3().fromBufferAttribute(n, k + nx))
        .normalize();
      for (const j of [k, k + nx]) n.setXYZ(j, avg.x, avg.y, avg.z);
    }
  }
  add(mesh, mat);
}
export function ring(mat, low, high, point, nx = 64, ny = 30, uv) {
  surface(mat, nx, ny, (u, v) => point((u - 0.5) * tau, low + v * (high - low), v), true, uv);
}
export function loft(mat, rows, nx = 48, ny = 36) {
  const width = profile(rows);
  ring(
    mat,
    rows[0][0],
    rows.at(-1)[0],
    (t, y) => {
      const [w, d, z = 0] = width(y);
      return [w * Math.sin(t), y, z + d * Math.cos(t)];
    },
    nx,
    ny,
  );
}
export function oval(mat, center, scale, angle = 0, yaw = 0, n = 16) {
  const sphere = new SphereGeometry(1, n, Math.ceil(n * 0.66));
  sphere
    .scale(...scale)
    .rotateZ(angle)
    .rotateY(yaw)
    .translate(...center);
  add(sphere, mat);
}
export function cord(mat, points, r = 0.4, closed = false) {
  const path = new CatmullRomCurve3(
    points.map((p) => new Vector3(...p)),
    closed,
  );
  add(new TubeGeometry(path, Math.max(12, points.length * 2), r, 8, closed), mat);
}
export async function save(id) {
  const doc = new Document(),
    buffer = doc.createBuffer(),
    mesh = doc.createMesh(id);
  const bounds = new Box3();
  for (const [mat, pieces] of parts) {
    const geometry = mergeGeometries(pieces);
    geometry.computeBoundingBox();
    bounds.union(geometry.boundingBox);
    const material = doc.createMaterial().setDoubleSided(true);
    if (Buffer.isBuffer(mat)) {
      const texture = doc.createTexture().setImage(mat).setMimeType('image/jpeg');
      material.setBaseColorTexture(texture);
    } else material.setBaseColorFactor([...new Color(mat).toArray(), 1]);
    material.setMetallicFactor(0).setRoughnessFactor(0.94);
    const prim = doc.createPrimitive().setMaterial(material);
    const accessor = (a, type) => doc.createAccessor().setType(type).setArray(a.array).setBuffer(buffer);
    for (const [key, attr] of [
      ['POSITION', 'position'],
      ['NORMAL', 'normal'],
      ['TEXCOORD_0', 'uv'],
    ]) {
      prim.setAttribute(key, accessor(geometry.attributes[attr], attr === 'uv' ? 'VEC2' : 'VEC3'));
    }
    mesh.addPrimitive(prim.setIndices(accessor(geometry.index, 'SCALAR')));
  }
  doc.createScene().addChild(
    doc
      .createNode(id)
      .setMesh(mesh)
      .setScale([0.01, 0.01, 0.01])
      .setTranslation([0, -bounds.min.y * 0.01, 0]),
  );
  await new NodeIO().write('public/models/' + id + '.glb', doc);
  parts.clear();
}
export const wood = '#5b3628';
