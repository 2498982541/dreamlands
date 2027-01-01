import { CylinderGeometry, Matrix4, Vector3, type BufferGeometry } from 'three'
import { strokes } from '../../../tools/bake/strokes/index.ts'
import { random } from '../../core/random.ts'
import type { Bake } from '../../core/site.ts'
import type { Vec3 } from '../../core/frames.ts'
import { join, oval, sheet, stroke, studio, tau, turn } from './kit.ts'

const { sin, cos, pow, PI } = Math

function head(x: number, yaw: number) {
  const place = (g: BufferGeometry) => g.rotateY(yaw).translate(x,0,0)
  const skull: BufferGeometry[] = [oval(0,5.45,-.14,1.74,2.77,1.87),oval(0,8.14,-.1,1.59,2.04,1.79,38)]
  const dark = [], bone = [], mane = []
  for (const s of [-1,1]) {
    skull.push(oval(s*1.05,7.8,.91,.56,1.04,.83))
    bone.push(stroke([[s*.18,8.54,1.94],[s*.46,8.7,1.93],[s*1.03,8.95,1.52],[s*1.4,8.72,.92]],.235,14))
    bone.push(stroke([[s*.42,8.12,1.76],[s*.94,8.12,1.69],[s*1.25,8.34,1.3]],.117))
    dark.push(oval(0,0,0,.52,.31,.25).rotateZ(s*.28).rotateY(s*.6).translate(s*.84,8.42,1.61))
    dark.push(oval(s*.28,7.28,4.04,.111,.12,.08))
    bone.push(stroke([[s*.56,6.84,3.6],[s*.75,7.12,2.66],[s*.88,7.31,2.05],[s*1.17,6.96,1.22]],.135))
    for (let i=0; i<6; i++) {
      const a = .95+i*.37
      mane.push(sheet(10,22,(u,v) => {
        const angle = s*a+(u-.5)*.52+.13*sin(7*v+a)
        const r = 1.59+pow(1-v,1.65)*1.72+.27*sin(u*PI)+.06*sin(17*v+5*a)
        return [sin(angle)*r,2.4+v*(6.93-.2*sin(a*8))-.4*sin(u*PI),cos(angle)*r-(1-v)*1.14]
      }))
    }
  }
  const muzzle = sheet(40,30,(u,v) => {
    const a = tau*u, r = .53+.59*pow(1-v,2)+.09*cos(v*7.)
    return [sin(a)*r,8.03-v*1.02-cos(a)*(.5+.81*(1-v)),.74+3.08*v]
  })
  const jaw = oval(0,0,0,.63,.48,1.56).rotateX(.22).translate(0,6.79,2.21)
  skull.push(muzzle,jaw,oval(0,6.97,3.69,.577,.54,.32))
  bone.push(oval(0,7.26,3.86,.487,.36,.29))
  const mitre = sheet(128,22,(u,v) => {
    const a = tau*u, r = (1.64+.046*cos(32*a))*pow(1-v*.992,.64)
    return [r*sin(a),9.44+4.78*v,r*cos(a)-.16]
  })
  const bands = turn([[9.25,1.57],[9.32,1.77],[9.46,1.79],[9.5,1.68],[9.85,1.63],[9.9,1.73],[10.04,1.71],[10.11,1.42]],80).translate(0,0,-.16)
  return { skull: place(join(skull)), bone: place(join(bone)), dark: place(join(dark)),
    mane: place(join(mane)), mitre: place(mitre), bands: place(bands) }
}

function thorn() {
  const parts: BufferGeometry[] = []
  const rand = random('windward')
  function split(start: Vec3, len: number, angle: number, depth: number) {
    const points = [start]
    let [x,y,z] = start
    for (let i=1; i<=4; i++) {
      angle += .92*(rand()-.5)
      x += sin(angle)*len/4
      y += cos(angle)*len/4
      z += (rand()-.5)*len/3
      points.push([x,y,z])
      if (depth && i>=2) split([x,y,z],len*(.38+rand()*.34),angle+(i%2 ? -.94 : .92),depth-1)
    }
    parts.push(stroke(points,len*.038,6))
  }
  split([-6,.27,7],4.1,-.2,3)
  return join(parts)
}

export const bake: Bake = async ctx => {
  const { show, profile } = studio(ctx)
  const vertical = { axis: [0,1,0] } as const, strata = { strata: [0,1,0] } as const
  for (const [i,x] of [-1.85,1.85].entries()) {
    const h = head(x,.94-i*.22)
    show('face-'+i,h.skull,(p,n) => new Vector3(.98,-.36+.31*n.y,.96+.16*p.y),.65)
    show('brow-'+i,h.bone,'curvature',.94)
    show('cavities-'+i,h.dark,'curvature',.012)
    show('fur-'+i,h.mane,vertical,.55)
    show('architecture-'+i,h.mitre,vertical,.27)
    show('diadem-'+i,h.bands,strata,.64)
  }
  const torso = sheet(104,31,(u,v) => {
    const a = u*tau, r = 1.67+3.82*(1-v)+.45*sin(20*v+.63*sin(6*a))+.16*sin(a*17)
    return [1.7*r*sin(a),.2+6.08*v+.5*cos(4*a+.48*sin(9*v)),r*cos(a)-.68]
  })
  show('shoulders',torso,strata,.68)
  show('fur-thorn',thorn(),vertical,.34)

  const rng = random('north wall')
  const slope = sheet(128,90,(u,v) => {
    const x = (u-.5)*57, z = 22-42*v
    const y = 2.42-z*.17+.85*sin(x*.49+z*.37)+.38*cos(z*1.41)+.29*sin(2.3*x-z)+.35*(rng()-.5)
    return [x,y,z]
  })
  show('scree',slope,vertical,.27)
  const stones = []
  for (let i=0; i<163; i++) {
    const x = (rng()-.5)*32, z = 4+rng()*13, r = .16+rng()**3*1.3
    stones.push(oval(x,2.4-z*.17+.85*sin(x*.49+z*.37),z,r*1.42,r,r,9))
  }
  show('rubble',join(stones),'curvature',.37)
  const peaks = sheet(176,14,(u,v) => {
    const x = u*2-1
    const y = (.16+.095*cos(13*x)+.043*sin(42*x)+.057*sin(92*x)+.02*rng())*v
    return [100*x,90*y-7,-26-v*26+4*sin(12*x)]
  })
  show('crags',peaks,vertical,.31)
  const range = sheet(246,10,(u,v) => {
    const x = u*2-1
    const h = 8+6*Math.abs(sin(13*x))+3*cos(39*x)+2*cos(185*x)+.5*rng()
    return [x*54,-5+v*h*.91,5*sin(x*43)-11*v]
  })
  const facets = range.toNonIndexed()
  facets.computeVertexNormals()
  const geometry = strokes(facets,vertical)
  ctx.mesh({ name: 'far-wall', geometry, ink: 0, tone: .94, position: [0,0,0] },{ repeated: true })
  ctx.place('far-wall',[new Matrix4().makeScale(160,160,160).setPosition(0,0,-9250)])
  profile(join([-1.85,1.85].flatMap(x => [new CylinderGeometry(.01,1.7,4.7,12).translate(x,11.76,0),oval(x,7.35,0,1.8,3.1,2.2,10)])))
}
