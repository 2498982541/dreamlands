import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { bakedTerrain } from '../../../tools/world/runtime.ts'
import { apron, at, Cut, ring, scree, slab, snow, stone, tau } from '../leng/stone.ts'
import { crag } from '../leng/crag.ts'
import { annals } from './annals.ts'
import { crypt } from './hall.ts'
import { ceiling, maze } from './maze.ts'
import { merchant, priest, lamp } from './priest.ts'
import { centre } from './site.ts'

export const inputs=['src/regions/leng/{site,stone,crag}.ts','build/world-patches.json']

function enclosure(g:Cut,body:Cut,far:Cut,rng:()=>number) {
  // Side lengths vary by course. The arch is sprung from two unsplit slabs.
  function wall(x:number,z:number,yaw:number,len:number,start=0) {
    body.map=g.map=at(x,0,z,yaw)
    body.box(0,start-.17,-.75,len,5.54-start,1.55)
    g.box(0,start-.16,-.87,len,5.53-start,1.46,stone,.32)
    for(let y=start;y<5.26;y+=.88) {
      const n=Math.ceil(len/(2.41+.64*rng()))
      let l=-len/2
      for(let i=1;i<=n;i++){
        const r=-len/2+len*i/n+(i===n?0:.83*(rng()-.5))
        const b=y>0?y:-1.3,depth=.56+.33*rng()
        g.box((l+r)*.5,b,-.29,r-l-.028,y+.868-b,depth,slab,.52+.45*rng(),.038+.055*rng())
        l=r
      }
    }
  }
  wall(-2.89,-21,Math.PI,40.42)
  wall(32.89,-21,Math.PI,17.22)
  wall(9.2,21,0,64.6)
  wall(41.5,0,Math.PI/2,42.05)
  wall(-23.1,0,-Math.PI/2,42.05)
  // Bring the load of the long blind wall down onto the arch.
  body.map=g.map=at(21,0,-21)
  body.box(0,3.87,.84,7.42,1.43,2.2)
  g.box(0,3.73,.64,7.74,1.61,2.02,stone,.48)
  for(const s of [-1,1]){
    body.box(s*2.964,0,.63,1.4,3.9,2.75)
    g.box(s*2.97,-.71,.7,1.44,3.64,3.16,slab,.77,.14)
    g.box(s*3.12,2.63,.636,1.49,1.29,2.58,slab,.63,.088)
    g.box(s*3.18,0,.33,1.44,.43,3.65,slab,.62,.075)
  }
  for(let i=0;i<11;i++){
    const row=(j:number)=>{
      const a=j*Math.PI/11
      return [[2.24*Math.cos(a),2.62+1.047*Math.sin(a)],[3.24*Math.cos(a),2.65+1.74*Math.sin(a)]]
    }
    const front=row(i+.018),back=row(i+.982)
    g.loft([-.94-.15*rng(),1.97].map(z=>[front[0],back[0],back[1],front[1]].map(([x,y])=>[x,y,z] as const)),slab,.69+.29*rng())
  }
  g.box(0,4.25,.24,8.57,1.1,2.33,slab,.89,.082)
  g.map=body.map=far.map=at(0,0,0)
  const outer=[[-24,-21.8],[42.45,-21.8],[42.45,21.8],[-24,21.8]]
  const rim=(y:number)=>outer.map(([x,z])=>[x,y,z] as const)
  far.loft([rim(-.63),rim(5.91),[[-17,7.42,-3],[32,7.42,-3],[32,7.42,3],[-17,7.42,3]]],stone)
  for(const c of [g,body]){
    c.join(rim(5.17),rim(5.86),slab,.82)
    // The dome, including the hollow below it, passes through the roof.
    const row=(f:number)=>Array.from({length:48},(_,i)=>{
      const [a,b]=outer[Math.floor(i/12)],[u,v]=outer[(Math.floor(i/12)+1)%4]
      const t=(i%12)/12,x=a+(u-a)*t,z=b+(v-b)*t
      const k=1-f+f*11.72/Math.hypot(x-centre,z)
      return [centre+(x-centre)*k,5.86+1.12*f,z*k] as const
    })
    for(let i=0;i<5;i++) c.join(row(i/5),row((i+1)/5),slab,.81)
  }
  const top=[[5.8,13.66],[6.3,13.47],[7.87,11.25],[9.52,7.43],[10.11,3.61],[10.27,.57]]
  const rows=top.map(([v,r])=>ring(28,t=>[centre+r*Math.sin(t),v,r*Math.cos(t)]))
  for(let k=1;k<rows.length;k++){
    g.join(rows[k-1],rows[k],slab,.74)
    body.join(rows[k-1],rows[k],slab,1)
  }
  g.cap(rows.at(-1)!,slab,.73)
  body.cap(rows.at(-1)!,slab,1)
  far.loft(top.filter((_,i)=>i%2===1).map(([v,r])=>ring(12,a=>[centre+r*Math.sin(a),v,r*Math.cos(a)])),stone)
  for(const s of [-1,1]){
    for(let i=0;i<41;i++){
      const x=-23.6+(i+.5)*1.601
      g.box(x,5.41,s*21.47,1.581,.53+.31*rng(),1.03+.54*rng(),slab,.57+.43*rng(),.084)
    }
    for(let i=0;i<25;i++) g.box(9.2+s*33,5.37,(i-12)*1.7,1.37,.59+.31*rng(),1.68,slab,.74,.113)
  }
}

