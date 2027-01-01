import type { BufferGeometry, Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import { garden } from '../../flora/index.ts'
import { sheaf, sheep } from '../../flora/props.ts'
import { pose, tau } from '../hatheg-kla/paint.ts'
import { Croft } from './croft.ts'
import { thatch, oak, beam, straw } from './cottage.ts'
import type { country } from './plan.ts'

type Plan=ReturnType<typeof country>
const wood=0x947053

// Two plump slopes of thatch on the rafters, level from gable to gable. The long
// sag and twist of a house roof make a roof this small look like a broken wing.
function hood(g:Croft,[x,y,z]:Vec3,rng:()=>number) {
  const half=1.45,run=1.3,eave=2.86,ridge=3.76,thick=.16,n=9,steps=4
  const ragged=Array.from({length:2*n+2},()=>.09*(rng()-.5))
  for(const s of [-1,1]) {
    const at=(i:number,j:number,low=0):Vec3=>{
      const t=j/steps,u=(s>0?i:n-i)/n
      return [x+half*(2*u-1),y+eave+(ridge-eave)*t+.1*Math.sin(Math.PI*t)-low,
        z+s*(run*(1-t)+(j?0:ragged[Math.round(u*n)+(s>0?0:n+1)]))]
    }
    for(let i=0;i<n;i++) {
      for(let j=0;j<steps;j++) {
        g.quad(at(i,j+1),at(i,j),at(i+1,j),at(i+1,j+1),0x9d8154,(.9+.16*rng())*(j?1:.86))
        g.quad(at(i,j,thick),at(i,j+1,thick),at(i+1,j+1,thick),at(i+1,j,thick),0x8a5e3b,.75)
      }
      g.quad(at(i,0,thick),at(i+1,0,thick),at(i+1,0),at(i,0),0x8a5e3b,.9+.14*rng())
    }
    for(const i of [0,n]) for(let j=0;j<steps;j++) {
      const edge=[at(i,j),at(i,j+1),at(i,j+1,thick),at(i,j,thick)]
      if(!i) edge.reverse()
      g.quad(edge[0],edge[1],edge[2],edge[3],0x996538)
    }
  }
  g.rod([x-half-.03,y+ridge,z],[x+half+.03,y+ridge,z],.12,.12,0x926034,8)
}

function well(ctx:BakeContext,[x,y,z]:Vec3,solid:Croft) {
  const rng=random('cup of water'),g=new Croft()
  const stone=[0x807b7b,0xc3aa8f,0xb19374,0x9b8479]
  for(let j=0;j<4;j++) for(let i=0;i<13;i++) {
    const a=tau*(i+j*.5)/13,w=j===3?1.34:1.28
    const p=(k:number,r:number,h:number):Vec3=>[x+r*Math.sin(a+k),y+h+.249*j,z+r*Math.cos(a+k)]
    const u=tau/13-.013,tint=stone[Math.floor(4*rng())]
    g.quad(p(0,w,0),p(u,w,0),p(u,w,.244),p(0,w,.244),tint)
    g.quad(p(0,.89,.244),p(u,.89,.244),p(u,.89,0),p(0,.89,0),tint,.52)
    g.quad(p(0,w,.244),p(u,w,.244),p(u,.89,.244),p(0,.89,.244),tint,1.13)
    for(const b of [0,u]) g.quad(p(b,w,0),p(b,w,.244),p(b,.89,.244),p(b,.89,0),beam)
  }
  g.rod([x,.07,z],[x,.29,z],1,.95,0x264854,18)
  for(const s of [-1,1]){
    g.box(x+s*1.07,.96,z,.174,2.59,.184,oak)
    g.box(x+s*1.07,2.72,z,.14,.13,2.16,oak)
    for(const t of [-1,1]) {
      g.rod([x+s*1.07,2.29,z],[x+s*1.07,2.75,z+t*.7],.07,.06,wood)
      g.rod([x+s*1.07,2.8,z+t*1.08],[x+s*1.07,3.53,z],.06,.06,wood)
    }
  }
  g.rod([x-1.45,3.53,z],[x+1.45,3.53,z],.08,.08,wood)
  g.rod([x-1.33,1.98,z],[x+1.43,1.98,z],.147,.144,wood,10)
  g.rod([x+1.427,2.08,z],[x+1.427,1.91,z+.42],.069,.068,beam)
  g.rod([x+1.41,1.91,z+.42],[x+1.76,1.91,z+.42],.05,.05,oak)
  g.rod([x,1.98,z+.146],[x,.26,z+.146],.029,.029,straw)
  g.rod([x,.99,z+1.06],[x,1.41,z+1.06],.19,.26,0x9a6543,10)
  g.rod([x,1.41,z+1.06],[x,1.42,z+1.06],.228,.22,0x402f29,10)
  hood(g,[x,y,z],rng)
  solid.rod([x,-.26,z],[x,1,z],1.32,1.32,beam,13)
  for(const s of [-1,1]) solid.box(x+s*1.07,.97,z,.19,1.89,.19,oak)
  ctx.mesh(g.surface('well'))
}

function shelter(ctx:BakeContext,[x,,z]:Vec3,solid:Croft) {
  const g=new Croft(),roof=new Croft()
  for(const i of [-1,1]) for(const j of [-1,1]) {
    g.box(x+3*i,-.18,z+2.1*j,.29,3.15,.29,oak)
    solid.box(x+3*i,-.18,z+2.1*j,.29,3.15,.29,oak)
    g.rod([x+3*i,1.93,z+2.1*j],[x+1.97*i,2.78,z+2.1*j],.092,.108,beam)
  }
  for(const s of [-1,1]) g.box(x,2.71,z+2.1*s,6.46,.25,.22,wood)
  thatch(roof,7.45,5.6,3,4.32,straw)
  g.add(roof,pose(x,0,z))
  for(let i=0;i<21;i++) g.box(x+(i-10)*.281,0,z-2.1,.253,2.81,.129,i%3?wood:oak)
  solid.box(x,0,z-2.1,6,2.91,.13,wood)
  for(let j=0;j<2;j++) for(let k=0;k<4-j;k++) {
    const dx=x-2.26+j*.32+k*.69
    g.rod([dx,.38+.61*j,z-.49],[dx,.38+.61*j,z-2],.359,.353,0x845337,8)
    g.rod([dx,.38+.61*j,z-.51],[dx,.38+.61*j,z-.465],.288,.29,0xc19768,8)
  }
  solid.box(x-1.19,0,z-1.19,2.9,1.2,1.6,oak)
  ctx.mesh(g.surface('shed'))
}

// Laid without mortar, wider at the foot, with a rough course of stones on edge.
function drywall() {
  const g=new Croft(), rng=random('dry wall'), nx=12, ny=4, rough=Array.from({length:2*(nx+1)*(ny+1)},()=>.07*(rng()-.5))
  for(const s of [0,1]) {
    const at=(i:number,j:number):Vec3=>{
      const n=rough[s*(nx+1)*(ny+1)+j*(nx+1)+i]
      return [(s?1:-1)*(1.26-2.52*i/nx)*-1,.84*j/ny+(j?n*.6:0),(s?-1:1)*(.31-.10*j/ny+(i%nx?n:0))]
    }
    for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) g.quad(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),0xa39a90)
  }
  for(let x=-1.24;x<1.2;) {
    const w=.13+.17*rng()
    g.box(x+w/2,.76,(rng()-.5)*.06,w-.02,.22+.10*rng(),.38+.10*rng(),[0xa39a90,0x8f8880,0xb3a898][Math.floor(rng()*3)])
    x+=w
  }
  return g
}

