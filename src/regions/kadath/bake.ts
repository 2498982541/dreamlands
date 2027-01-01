import { MeshoptSimplifier } from 'meshoptimizer'
import { BufferGeometry, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three'
import type { Bake } from '../../core/site.ts'
import { crag, decks, donjon, keepScale, rampart, steps, wallScale, ward } from './castle.ts'
import { chamber, cobwebs, dark, pane, platform, polish, throne } from './halls.ts'
import { cliff, court, hall, inner, nave, rock, seatAt, seats, stair, tiers, towers } from './plan.ts'
import { cos, max, min, sin, Stone, tau } from './stone.ts'
import { bearer, casts, herald, mend, smaller } from './figures.ts'
import { rockScale } from './scale.ts'
import { masons, tower, type Mason } from './towers.ts'

export const inputs=[casts+'*.bin']
// The same cloth with fewer folds, each corner keeps what it knows.
function far(g:BufferGeometry,triangles:number) {
  const p=Float32Array.from(g.attributes.position.array), n=Float32Array.from(g.attributes.normal.array)
  const [index]=MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(g.index!.array),p,3,n,3,[.5,.5,.5],null,3*triangles,1,['Permissive','Prune'])
  return mend(g.clone().setIndex(Array.from(index)))
}
export const bake:Bake=async ctx=>{
  await MeshoptSimplifier.ready
  const zero:[number,number,number]=[0,0,0]
  const one=(name:string,s:Stone,options?:{repeated:true;cellSize?:number;authored?:true})=>
    ctx.mesh({name,geometry:s.geometry(),position:zero,ink:0,tone:1},options)
  const scaled=(name:string,s:Stone,k:number)=>{
    one(name,s,{repeated:true})
    ctx.place(name,[new Matrix4().makeScale(k,k,k)])
  }
  for(const detail of [0,1,2]) { const name='crag'+(detail ? '-'+detail : ''); one(name,crag(detail),{repeated:true,authored:true}); ctx.place(name,[new Matrix4().makeScale(rockScale,rockScale,rockScale)]) }
  scaled('donjon',donjon(0),keepScale)
  tiers.forEach((t,i)=>scaled('rampart-'+i,rampart(t,i ? tiers[i-1].y-8 : -330,0),wallScale))

  const kinds=Object.keys(masons) as Mason[], solid=new Stone()
  const up=new Vector3(0,1,0)
  for(const kind of kinds) {
    const list=towers.filter(t=>t.kind===kind).map(t=>new Matrix4().compose(new Vector3(t.x,t.y,t.z),
      new Quaternion().setFromAxisAngle(up,t.turn),new Vector3(t.k,t.k*t.tall,t.k)))
    for(const detail of [0,1,2]) {
      const name='tower-'+kind+(detail ? '-'+detail : '')
      one(name,tower(kind,detail),{repeated:true,cellSize:320})
      ctx.place(name,list)
    }
    // Six-sided bodies stop a bird well enough.
    const g=tower(kind,2).xyz, rings:[number,number][]=[]
    for(let y=-24;y<80;y+=13) {
      let r=0
      for(let i=0;i<g.length;i+=9) {
        const ys=[g[i+1],g[i+4],g[i+7]]
        if(Math.min(...ys)>y+13 || Math.max(...ys)<y) continue
        for(let k=0;k<9;k+=3) if(g[i+k+1]>=y-13 && g[i+k+1]<=y+26) r=max(r,Math.hypot(g[i+k],g[i+k+2])*.9)
      }
      if(r) rings.push([y,r])
    }
    rings.push([rings.at(-1)![0]+13,.1])
    for(const m of list) {
      solid.matrix=m
      solid.turned(0,0,6,rings,{smoothly:false})
    }
  }
  one('wall-ward',ward())
  one('floor-forecourt',decks())
  one('stair-giants',steps())
  const seen={repeated:true,authored:true} as const, here=[new Matrix4()]
  const shown=(name:string,s:Stone,at=here)=>{ one(name,s,seen); ctx.place(name,at) }
  shown('hall-chamber',chamber())
  shown('hall-dark',dark())
  shown('floor-dais',platform())
  shown('floor-polish',polish())
  shown('web-thrones',cobwebs())
  shown('pane-within',pane(inner+5.2,true))
  for(const k of [0,1,2]) shown('throne-'+k,throne(k),seats.map((_,i)=>i).filter(i=>i%3===k).map(seatAt))

  const he=herald(), giant=bearer()
  const chief=(name:string,geometry:BufferGeometry,at:Matrix4)=>{ ctx.mesh({name,geometry,position:zero,ink:0,tone:1},seen); ctx.place(name,[at]) }
  chief('herald',he,smaller)
  chief('herald-far',far(he,24000),smaller)
  chief('bearer',giant,here[0])
  chief('bearer-far',far(giant,5200),here[0])

  const collide=(name:string,s:Stone)=>ctx.collider(name,new BufferGeometry().setAttribute('position',new Float32BufferAttribute(s.xyz,3)))
  collide('towers',solid)
  const mass=new Stone()
  mass.sheet(120,34,(u,v)=>{
    const h=cliff*(1-v)**2.1, a=u*tau, r=rock(a,h)
    return [sin(a)*r,-130-h,cos(a)*r]
  })
  mass.matrix=new Matrix4().makeScale(wallScale,wallScale,wallScale)
  tiers.forEach((t,i)=>{
    const s=rampart(t,i ? tiers[i-1].y-8 : -330,2)
    for(const v of s.xyz) mass.xyz.push(v*wallScale)
  })
  const body=donjon(2)
  for(const v of body.xyz) mass.xyz.push(v*keepScale)
  collide('mass',mass)
  for(const [name,s] of [['ward',ward()],['decks',decks()],['chamber',chamber()],['dark',dark()],['dais',platform()],['polish',polish()]] as const) collide(name,s)
  const rest=new Stone(), {foot,head,west,east,risers,tread,landing}=stair, W=nave.half
  const rise=(hall-court)/9, run=(foot-head)/9
  for(let i=0;i<9;i++) rest.block(-W,court-1,head,west-1,court+rise*(i+1),foot-run*i,0,'bn')
  const quarter=(risers*tread+3*landing)/4+landing/4
  let z=foot, y=court
  for(let k=0;k<4;k++) {
    const slope=quarter-landing, h=(hall-court)*slope/(risers*tread), top=min(hall,y+h)
    rest.face([west,y,z],[east,y,z],[east,top,z-slope],[west,top,z-slope])
    if(k<3) rest.face([west,top,z-slope],[east,top,z-slope],[east,top,z-quarter],[west,top,z-quarter])
    else rest.face([west,top,z-slope],[east,top,z-slope],[east,hall,head],[west,hall,head])
    z-=quarter
    y=top
  }
  for(const [a,b] of [[west-1,west],[east,W]]) for(let i=0;i<13;i++) {
    const p=foot+.8-i*(foot+.8-head)/13, q=foot+.8-(i+1)*(foot+.8-head)/13
    const u=court+(hall-court)*min(1,max(0,foot-p)/(foot-head))+1.4, v=court+(hall-court)*min(1,(foot-q)/(foot-head))+1.4
    rest.face([b,u-5,p],[b,v-5,q],[b,v,q],[b,u,p])
    rest.face([a,v-5,q],[a,u-5,p],[a,u,p],[a,v,q])
    rest.face([a,u,p],[b,u,p],[b,v,q],[a,v,q])
    if(!i) rest.face([a,court-1,p],[b,court-1,p],[b,u,p],[a,u,p])
  }
  for(let i=0;i<12;i++) {
    rest.matrix=seatAt(i)
    rest.block(-7.4,0,-6.8,7.4,1.1,6.8,0,'b')
    rest.block(-6.4,1.1,-5.8,6.4,2.2,5.36,0,'b')
    rest.block(-5.5,2.2,-5,5.5,6,4.12,0,'b')
    rest.block(-5.7,6,-4.6,5.7,24,-2.9,0,'b')
    rest.block(-5.7,6,-2.9,-3.8,9.6,2.6,0,'b')
    rest.block(3.8,6,-2.9,5.7,9.6,2.6,0,'b')
  }
  collide('rest',rest)

  // The far view of a mountain does not fit the common budget. It stands in the
  // world itself, see far.ts. This speck only satisfies the loader.
  const speck=new Stone()
  speck.block(-1,700,-1,1,702,1)
  ctx.silhouette({name:'donjon',geometry:speck.geometry(),position:zero,ink:0,tone:1})
}
