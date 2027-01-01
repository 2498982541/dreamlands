import { BufferGeometry, Float32BufferAttribute, Matrix4 } from 'three'
import { jets, type Arc } from '../_kit-oukranos/jet.ts'
import { random } from '../../core/random.ts'
import type { Bake, BakeContext } from '../../core/site.ts'
import { garden } from '../../flora/index.ts'
import { ground } from '../hatheg-kla/ground.ts'
import { Paint, tau } from '../hatheg-kla/paint.ts'
import { boulders, drop, pebbles, pick, scatter, seat, slabs, splinters, stones, type Bed } from '../_kit-rock/rocks.ts'
import { ascent, path, skai, valley } from './plan.ts'

const slopes=[...valley.slice(0,-1),...ascent]

export const inputs=['build/world-patches.json','src/regions/hatheg-kla/{paint,ground,plan}.ts','src/regions/_kit-rock/*.ts','src/flora/*.ts']

// The gate of the wind: beds of rock that the air has hollowed, hard ones proud, soft ones deep.
function throat(around:number,across:number) {
  const point=(i:number,j:number)=>{
    const t=tau*i/around,u=tau*j/across
    const heavy=2.91+.65*Math.cos(t*3)
    const b=Math.cos(t)*Math.cos(u)
    const y0=8.1*Math.cos(t)+heavy*b, layer=y0*1.05+.35*Math.sin(t*2)
    const bed=.17*Math.tanh(3*Math.sin(layer*2.3))+.10*Math.tanh(4*Math.sin(layer*5.1+1))
    const crag=.24*Math.sin(5*t+3*u)*Math.sin(3*t-2*u)+.13*Math.sin(11*t+4*u)+.09*Math.sin(17*t-7*u)+.05*Math.sin(31*t+9*u)
    const k=heavy+bed*(1-.6*Math.abs(b))+crag+.42*Math.max(0,-Math.cos(t))**2
    const ridge=k*Math.cos(u), z=(9.9+ridge)*Math.sin(t)+.72*Math.sin(4*t)
    return [-8+(k-.7)*Math.sin(u)+Math.sin(4*t)+.25*z-.94*Math.cos(t),5.12+(8.1+ridge)*Math.cos(t)+.57*Math.cos(5*t)+.16*z,z-1.3] as const
  }
  const position:number[]=[],chart:number[]=[],colour:number[]=[],flow:number[]=[],index:number[]=[], row=across+1
  for(let i=0;i<=around;i++) for(let j=0;j<=across;j++) {
    position.push(...point(i%around,j%across))
    // Courses lie level: the chart follows height, not the bend.
    chart.push(i/around*66,j/across*19)
    const [,y]=point(i%around,j%across), warm=.5+.5*Math.sin(y*1.9)
    colour.push(.86+.14*warm,.80+.12*warm,.74+.1*warm)
    flow.push(0,0,1,0)
    if(i<around&&j<across) { const k=i*row+j; index.push(k,k+row,k+row+1,k,k+row+1,k+1) }
  }
  const g=new BufferGeometry().setIndex(index)
  for(const [name,data,size] of [['position',position,3],['strokeUv',chart,2],['color',colour,3],['flow',flow,4]] as const) g.setAttribute(name,new Float32BufferAttribute(data,size))
  g.computeVertexNormals()
  // Both rims of the chart share their light.
  const n=g.attributes.normal, join=(a:number,b:number)=>{ const x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),d=Math.hypot(x,y,z); n.setXYZ(a,x/d,y/d,z/d); n.setXYZ(b,x/d,y/d,z/d) }
  for(let i=0;i<=around;i++) join(i*row,i*row+across)
  for(let j=0;j<=across;j++) join(j,around*row+j)
  for(let k=0;k<n.count;k++) { const x=n.getX(k),z=n.getZ(k),d=Math.hypot(x,z)||1; g.attributes.flow.setXYZW(k,-z/d,0,x/d,0) }
  return g
}

// The young Skai as one skin of water that follows its bowls, and the threads that feed it.
function water(ctx:BakeContext,bed:(x:number,z:number)=>number) {
  const flow=new Paint(), rng=random('springwater')
  flow.grid(520,8,(u,v)=>{
    const x=-208.3+164.34*u,{z,width,y}=skai(x)
    return [x,y+.10*Math.sin(26*v+44*u),z+(v*2-1)*(width*.5+1.9)]
  },0xffffff)
  flow.authored(ctx,'springs',2)
  // Each spring breaks from the crag in thin cords. They leave it level, bend over and part
  // into beads long before they reach the pool.
  const cords:Arc[]=[]
  for(let j=0;j<9;j++) {
    const z0=15.2+j*1.24+rng()*.7, wide=.16+.36*rng(), high=2.0+1.9*rng(), run=1.7+.9*rng()
    for(let k=0;k<4;k++) {
      const off=(rng()-.5)*2*wide, radius=k ? .022+.022*rng() : .05+.03*rng(), reach=run*(.82+.26*rng())
      const end=-46.4+run-reach, side=z0+off*1.35, creek=skai(end)
      const land=Math.abs(side-creek.z)<creek.width*.5+1.9 ? creek.y+.1 : bed(end,side)
      const top=460.75+high
      cords.push({radius,path:t=>[-46.4+run-reach*t,top-(top-land)*t*t,z0+off*(.45+.9*t)]})
    }
  }
  ctx.mesh({name:'cords',position:[0,0,0],geometry:jets(cords),ink:0,tone:1},{repeated:true,authored:true})
  ctx.place('cords',[new Matrix4()])
}

