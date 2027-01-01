import { Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { bakedTerrain } from '../../../tools/world/runtime.ts'
import { crag } from '../leng/crag.ts'
import { apron, at, Cut, eye, type Height, horn, purple, ring, scree, shale, soot, stone } from '../leng/stone.ts'
import { Silk, holds, hung, orb } from './silk.ts'

export const inputs=['src/regions/leng/{stone,crag}.ts','build/world-patches.json']

function spinner(g:Cut,body:Cut,bed:Height) {
  const l=at(-5.5,0,-6,.41)
  g.map=body.map=l
  const bulb=(n:number)=>Array.from({length:n/2+1},(_,i)=>{
    const a=(.05+.9*i/(n/2))*Math.PI,r=Math.sin(a)
    return ring(n,t=>{
      const f=r*(1+.058*Math.cos(7*t)+.038*Math.sin(a*6+3*t))
      return [2.48*f*Math.sin(t),3.71+2.26*f*Math.cos(t)+.75*Math.cos(a),-1.89-3.05*Math.cos(a)]
    })
  })
  const abdomen=bulb(36)
  for(let i=1;i<abdomen.length;i++){
    const a=abdomen[i-1],b=abdomen[i]
    for(let k=0;k<a.length;k++) {
      const j=(k+1)%a.length,f=Math.min(k,35-k)
      const chevron=f<7 && i>3 && i<14 && (i+Math.floor(f*.72))%4===1
      g.face([a[k],a[j],b[j],b[k]],chevron?soot:purple,.72+.26*Math.sin(i*1.3+k*.16)**2)
    }
  }
  g.cap(abdomen[0],purple,.7)
  g.cap(abdomen.at(-1)!,purple,.7)
  body.loft(bulb(10),stone)
  g.oval(0,2.83,1.23,1.64,1.37,1.87,purple,.71,24)
  body.oval(0,2.83,1.23,1.64,1.37,1.87,stone,1,10)
  for(const s of [-1,1]){
    for(const [i,v] of [-1.62,-.52,.44,1.54].entries()){
      const u=i===0 ? 5.81 : 6.34
      const [x,,z]=l(s*u,0,4.13*v)
      const pts:Vec3[]=[[s*1.01,2.73,v*.65+.82],[s*2.12,3.17,v*1.41+.45],
        [s*(u-.86),5.46-i*.24,v*2.68],[s*(u+.51),1.66,v*3.74],[s*u,bed(x,z)-.12,4.13*v]]
      for(let j=1;j<pts.length;j++){
        const a=pts[j-1],b=pts[j]
        const w=[.36,.285,.225,.109][j-1],r=j===4?.028:w*.65
        g.rod(a,b,w,r,purple,.87,10)
        g.oval(...a,w*1.14,w*1.15,w*1.14,soot,.97,10)
        body.rod(a,b,w,r,stone,1,6)
        for(let k=1;k<=5;k++){
          const p=new Vector3(...a).lerp(new Vector3(...b),k/7)
          const tine=p.clone().add(new Vector3(s*.26,.29,.13))
          g.rod(p.toArray(),tine.toArray(),.052,.009,horn,.52,5)
        }
      }
    }
    for(let k=0;k<4;k++){
      const a=[.27,.59,.96,.26][k],r=[.257,.167,.136,.152][k]
      const v=[3.06,3.31,3.1,3.53][k],d=3.05-.33*a*a-.31*(v-2.95)
      g.oval(s*a,v,d,r,r*1.1,r*.91,soot,.86,10)
      g.oval(s*a,v,d+r*.71,r*.41,r*.47,r*.31,eye,.83,9)
    }
    g.oval(s*.62,2.237,2.76,.49,.556,.51,soot,.86,14)
    g.rod([s*.62,2.23,3.03],[s*.59,1.76,3.48],.176,.139,horn,.83)
    g.rod([s*.59,1.76,3.48],[s*.26,1.41,3.13],.14,.012,horn,.76)
    g.rod([s*.97,2.58,1.99],[s*1.61,2.11,3.42],.284,.14,purple,.91)
    g.rod([s*1.61,2.11,3.42],[s*1.34,1.49,3.79],.14,.096,purple,.82)
  }
}

export const bake:Bake=async ctx=>{
  const {sample}=bakedTerrain('build/assets/world',['valley-spiders'])
  const [east,y,south]=ctx.site.origin
  const bed=(x:number,z:number)=>sample('surface',x+east,z+south).height-y
  const rng=random('spider valley')
  const body=new Cut(),g=new Cut(),rocks=new Cut(),far=new Cut()
  spinner(g,body,bed)
  g.emit(ctx,'spinner')
  for(const s of [-1,1]) for(let i=0;i<17;i++){
    const x=s*(16+rng()*19),z=-42+i*5+rng()*3.5
    const h=6+Math.pow(rng(),2)*19,w=2.11+rng()*3
    crag(rocks,body,far,rng,x,bed(x,z)-.84,z,w,3.7,h,.85+.5*rng())
  }
  for(const [x,z,h] of [[-19,-11,29],[18,-14,29],[-12,24,24],[23,28,21],[-15,-31,19],[14,-36,36]]) {
    crag(rocks,body,far,rng,x,bed(x,z),z,3.7,4.37,h,1.51)
  }
  for(let i=0;i<104;i++) {
    const x=(rng()-.5)*83,z=(rng()-.5)*83
    if(Math.abs(x)<12) continue
    crag(rocks,body,far,rng,x,bed(x,z)-.38,z,1.6,1.48,.82+2.82*rng(),.91)
  }
  const web=new Silk(),fine=new Silk(),hold=holds(rocks.geometry())
  orb(web,fine,'the great web',[3.6,13.2,-11.7],[0,0,9],ring(22,a=>{
    const x=Math.sin(a),y=Math.cos(a)
    const r=Math.min(13.4/Math.abs(x),(y>0?9:8)/Math.abs(y))
    return [x*r,y*r+13.4+1.16*Math.cos(7*a),-12-1.56*x]
  }),11,[14,17],hold)
  orb(web,fine,'the web of the bank',[-12.5,14.2,9],[5,0,0],ring(17,a=>[-15+1.2*Math.cos(a),13.4+6.4*Math.cos(a),8+13.4*Math.sin(a)]),8,[4,6],hold)
  // Lines let out from crag to crag, one below the other, each sagging by its own weight.
  for(const s of [-1,1]) for(let k=0;k<6;k++) {
    const a=hold([s*16.5,8+2.3*k,-12.5]),b=hold(s>0?[21,7+k*1.5,25]:[-13,7+k*1.6,21]),c=hold(s<0?[-15,5+k*1.6,-29]:[14,8+k*2.4,-33])
    web.strand(hung(a,b,1.1+.35*(k%3),16),.019,rng())
    web.strand(hung(a,c,.7+.3*(k%2),12),.017,rng())
  }
  web.emit(ctx,'webbing')
  fine.emit(ctx,'webbing-fine')
  rocks.emit(ctx,'cleft')
  far.emit(ctx,'far')
  far.silhouette(ctx)
  ctx.collider('pass',body.geometry())
  apron(ctx,bed,52,shale)
  scree(ctx,bed,4280,45,(x,z)=>Math.abs(x)<2 && z>0)
}
