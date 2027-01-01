import {
  BufferAttribute, CylinderGeometry, LatheGeometry, PlaneGeometry, RingGeometry, SphereGeometry, TorusGeometry, Vector2,
  type BufferGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Vec3 } from '../../core/frames.ts'
import type { Bake } from '../../core/site.ts'
import { strokePeriod } from '../../core/mesh.ts'
import { random } from '../../core/random.ts'

const tau = Math.PI * 2

function lathe(profile: number[][], sides = 64) {
  return new LatheGeometry(profile.map(([r,h]) => new Vector2(r,h)), sides)
}

function moon() {
  const radius = 1.36
  const g = new SphereGeometry(radius, 128, 80)
  const uv = g.attributes.uv
  const flow = new BufferAttribute(new Float32Array(uv.count * 4), 4)
  const chart = new BufferAttribute(new Float32Array(uv.count * 2), 2)
  const tones = new BufferAttribute(new Float32Array(uv.count * 2), 2)
  // Longitude cut at the back, an integral number of periods around the equator.
  const length = Math.round(tau * radius / strokePeriod) * strokePeriod
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i)
    chart.setXY(i, u*length, v*Math.PI*radius)
    flow.setXYZW(i, Math.sin(u*tau), 0, Math.cos(u*tau), 1/radius)
    tones.setXY(i, 1, .8 + .18 * Math.sin(12*v + 2*Math.sin(3*tau*u)))
  }
  g.setAttribute('strokeUv', chart)
  g.setAttribute('flow', flow)
  g.setAttribute('inkTone', tones)
  return g
}

export const bake: Bake = async ctx => {
  const rng = random(ctx.site.id)
  const pivot = ctx.site.anchors.centre.position
  ctx.texture('patina',128,128,new Uint8Array(128*128*4).fill(128))
  function add(name: string, geometry: BufferGeometry, ink: number, position: Vec3 = [0,0,0], tone = 1) {
    ctx.mesh({ name, geometry, position, ink, tone })
  }
  add('moon', moon(), 1, pivot)
  const orbit = new TorusGeometry(2.28, .075, 12, 144)
  const satellite = new SphereGeometry(.23, 32, 16).translate(2.28,0,0)
  add('orbit', mergeGeometries([orbit, satellite]), 2, pivot)
  for (const sign of [-1,1]) {
    const ring = new TorusGeometry(1.87, .042, 10, 128).rotateY(.63*sign).rotateZ(.42)
    add(sign < 0 ? 'east' : 'west', ring, 2, pivot)
  }
  const foot = lathe([[4,0],[4,.14],[3.62,.14],[3.62,.3],[3.22,.3],[3.22,.46],[0,.46]])
  ctx.collider('steps', foot)
  add('steps', foot, 0)
  add('rim', lathe([[3.64,.16],[3.64,.22],[3.61,.23]]), 2)
  add('socket', lathe([[1.5,.46],[1.5,.6],[1.35,.69],[1.3,.85],[1.34,.91],[1.68,1.12],[1.68,1.2],[0,1.2]]), 1)
  add('bezel', lathe([[1.69,1.16],[1.69,1.24],[1.61,1.3],[1.42,1.3],[1.36,1.2]]), 2)
  const stars = [], columns = [], caps = []
  const bases: Vector2[] = []
  for (let i = 0; i < 48; i++) {
    const a = tau*i/48
    const h = i%4 === 0 ? .46 : .16
    stars.push(new CylinderGeometry(.015,.055,h,6).translate(2.9*Math.cos(a), .46+h/2, 2.9*Math.sin(a)))
  }
  add('dial', mergeGeometries(stars), 2)
  for (let i = 0; i < 13; i++) {
    const a = (i-6)*.26
    const x = Math.sin(a)*9, z = -Math.cos(a)*9
    bases.push(new Vector2(x,z))
    const h = 3.3 + 2.5*Math.abs(Math.sin(a)) + rng()*.8
    columns.push(lathe([[.68,0],[.68,.4],[.54,.48],[.5,.72],[.42,.8],[.28,h-.32],[.49,h-.1],[.49,h],[0,h]], 16).translate(x,0,z))
    caps.push(lathe([[.5,h-.25],[.5,h-.15],[.32,h],[.32,h+.07],[.14,h+.24],[.015,h+.96]], 16).translate(x,0,z))
  }
  add('columns', mergeGeometries(columns), 0)
  add('finials', mergeGeometries(caps), 2)
  // Densify the court near the stonework, baking soft contact shadows into vertex tone.
  const ground = new PlaneGeometry(32,32,160,160).rotateX(-Math.PI/2)
  const p = ground.attributes.position
  const tones = new BufferAttribute(new Float32Array(p.count*2),2)
  const spread = (a: number) => a + Math.sign(a)*46*(Math.max(0,Math.abs(a)-12)/4)**3
  for (let i = 0; i < p.count; i++) {
    const u = spread(p.getX(i)), v = spread(p.getZ(i))
    const corner = Math.max(Math.abs(u),Math.abs(v))
    const scale = corner > 12 ? 1 + (corner/Math.hypot(u,v)-1)*(corner-12)/50 : 1
    const x = u*scale, z = v*scale
    p.setXYZ(i,x,0,z)
    const r = Math.hypot(x,z)
    let ao = Math.max(0, r-4)
    for (const base of bases) ao = Math.min(ao, Math.max(0, Math.hypot(x-base.x,z-base.y)-.68))
    tones.setXY(i, 1, .5 * (1 - .94*Math.exp(-3*ao)))
  }
  ground.setAttribute('inkTone', tones)
  add('court', ground, 1)
  const bands = [5.8,6,7.7].map(r =>
    new RingGeometry(r,r+.045,180).rotateX(-Math.PI/2).translate(0,.004,0))
  add('bands',mergeGeometries(bands),2,[0,0,0],.64)
  const inlay = [1.6,2.7,3.12].map(r =>
    new TorusGeometry(r,.024,6,144).rotateX(-Math.PI/2).translate(0,.466,0))
  add('inlay',mergeGeometries(inlay),2)

  const proxy = mergeGeometries([
    new SphereGeometry(1.36, 16, 10).translate(...pivot),
    new TorusGeometry(2.28,.1,5,40).translate(...pivot),
    new CylinderGeometry(1.6,4,1.2,16).translate(0,.6,0),
  ])
  ctx.silhouette({ name: 'profile', position: [0,0,0], geometry: proxy, ink: 1, tone: 1 })
}
