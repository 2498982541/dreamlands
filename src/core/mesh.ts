import { Box3, BufferAttribute, BufferGeometry, Sphere, Vector3 } from 'three'
import type { Chunk } from './assets.ts'

export const strokePeriod = 0.32
export const step = 1 / 512 // common lattice, <= 1.70 mm Euclidean error

// Little-endian planes, each padded to 4 bytes. Pack after glTF processing.
// Object space. All inputs interpolate smoothly except the flat ink index.
export const attributes = [
  ['position', Int16Array, 3, false, 'POSITION'], // offset + q * step
  ['normalOct', Int16Array, 2, true, 'NORMAL'], // octahedral
  ['inkTone', Uint8Array, 2, false, '_INK_TONE'], // index, linear tone * 255
  ['flow', Int16Array, 3, true, '_FLOW'], // oct + signed curvature [-1,1]
  ['strokeUv', Float32Array, 2, false, '_STROKE_UV'], // persistent chart metres
  ['color', Uint8Array, 3, true, 'COLOR_0'], // linear RGB
  ['uv', Float32Array, 2, false, 'TEXCOORD_0'],
  ['tangent', Int16Array, 4, true, 'TANGENT'], // XYZ, handedness
] as const

export function byteLength(vertices: number, triangles: number) {
  let bytes = 0
  for (const [, ArrayType, size] of attributes)
    bytes += Math.ceil(vertices * size * ArrayType.BYTES_PER_ELEMENT / 4) * 4
  return bytes + triangles * 6
}

export function planes(buffer: ArrayBuffer, count: number) {
  const geometry = new BufferGeometry()
  let offset = 0
  for (const [name, ArrayType, size, normalized] of attributes) {
    const data = new ArrayType(buffer, offset, count * size)
    geometry.setAttribute(name, new BufferAttribute(data, size, normalized))
    offset += Math.ceil(data.byteLength / 4) * 4
  }
  geometry.setIndex(new BufferAttribute(new Uint16Array(buffer, offset), 1))
  return geometry
}

// Direct3D has no plain integers for a float input. ANGLE then compiles the whole vertex
// program again at the first draw, up to 0.7 s each. As fractions the same bytes cost
// nothing, and the shader multiplies by the range.
export const short = 32767
export function native(geometry: BufferGeometry, ...names: string[]) {
  for (const name of names) geometry.attributes[name].normalized = true
}

export function geometryOf(chunk: Chunk, data: ArrayBuffer) {
  const geometry = planes(data, chunk.vertices)
  const { min, max } = chunk.bounds
  geometry.boundingBox = new Box3(new Vector3(...min), new Vector3(...max))
  geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new Sphere())
  return geometry
}
