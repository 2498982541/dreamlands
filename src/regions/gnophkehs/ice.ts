import { Vector3, type BufferAttribute, type Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { Paint, pose } from '../hatheg-kla/paint.ts'
import { levels, merged, type Pigment } from '../sarnath/sculpture.ts'
import { rift, seen } from './plan.ts'

// Half the length and the height of each form as it was cast.
const kinds={wall:[10,16],tower:[5,18],slab:[7,14],fallen:[6,3]} as const
type Kind=keyof typeof kinds

// Drifts are white. Old ice is blue where it is deep, and dull where a summer's dust has frozen in.
const ice:Pigment=(white,old,dust,tone)=>{
  const deep=1-Math.min(1,Math.max(0,(tone-.25)/.6)), dull=1-.32*dust, k=.82+.3*old
  const own=[.27-.24*deep,.56-.38*deep,.74-.36*deep], snow=[.76,.87,.96]
  const [r,g,b]=own.map((c,i)=>c*dull*k*(1-white)+snow[i]*white)
  return [0,r,g,b]
}

// An icefall on either side of a crooked way: broken walls first, towers behind, and what fell between.
export function icefall(ctx:BakeContext,bed:(x:number,z:number)=>number) {
  const rng=random(ctx.site.id+' icefall'), places:Record<Kind,Matrix4[]>={wall:[],tower:[],slab:[],fallen:[]}
  const outline=new Paint(), point=new Vector3()
  const shapes=Object.fromEntries(Object.keys(kinds).map(kind=>[kind,levels('ice-'+kind)[2].attributes.position])) as Record<Kind,BufferAttribute>
  function set(kind:Kind,x:number,z:number,yaw:number,size:number,tall=size) {
    if(seen.some(({at})=>Math.hypot(x-at[0],z-at[2])<kinds[kind][0]*size*.5+3)) return
    const ground=()=>Math.min(...[[0,0],[5,0],[-5,0],[0,5],[0,-5]].map(([a,b])=>bed(x+a*size,z+b*size)))-.5
    // Whatever stands higher than a step leaves the way through the ice open.
    const side=Math.sign(x-rift(z)), shape=shapes[kind]
    for(let round=0;round<3;round++) {
      const at=pose(x,ground(),z,yaw,size,tall,size)
      let room=5
      for(let i=0;i<shape.count;i++) {
        point.fromBufferAttribute(shape,i).applyMatrix4(at)
        if(point.y>bed(point.x,point.z)+.12) room=Math.min(room,side*(point.x-rift(point.z)))
      }
      x+=side*(5-room)
    }
    const y=ground()
    places[kind].push(pose(x,y,z,yaw,size,tall,size))
    if(kind==='fallen') return
    const [half,high]=kinds[kind], box=new Paint()
    box.box(0,-3,0,half*1.7,high*.8+3,5.5,0xb7c7de)
    outline.add(box,pose(x,y,z,yaw,size,tall,size))
  }
  for(const s of [-1,1]) {
    let z=-168+8*rng()
    while(z<166) {
      // The wall is broken where a gully came down.
      const gap=rng()<.24, size=.62+.62*rng()**1.6, tall=size*(.75+.75*rng())
      const x=rift(z)+s*(15.5+7*size+4*rng()), along=Math.atan(.48*Math.cos(z*.032))
      const yaw=s*Math.PI/2+along+(rng()-.5)*.75+(rng()<.5 ? Math.PI : 0)
      if(gap) set('fallen',x,z,rng()*6.3,1.1+rng())
      else set(rng()<.68 ? 'wall' : 'slab',x,z,yaw,size,tall)
      if(rng()<.55) set('fallen',rift(z)+s*(11.2+3*rng()+2*size),z+(rng()-.5)*14,rng()*6.3,.42+.45*rng())
      z+=gap ? 13 : 15.5*size+2*rng()
    }
    for(let k=0;k<17;k++) {
      const w=-160+k*19.5+(rng()-.5)*13, size=.8+.75*rng(), x=rift(w)+s*(39+17*rng())
      set((['tower','wall','slab','tower'] as const)[Math.floor(rng()*4)],x,w,rng()*6.3,size,size*(.8+.55*rng()))
    }
    for(let k=0;k<7;k++) {
      const w=-150+k*46+(rng()-.5)*30, x=rift(w)+s*(68+34*rng())
      set(rng()<.5 ? 'fallen' : 'slab',x,w,rng()*6.3,.8+.9*rng())
    }
  }
  const walls=[]
  for(const [kind,list] of Object.entries(places) as [Kind,Matrix4[]][]) {
    const [near,...coarse]=levels('ice-'+kind,undefined,ice), name=kind==='wall' ? 'ice-sheet' : 'ice-'+kind
    ctx.mesh({name,geometry:near,coarse,position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize:72})
    ctx.place(name,list)
    walls.push(levels('ice-'+kind,list))
  }
  ctx.collider('ice-cliffs',merged(walls)[3])
  ctx.silhouette(outline.surface('chasm'))
}