export const bake:Bake=async ctx=>{
  const rng=random('windfall'),bed=ground(ctx,326,257)
  const arch=throat(150,44)
  ctx.mesh({name:'wind-eye',position:[0,507,0],geometry:arch,ink:0,tone:1})
  ctx.collider('wind-eye',throat(60,16).translate(0,507,0))
  ctx.silhouette({name:'throat',position:[0,507,0],geometry:throat(30,9),ink:0,tone:1})
  water(ctx,bed)
  const plants=garden(ctx), rocks:Bed={}
  const normal=(x:number,z:number)=>{ const a=bed(x-1,z)-bed(x+1,z),b=bed(x,z-1)-bed(x,z+1),d=Math.hypot(a,2,b); return [a/d,2/d,b/d] }
  const lay=(list:Parameters<typeof pick>[0],x:number,z:number,w:number)=>{ const name=pick(list as typeof boulders,rng); drop(rocks,name,seat(name,x,bed(x,z),z,w,rng,normal(x,z))) }
  const steep=(x:number,z:number)=>Math.hypot(bed(x-1,z)-bed(x+1,z),bed(x,z-1)-bed(x,z+1))/2
  const wet=(x:number,z:number,r:number)=>{ const s=skai(x); return x>-210&&x<-38&&Math.abs(z-s.z)<s.width+r }
  const tree=(x:number,z:number,size:number)=>{
    const y=bed(x,z), high=y>330, u=rng()
    plants.add(u<(high?.82:.6)?'larch':u<.92?'pine':'birch',x,y-.12-.25*steep(x,z),z,rng()*tau,size*(high?.8:1))
  }
  for(let i=0;i<690;i++){
    const t=tau*rng(),r=24+247*rng(),x=r*Math.cos(t),z=r*Math.sin(t)
    if(path(x,z).d<6||x<-201||wet(x,z,5)) continue
    if(steep(x,z)<.95&&rng()>.33&&bed(x,z)>132) tree(x,z,.45+.45*rng())
    else if(i%4===1) {
      const w=.9+2.6*rng()**2
      if(path(x,z).d>2*w+4) for(let k=0;k<9;k++) {
        const a=rng()*tau,d=k?w*(1.1+1.6*rng()):0
        lay(k?k<4?stones:pebbles:boulders,x+d*Math.cos(a),z+d*Math.sin(a),k?w*(.10+.16*rng()):w)
      }
    }
  }
  for(const [i,[x,,z]] of slopes.slice(1,-2).entries()){
    const [a,,b]=slopes[i],yaw=Math.atan2(x-a,z-b)
    for(let m=3;m<Math.hypot(x-a,z-b);m+=3+6*rng()){
      const offset=(6.4+5.2*rng())*(rng()<.5?-1:1)
      const u=a+m*Math.sin(yaw)+offset*Math.cos(yaw),v=b+m*Math.cos(yaw)-offset*Math.sin(yaw)
      if(path(u,v).d<5.5||wet(u,v,3)||steep(u,v)>.9) continue
      if(rng()<.5) tree(u,v,.42+.4*rng())
      else plants.add(rng()<.6?'gorse':'hawthorn',u,bed(u,v)-.1,v,rng()*tau,.6+.5*rng())
    }
    // Small stuff keeps to the edges of the trail.
    for(let m=0;m<Math.hypot(x-a,z-b);m+=.55) {
      const offset=(2.5+rng()**2*7)*(rng()<.5?-1:1),u=a+m*Math.sin(yaw)+offset*Math.cos(yaw),v=b+m*Math.cos(yaw)-offset*Math.sin(yaw)
      if(wet(u,v,0)) continue
      const w=.05+.3*rng()**3
      lay(w<.14?pebbles:rng()<.7?stones:slabs,u,v,w)
    }
  }
  // The bed of the brook: big stones along the rim, small ones in the water.
  for(let i=0;i<1700;i++) {
    const x=-207+168*rng(),{z,width}=skai(x),side=i%2?1:-1,edge=width*.5+1.2
    const v=z+side*(edge+rng()*4.2-1.1), w=.10+rng()**3*1.35
    if(path(x,v).d>w+3.2&&steep(x,v)<1.5) lay(w<.17?pebbles:w<.5?stones:boulders,x,v,w)
  }
  // The crag from which the springs break.
  for(const [x,z,w] of [[-7,10,2.6],[-10,-12,3.6],[-11,-16,2.8],[-5,-14,2.2],[-41,15,2.1],[-40.4,24.6,2.3],[-40,19,2.5],[-41,27,1.5],[-44.6,13.6,1.6],[-39.6,21.6,2]])
    for(let k=0;k<3;k++) lay(k===1?splinters:k?slabs:boulders,x+(rng()-.5)*w,z+(rng()-.5)*w,w*(k?.62:1))
  scatter(ctx,rocks,{prefix:'crag-',cellSize:90,tint:.86,solid:.5})
  plants.bake()
  const wind=new Paint()
  for(let i=0;i<362;i++) {
    const x=rng()*38-19,z=rng()*37-21,y=rng()**2*9+.31
    wind.tri([x,y,z],[x+.36,y-.021,z+.06],[x+.21,y+.048,z+.031],0xf4c569)
  }
  wind.authored(ctx,'gust')
}