export const bake:Bake=async ctx=>{
  const rng=random('prehistoric monastery')
  const house=new Cut(),body=new Cut(),far=new Cut(),stones=new Cut()
  enclosure(house,body,far,rng)
  const [east,y,south]=ctx.site.origin
  const terrain=bakedTerrain('build/assets/world',['monastery'])
  const bed=(x:number,z:number)=>terrain.sample('surface',east+x,south+z).height-y
  apron(ctx,bed,62,snow)
  const pass=(x:number,z:number)=>Math.min(Math.abs(x+z*(z<0?.61:-.085)),
    Math.abs(x-21)+Math.max(0,z+21))<6 ||
    x>-31 && x<46 && Math.abs(z)<33
  for(let i=0;i<32;i++){
    const a=(i+.27*rng())*tau/32,r=49+5*rng()
    const x=9+r*Math.sin(a),z=r*Math.cos(a)
    if(pass(x,z)) continue
    const w=1.53+1.28*rng(),h=6+8.8*rng()
    const yaw=a+.69*rng()
    crag(stones,body,far,rng,x,bed(x,z)-.54,z,w,1.2+rng(),h,yaw)
    for(let j=0;j<4;j++){
      const u=x+(rng()-.5)*7,v=z+(rng()-.5)*8
      if(!pass(u,v)) crag(stones,body,far,rng,u,bed(u,v)-.27,v,.76+rng(),1.26,.8+2.8*rng(),yaw)
    }
  }
  for(let i=0;i<139;i++) {
    const x=rng()*131-62,z=rng()*124-62
    if(pass(x,z) || x>-24 && x<42 && Math.abs(z)<23) continue
    const r=.55+1.3*rng()
    crag(stones,body,far,rng,x,bed(x,z)-.23,z,r,r*.7,r*(.64+.48*rng()),.87)
  }
  house.emit(ctx,'windowless')
  far.emit(ctx,'far')
  far.silhouette(ctx)
  stones.emit(ctx,'monoliths')
  scree(ctx,bed,9500,72,(x,z)=>x>-24&&x<42&&Math.abs(z)<22 || pass(x,z)&&rng()<.84)
  const ice=new Cut()
  for(let i=0;i<165;i++) {
    const x=-53+109*rng(),z=-53+106*rng()
    if(x>-26 && x<45 && Math.abs(z)<24) continue
    const w=.45+2.41*rng()
    ice.map=at(x,bed(x,z),z,.92)
    ice.loft([[-.41,1],[.096+.23*rng(),.61]].map(([y,r])=>ring(7,t=>[w*r*Math.sin(t),y,.57*r*Math.cos(t)])),snow,.92)
  }
  ice.emit(ctx,'ice')
  const inside=new Cut()
  maze(inside,body)
  ceiling(inside,body)
  inside.emit(ctx,'maze')
  annals(ctx)
  crypt(ctx,body)
  priest(ctx,body)
  merchant(ctx)
  lamp(ctx)
  ctx.collider('precinct',body.geometry())
}