export function farm(ctx:BakeContext,plan:Plan,bed:(x:number,z:number)=>number) {
  const rng=random('Skai/'+ctx.site.id),rails=new Croft(),solid=new Croft(), nir=ctx.site.id==='nir', plants=garden(ctx)
  well(ctx,plan.well,solid)
  shelter(ctx,plan.shed,solid)
  const flocks:Matrix4[][]=[[],[]],walls:Matrix4[]=[],rows:Matrix4[]=[],sheaves:Matrix4[]=[]
  const barrier=new Croft()
  barrier.box(0,-.2,0,2.5,1.2,.5,oak)
  const free=(x:number,z:number,r:number)=>Math.abs(x-plan.lane(z))>plan.width+r && !plan.cottages.some(c=>Math.hypot(x-c.x,z-c.z)<5.4+r) &&
    ![...plan.pens,...plan.fields].some(([a,b])=>Math.abs(x-a)<9.6+r&&Math.abs(z-b)<9.6+r) && Math.hypot(x-plan.shed[0],z-plan.shed[2])>5+r && Math.hypot(x-plan.well[0],z-plan.well[2])>3+r
  // Nir plants hedges, Hatheg has the mountain at its back and piles up stones.
  function hedge(x:number,z:number,length:number,a:number) {
    const step=nir?1.75:2.45, n=Math.round(length/step)
    for(let i=0;i<n;i++) {
      const k=(i+.5)*length/n-length/2,u=x+k*Math.cos(a),v=z-k*Math.sin(a)
      if(nir) plants.add('hawthorn',u,-.1,v,rng()*tau,.62+.16*rng())
      else {
        walls.push(pose(u,-.12,v,a+(rng()-.5)*.05,1.02,.96+.12*rng(),1))
        solid.add(barrier,pose(u,0,v,a))
      }
    }
  }
  for(const [x,z] of plan.pens){
    for(const s of [-1,1]) {
      if(s*x>0) hedge(x+s*9,z,14,Math.PI/2)
      else for(const sign of [-1,1]) hedge(x+s*9,z+sign*5,4,Math.PI/2)
      for(const j of [0,1]){
        const along=j?14:12
        const at=(t:number,y:number):Vec3=>j?[x+t,y,z+s*6]:[x+s*7,y,z+t]
        for(let i=-along/2;i<=along/2;i+=2) {
          if(!j&&s*x<0&&i===0) continue
          if(j||i>-6&&i<6) rails.rod(at(i,-.3),at(i+.03*rng(),1.2+.1*rng()),.094,.075,oak,7)
          if(i===along/2||!j&&s*x<0&&i===-2) continue
          for(const h of [.38,.94]) rails.rod(at(i,h),at(i+2,h+.05*(rng()-.5)),.058,.052,wood,7)
        }
        if(j) solid.box(x,0,z+s*6,14,1.17,.144,oak)
        else if(s*x>0) solid.box(x+s*7,0,z,.14,1.16,12,oak)
        else for(const t of [-4,4]) solid.box(x+s*7,0,z+t,.14,1.17,4,oak)
      }
    }
    for(let i=0;i<8;i++) flocks[i%3?0:1].push(pose(x+(i%4-1.5)*2.46+rng(),0,z+(i<4?-3:.3)+rng()*2,tau*rng(),(i===2||i===7?.61:.9)+.16*rng()))
  }
  const repeat=(name:string,geometry:BufferGeometry,list:Matrix4[],cellSize:number)=>{
    ctx.mesh({name,geometry,position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize})
    ctx.place(name,list)
  }
  ctx.mesh(rails.surface('folds'))
  repeat('flock-grazing',sheep(true),flocks[0],70)
  repeat('flock-looking',sheep(false),flocks[1],70)
  const furrow=new Croft()
  for(let j=0;j<12;j++) for(const side of [-1,1]) {
    const a=j-5.5-.5*side,b=a+side, h=(k:number)=>.13+.035*Math.sin(k*2.1)+.02*Math.sin(k*5.3)
    furrow.quad([a,-.06,.34*side],[b,-.06,.34*side],[b,h(b)*.8,.12*side],[a,h(a)*.8,.12*side],0x845735)
    furrow.quad([a,h(a)*.8,.12*side],[b,h(b)*.8,.12*side],[b,h(b),0],[a,h(a),0],0x845735)
  }
  for(const [k,[x,z]] of plan.fields.entries()){
    for(const s of [-1,1]) hedge(x,z+s*9.4,17,0)
    hedge(x+8.5*Math.sign(x),z,18,Math.PI/2)
    for(let i=-10;i<=10;i++) rows.push(pose(x,0,z+i*.83,.022*rng()-.01,1.18,.84+.42*rng(),1.21))
    // Corn stands in one field, sheaves in the next, the third is freshly ploughed.
    if(k===0) for(let i=-10;i<=10;i+=1) for(let j=0;j<17;j++) plants.add('corn',x-6.6+j*.82+.3*rng(),.04,z+i*.83+(rng()-.5)*.2,rng()*tau,.92+.2*rng())
    if(k===1) for(let i=0;i<12;i++) sheaves.push(pose(x-5+(i%4)*3.3+rng()*.6,.02,z-5.6+Math.floor(i/4)*5+rng()*.6,rng()*tau,1+.12*rng()))
  }
  furrow.instances(ctx,'ploughed',rows,87)
  ctx.mesh({name:'sheaves',...sheaf(),position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize:90})
  ctx.place('sheaves',sheaves)
  if(walls.length) repeat('field-wall',drywall().surface('').geometry,walls,64)

  // Old trees by the lane, and behind the houses the orchards in crooked rows.
  const grove=nir?[[-15,-11],[-27,9],[-18,16],[17,15],[11,-26],[35,-26],[-19,41],[33,18]]:
    [[-17,-22],[-19,14],[21,6],[29,-9],[14,-29],[19,26],[-24,37],[-8,-47]]
  for(const [i,[x,z]] of grove.entries()) plants.add(nir&&i%3===0?'elm':i%4===1?'ash':'apple',x,-.1,z,rng()*tau,nir&&i%3===0?.62:i%4===1?.6:1.05+.3*rng())
  for(const [x0,z0,cols,lines] of nir?[[-50,40,4,4],[36,-48,4,4]]:[[-52,38,5,6],[44,18,4,6],[-54,-30,4,5]])
    for(let j=0;j<lines;j++) for(let i=0;i<cols;i++) {
      const x=x0+(i-(cols-1)/2)*5.4+(rng()-.5)*1.3,z=z0+(j-(lines-1)/2)*5.2+(rng()-.5)*1.3
      if(Math.hypot(x,z)<73&&free(x,z,.5)) plants.add('apple',x,-.08+bed(x,z),z,rng()*tau,.82+.34*rng())
    }
  // Cottage gardens under the windows, never before a door.
  for(const {x,z,yaw} of plan.cottages) for(let i=0;i<22;i++) {
    const a=(i/21-.5)*8.6,out=3.95+.75*rng()
    const u=x+a*Math.cos(yaw)+out*Math.sin(yaw),v=z-a*Math.sin(yaw)+out*Math.cos(yaw)
    if(Math.abs(a+.17)<1.5||Math.abs(a-1.28)<1.3||Math.abs(a+1.51)<1.3||Math.abs(u-plan.lane(v))<plan.width+.2) continue
    plants.add((['rose','lavender','iris','rose','meadow'] as const)[Math.floor(rng()*5)],u,bed(u,v)-.03,v,rng()*tau,.62+.3*rng())
  }
  plants.bake()
  ctx.collider('farm',solid.geometry())
}
