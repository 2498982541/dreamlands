// Eyeballs: only the cap that the lids can show, carried by the head bone.
import { Vector3 } from 'three'
import { EYE, EYE_RADIUS } from './head.ts'
import { Mesh, shade } from './mesh.ts'
import { world } from './sheet.ts'

/** Brightness from the pupil outwards. */
const IRIS = [0.04, 0.08, 1, 0.55, 0.15, 0.1]

export function eyeballs(mesh: Mesh) {
  const rings = 5, around = 14, out = new Vector3(0.96, 0.05, 0.28).normalize(), centre = world(EYE[0], EYE[1], EYE[2])
  const e = new Vector3(0, 1, 0).cross(out).normalize(), up = out.clone().cross(e), r = EYE_RADIUS / 62
  const point = (i: number, k: number) => {
    const a = i / rings * 1.25, b = k / around * Math.PI * 2
    const n = out.clone().multiplyScalar(Math.cos(a)).addScaledVector(e, Math.sin(a) * Math.cos(b)).addScaledVector(up, Math.sin(a) * Math.sin(b))
    return mesh.add(n.clone().multiplyScalar(r).add(centre), {}, shade(IRIS[i]), n)
  }
  const pole = point(0, 0), ring = Array.from({ length: rings }, (_, i) => Array.from({ length: around }, (_, k) => point(i + 1, k)))
  for (let k = 0; k < around; k++) {
    const l = (k + 1) % around
    mesh.face('eye', pole, ring[0][k], ring[0][l])
    for (let i = 1; i < rings; i++) { mesh.face('eye', ring[i - 1][k], ring[i][k], ring[i][l]); mesh.face('eye', ring[i - 1][k], ring[i][l], ring[i - 1][l]) }
  }
  mesh.mirror(0)
}
