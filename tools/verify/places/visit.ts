import { Mesh, Vector3 } from 'three'
import { stableId } from '../../../src/core/random.ts'
import { levels } from '../../../src/terrain/clipmap.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { footprints, type Place } from '../../../src/terrain/places.ts'

function view(place: Place, mesh: Mesh | undefined) {
  const { id, position: [x, y, z] } = place
  const land = footprints[id], box = mesh?.geometry.boundingBox
  const radius = land ? land.radius : Math.max(box!.max.x, -box!.min.x, box!.max.z, -box!.min.z)
  const top = land ? -(land.prominence ?? 0) : box!.max.y
  const aim = new Vector3(x, y + top * .39, z)
  const d = Math.max(radius * 3, top * 1.73)
  const angle: Record<string, number> = {
    inganok: -.54, celephais: -1.63, 'dylath-leen': .36, baharna: -2.89, 'ilek-vad': -2.84,
    'mt-aran': -1.54, 'basalt-pillars': 1.57, 'giant-quarry': .02, sarkomand: .1, 'ghoul-crag': .1,
    'moon-city': .3, thran: -.44, 'mt-lerion': -.76, 'hatheg-kla': .5, kadath: .09,
    'stony-desert': -2.7, 'yath-ruins': -2.12, andahad: .65, xura: -1.57, banof: -1.62,
  }
  const a = angle[id] ?? .69
  const eye = new Vector3(x + Math.sin(a) * d, y + top * .77 + radius * .56, z + Math.cos(a) * d)
  const { world } = window.relief
  if (land) {
    const height = land.prominence ? radius * .34 : radius * 1.6
    eye.set(x + Math.sin(a) * d, y + height, z + Math.cos(a) * d)
    if (id === 'pnath' || id === 'ghoul-crag') eye.set(x + 170, y + radius * 2.5, z + 290)
    if (id === 'ghoul-crag') aim.y -= 530
    if (id === 'kadath') eye.y = 4500
  }
  if (['koth', 'sarkomand-stair'].includes(id)) eye.set(x - 877, y + 1192, z - 3700)
  if (id === 'thok') { eye.set(x - 590, y - 294, z + 2660); aim.y = y - 1110 }
  if (id === 'sterile-lake' || id === 'underground-sea') { eye.y = radius * 1.35; aim.y = 9 }
  if (id === 'underground-sea') eye.set(x + 350, 1260, z - 760)
  if (id === 'enchanted-wood') eye.set(x - 440, y + 287, z - 220)
  if (id === 'sentinels') { eye.set(x - 1260, 1027, z + 3810); aim.set(x - 1050, 848, z + 92) }
  if (id === 'sunken-city') { eye.set(x + 18, -6, z + 68); aim.y = y + 8 }
  if (id === 'oukranos') eye.set(x - 164, y + 104, z - 64)
  if (id === 'gnorri') eye.set(x - 79, -3, z - 45)
  if (id === 'cavern-flame') { eye.set(0, 5, -21); aim.y = 7 }
  if (id === 'deeper-slumber') eye.set(0, y + 5, z - 14)

  eye.y = Math.max(eye.y, world.sample(place.frame, eye.x, eye.z).height + 5)
  return { eye: eye.toArray(), direction: aim.sub(eye).toArray() }
}

export function visit(id: string) {
  const { graph, world, draw } = window.relief
  const place = world.places.find(p => p.id === id)!
  const land = footprints[id]
  const mesh = world.root.getObjectByName(place.id) as Mesh | undefined
  const camera = view(place, mesh)
  const budget = draw(camera.eye, camera.direction, place.frame, 48)
  const position = mesh ? mesh.getWorldPosition(new Vector3()).add(new Vector3(...camera.eye)) : new Vector3(...place.position)
  const error = position.distanceTo(new Vector3(...place.position))
  const { renderer, buffers } = graph
  const { width, height } = buffers.visibility
  const gl = renderer.getContext() as WebGL2RenderingContext
  const image = renderer.domElement.toDataURL()
  renderer.setRenderTarget(buffers.visibility)
  gl.readBuffer(gl.COLOR_ATTACHMENT0)
  const ids = new Uint32Array(width * height * 4)
  gl.readPixels(0, 0, width, height, gl.RGBA_INTEGER, gl.UNSIGNED_INT, ids)
  const target = stableId('world/' + id)
  let n = 0, objectPixels = 0
  for (let i = 0; i < ids.length; i += 4) if (ids[i] === target) objectPixels++
  const [x, y, z] = place.position
  let relief
  if (land) {
    const rings = new Set(Array.from({ length: levels }, (_, i) => stableId('world/clipmap/' + i)))
    rings.add(stableId('celephais/mt-aran'))
    const depth = new Float32Array(ids.length)
    gl.readBuffer(gl.COLOR_ATTACHMENT1)
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.FLOAT, depth)
    const point = new Vector3(), eye = new Vector3(...camera.eye)
    const { matrixWorld, projectionMatrixInverse } = window.relief.camera
    let lo = Infinity, hi = -Infinity
    for (let i = 0; i < ids.length; i += 4) {
      if (!rings.has(ids[i])) continue
      const u = ((i / 4) % width + .5) / width, v = (Math.floor(i / 4 / width) + .5) / height
      point.set(u * 2 - 1, v * 2 - 1, .5).applyMatrix4(projectionMatrixInverse)
      point.multiplyScalar(-depth[i] / point.z).applyMatrix4(matrixWorld).add(eye)
      if ((point.x - x) ** 2 + (point.z - z) ** 2 > land.radius ** 2) continue
      n++
      lo = Math.min(lo, point.y)
      hi = Math.max(hi, point.y)
    }
    const surround = Array.from({ length: 48 }, (_, i) => {
      const a = i * Math.PI / 24
      return world.sample(place.frame, x + land.radius * Math.sin(a), z + land.radius * Math.cos(a)).height
    }).filter(Number.isFinite).sort((a, b) => a - b)
    relief = { lo, hi, elevation: y, prominence: y - surround[surround.length >> 1] }
  } else n = objectPixels
  renderer.setRenderTarget(null)
  return {
    id, image, error, position: position.toArray() as Vec3, frame: mesh ? mesh.parent!.name : place.frame,
    share: n / (width * height), objectPixels, relief, camera,
    triangles: mesh ? mesh.geometry.attributes.position.count / 3 : 0, gl: gl.getError(), budget
  }
}
