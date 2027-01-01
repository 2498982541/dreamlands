import { BufferAttribute, BufferGeometry, TorusGeometry, SphereGeometry, PlaneGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { MeshoptSimplifier } from 'meshoptimizer'
import { beforeAll, test, expect } from 'vitest'
import { geometryOf, step } from '../../src/core/mesh.ts'
import { unitLimit } from '../../src/core/assets.ts'
import { bakeMesh } from './mesh.ts'

beforeAll(async () => { await MeshoptSimplifier.ready })

function decoded(geometry: BufferGeometry) {
  const units: ArrayBuffer[] = []
  const { lods } = bakeMesh({ name: 'test', position: [0,0,0], geometry, ink: 1, tone: .7 },
    [0,1,2,3], (name, data) => ({ name, bytes: data.byteLength, path: String(units.push(data)-1) }))
  return Object.values(lods).map(level => level.map(c => {
    const g = geometryOf(c,units[+c.path])
    const offset = new Vector3(...c.offset)
    const positions = Array.from({ length: c.vertices }, (_,i) =>
      new Vector3().fromBufferAttribute(g.attributes.position,i).multiplyScalar(step).add(offset))
    return { g, positions, faces: g.index!.array, chunk: c }
  }))
}

test('chunked closed surface and spanning faces decode to metres within 2 mm', () => {
  for (const geometry of [new SphereGeometry(42.86, 210, 114), new PlaneGeometry(500, 140)]) {
    const lods = decoded(geometry)
    expect(lods[0].length).toBeGreaterThan(1)
    let maxError = 0
    for (const { chunk, g, positions } of lods.flat()) {
      expect(chunk.bytes).toBeLessThanOrEqual(unitLimit)
      expect(Math.max(...g.boundingBox!.getSize(new Vector3()).toArray())).toBeLessThanOrEqual(128)
      positions.forEach((p,i) => {
        const error = geometry instanceof SphereGeometry
          ? p.length()-geometry.parameters.radius : p.x-(g.attributes.uv.getX(i)-.5)*500
        maxError = Math.max(maxError,Math.abs(error))
      })
    }
    expect(maxError).toBeLessThan(.002)
    if (geometry instanceof SphereGeometry) expect(lods[3][0].chunk.triangles).toBeLessThan(lods[0][0].chunk.triangles)
  }
})

test('a closed sphere stays watertight across cuts on all three axes', () => {
  for (const level of decoded(new SphereGeometry(201.123,64,48))) {
    const open = new Set<string>()
    for (const { positions, faces } of level) {
      const keys = positions.map(p => p.toArray().join())
      for (let i=0; i<faces.length; i+=3) for (let j=0; j<3; j++) {
        const a = keys[faces[i+j]], b = keys[faces[i+(j+1)%3]]
        const edge = [a,b].sort().join('/')
        if (a !== b && !open.delete(edge)) open.add(edge)
      }
    }
    expect(open.size).toBe(0)
  }
})

test('LOD3 preserves the orbit tube and satellite', () => {
  const orbit = mergeGeometries([new TorusGeometry(2.28,.075,12,144), new SphereGeometry(.23,32,16).translate(2.28,0,0)])
  let worst = 0
  for (const { positions, faces } of decoded(orbit)[3]) {
    for (let i=0; i<faces.length; i+=3) {
      const p = positions[faces[i]].clone().add(positions[faces[i+1]]).add(positions[faces[i+2]]).divideScalar(3)
      const ring = Math.hypot(Math.hypot(p.x,p.y)-2.28,p.z)
      worst = Math.max(worst,Math.min(Math.abs(ring-.075),Math.abs(p.distanceTo(new Vector3(2.28,0,0))-.23)))
    }
  }
  expect(worst).toBeLessThan(.075)
})

test('a vertical surface has invertible charts and rejects collapsed authored charts', () => {
  const wall = new PlaneGeometry(10,4)
  const [{ g, faces }] = decoded(wall)[0]
  const uv = g.attributes.strokeUv
  for (let i=0; i<faces.length; i+=3) {
    const x = faces[i], y = faces[i+1], z = faces[i+2]
    expect((uv.getX(y)-uv.getX(x))*(uv.getY(z)-uv.getY(x))).not.toBe((uv.getY(y)-uv.getY(x))*(uv.getX(z)-uv.getX(x)))
  }
  wall.setAttribute('strokeUv',new BufferAttribute(new Float32Array(8),2))
  expect(() => decoded(wall)).toThrow('Singular stroke chart')
})

test('clipping preserves the provoking ink', () => {
  const face = new BufferGeometry()
  face.setAttribute('position',new BufferAttribute(new Float32Array([-105,1,0,0,-1,0,105,1,0]),3))
  face.setAttribute('inkTone',new BufferAttribute(new Float32Array([0,1,0,1,2,1]),2))
  face.computeVertexNormals()
  for (const { g, faces } of decoded(face)[0])
    expect(Array.from(faces,i => g.attributes.inkTone.getX(i))).toEqual([2,2,2])
})
