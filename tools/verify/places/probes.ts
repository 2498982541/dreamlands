import { Vector3 } from 'three'
import type { FrameId, Vec3 } from '../../../src/core/frames.ts'
import { stableId } from '../../../src/core/random.ts'

export function pixel(eye: Vec3, dir: Vec3, frame: FrameId, fov: number) {
  const { draw, graph, camera } = window.relief
  const { renderer, buffers } = graph, gl = renderer.getContext() as WebGL2RenderingContext
  // Measure the centre ray at rest, after the moving frame's subpixel offset.
  draw(eye, dir, frame, fov)
  draw(eye, dir, frame, fov)
  renderer.setRenderTarget(buffers.visibility)
  const id = new Uint32Array(4), depth = new Float32Array(4), v = new Float32Array(4)
  const x = buffers.visibility.width >> 1, y = buffers.visibility.height >> 1
  for (const [i, a] of [id, depth, v].entries()) {
    gl.readBuffer(gl.COLOR_ATTACHMENT0 + i)
    gl.readPixels(x, y, 1, 1, i ? gl.RGBA : gl.RGBA_INTEGER, i ? gl.FLOAT : gl.UNSIGNED_INT, a)
  }
  renderer.setRenderTarget(null)
  function decode(x: number, y: number) {
    const z = 1 - Math.abs(x) - Math.abs(y)
    if (z < 0) [x, y] = [(1 - Math.abs(y)) * Math.sign(x), (1 - Math.abs(x)) * Math.sign(y)]
    return new Vector3(x, y, z).normalize().applyQuaternion(camera.quaternion)
  }
  const point = new Vector3(...dir).setLength(depth[0]).add(new Vector3(...eye))
  return { id: id[0], point, distance: depth[0], normal: decode(v[0], v[1]), flow: decode(v[2], v[3]) }
}

export function seams() {
  const { world, graph, draw } = window.relief
  const { renderer, buffers } = graph
  graph.setSize(65, 65)
  const gl = renderer.getContext() as WebGL2RenderingContext
  const ids = new Uint32Array(65 * 65 * 4)
  draw([16165, 1841.8125, 2008], [502.953, -1789, 499.953], 'surface', .1)
  renderer.setRenderTarget(buffers.visibility)
  gl.readBuffer(gl.COLOR_ATTACHMENT0)
  gl.readPixels(0, 0, 65, 65, gl.RGBA_INTEGER, gl.UNSIGNED_INT, ids)
  renderer.setRenderTarget(null)
  let holes = 0
  for (let i = 0; i < ids.length; i += 4) if (!ids[i]) holes++
  const z = -7660
  const h = (x: number, b = z) => world.sample('surface', x, b).height
  const expected = new Vector3(h(868) - h(900), 32, h(884, z - 16) - h(884, z + 16)).normalize()
  const mid = (h(868) + h(884)) / 2
  const cross = (x: number, y: number) => [371.97, 372.03].map(e =>
    pixel([e, 2900, z], [x - e, y - 2900, 0], 'surface', .12))
  const [a, b] = cross(883.84, h(884) * .99 + h(868) * .01)
  const [c, d] = cross(876, mid)
  const degrees = (a: Vector3, b: Vector3) => a.angleTo(b) * 180 / Math.PI
  return {
    holes, corner: ids[4 * (57 + 33 * 65)], gl: gl.getError(),
    crossed: a.id === stableId('world/clipmap/4') && b.id === stableId('world/clipmap/3'),
    normal: degrees(a.normal, b.normal), flow: degrees(a.flow, b.flow),
    slope: degrees(expected, a.normal), height: Math.abs(a.point.y - b.point.y),
    morph: Math.max(Math.abs(c.point.y - mid), Math.abs(d.point.y - mid)),
  }
}
