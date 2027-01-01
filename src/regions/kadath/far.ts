import { BufferGeometry, Float32BufferAttribute } from 'three'
import { crag } from './castle.ts'
import { rockScale } from './scale.ts'
import { outer, tiers, towers } from './plan.ts'
import { cos, sin, Stone } from './stone.ts'

// The whole mountain as it is seen from the sentinels and from the wastes.
export function mountain() {
  const s=new Stone(), rock=crag(2)
  s.xyz=rock.xyz.map(v=>v*rockScale)
  s.normal=rock.normal.slice()
  for(const [i,t] of tiers.entries()) {
    const low=i ? tiers[i-1].y-8 : -330
    const c=(j:number)=>{ const [a,r]=t.corners[j%t.corners.length]; return [sin(a)*r,cos(a)*r] as const }
    for(let j=0;j<t.corners.length;j++) {
      const [x0,z0]=c(j), [x1,z1]=c(j+1)
      s.face([x0*1.03,low,z0*1.03],[x1*1.03,low,z1*1.03],[x1,t.y,z1],[x0,t.y,z0])
      s.face([x0,t.y,z0],[x1,t.y,z1],[0,t.y,0],[0,t.y,0])
    }
  }
  s.turned(0,0,16,[[0,outer],[270,outer-8],[272,outer-26],[375,outer-26],[380,outer-14],[388,outer-24],[508,outer-28],[514,outer-16],[518,outer-46],[588,outer-46],
    [594,outer-38],[625,outer-38],[660,outer-46],[690,58],[720,22],[742,8],[850,.1]])
  for(const {kind,x,y,z,k,tall} of towers) {
    const v=k*tall, needle=kind==='needles' || kind==='claws' || kind==='reed'
    s.turned(x,z,needle ? 5 : 8,needle ? [[y-30*v,k*13],[y+34*v,k*5],[y+60*v,k*4],[y+84*v,.1]] :
      [[y-30*v,k*15],[y,k*11],[y+48*v,k*9],[y+49*v,k*11],[y+52*v,k*8],[y+59*v,k*9],[y+66*v,k*6.5],[y+72*v,k*1.6],[y+88*v,.1]])
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(s.xyz,3))
  g.setAttribute('normal',new Float32BufferAttribute(s.normal,3))
  return g
}
