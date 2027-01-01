import {
  BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, LatheGeometry,
  SphereGeometry, TubeGeometry, Vector2, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'
import { strokes, type Field } from '../../../tools/bake/strokes/index.ts'

export const tau = 2*Math.PI

export function sheet(cols: number, rows: number, point: (u: number, v: number) => Vec3) {
  const pos = [], uv = [], faces = []
  for (let j=0; j<=rows; j++) for (let i=0; i<=cols; i++) {
    const k = i+j*(cols+1), u = i/cols, v = j/rows
    pos.push(...point(u,v))
    uv.push(u,v)
    if (i<cols && j<rows) faces.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)
  }
  const g = new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

export function turn(profile: number[][], sides=48) {
  return new LatheGeometry(profile.map(([y,r]) => new Vector2(r,y)),sides)
}
export function oval(x: number,y: number,z: number,w: number,h: number,d: number, n=20) {
  return new SphereGeometry(1,n,Math.ceil(n*.65)).scale(w,h,d).translate(x,y,z)
}
export function stroke(path: Vec3[], radius: number, sides=8) {
  return new TubeGeometry(new CatmullRomCurve3(path.map(p => new Vector3(...p))),path.length*3,radius,sides)
}
export const join = (parts: BufferGeometry[]) => mergeGeometries(parts)

export function studio(ctx: BakeContext) {
  function show(name: string, g: BufferGeometry, field: Field, tone=1, ink=0, position: Vec3=[0,0,0]) {
    ctx.mesh({ name, position, ink, tone, geometry: strokes(g,field) })
  }
  function profile(g: BufferGeometry) {
    ctx.silhouette({ name: 'profile', position: [0,0,0], ink: 0, tone: 1, geometry: g })
  }
  return { show, profile }
}

export function colour(g: BufferGeometry, paint: number | ((p: Vector3) => Color)) {
  const { position } = g.attributes
  const rgb = new Float32Array(position.count*3)
  for (let i=0; i<position.count; i++) {
    const c = typeof paint==='number' ? new Color(paint) : paint(new Vector3().fromBufferAttribute(position,i))
    c.toArray(rgb,3*i)
  }
  return g.setAttribute('color',new Float32BufferAttribute(rgb,3))
}
