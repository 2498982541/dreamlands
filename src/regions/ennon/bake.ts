import { build,Parts,pose,grid,ramp } from '../_kit-west/model.ts'
import { tau,sides,polar } from '../_kit-west/plan.ts'
import { town } from '../_kit-west/houses.ts'
import { garden } from '../../flora/index.ts'
import { pods } from './site.ts'
export { inputs } from '../_kit-west/model.ts'

const bark=0xc9ad90,amber=0xa88a70,stave=0x633f32,floor=0x94603b
export const bake=build(b=>{
  town(b,{wall:0xc58a5b,roof:0x72493d,beam:stave,trim:0xe6ba76,top:'hip'},pods)
  const trunk=(u:number,v:number)=>{
    const y=32+41*v,a=tau*u
    const r=7.51+3.1*Math.cos(5.1*v)+1.1*Math.sin(14*a+v*2.11)+.66*Math.cos(9*a-7*v)
    return [r*Math.sin(a)+3*Math.sin(v*5.6),y,r*Math.cos(a)] as const
  }
  b.add(bark,grid(84,12,trunk))
  b.horizon.post(bark,0,25,0,13,52,6,8)
  for(const k of sides) {
    b.floor(stave,k*14.5,7.15,0,22,.85,70)
    for(const s of sides) for(const z of [-31,-18,0,18,31])
      b.rod(bark,[k*4,7,z],[k*25,7,z+s*3],.48,.34)
    for(const z of [-37,-21,-7,7,21,37]) {
      const d=Math.abs(z)>28?1:.7
      const path=(t:number)=>[k*(5+27*t+4*Math.sin(t*6)),38-42*t*t,z*(.18+.88*t)] as const
      b.tube(bark,Array.from({length:7},(_,j)=>path(j/6)),t=>d*(5.9-2.9*t)*(1+.05*Math.sin(t*23+z)),16,22)
      for(let j=0;j<6;j++) b.solid.rod(0,path(j/6),path((j+1)/6),d*(5.84-.48*j),d*(5.67-.48*j),8)
      if(d===1) b.horizon.rod(bark,path(0),path(1),8,4,6)
      const x=k*24.63
      b.rod(amber,[x,7,z],[k*18,30,z*.65],.82,1.36)
      b.rod(bark,[x,6.91,z],[k*6,6.94,z],.57,.3)
      b.rod(bark,[k*26,2.93,z],[k*47,-1,z+4],1.4,.61)
    }
  }
  b.floor(floor,0,7.31,0,7,.69,70)
  b.floor(stave,0,-.46,74.5,6.76,.86,3)
  ramp(b,amber,[0,.4,73],[0,8,35],6.76,.58)
  for(let i=0;i<6;i++) {
    const y=1+i*1.18,z=73-(y-.4)*5
    for(const k of sides) b.rod(bark,[k*7,-.61,z],[3*k,y-.41,z],.91,.55)
  }
  // The crown of a tree as large as a village: every bough ends in what would be an oak elsewhere.
  const leaf=new Parts(),sprays=[],crown=garden(b.ctx)
  for(let j=0;j<19;j++) {
    const a=tau*j/19,r=23+b.rng()*23,y=46+b.rng()*18
    const mid=polar(r*.56,a,y),tip=polar(r,a+.29,y+9)
    b.tube(bark,[[0,y-9,0],polar(r*.24,a-.05,y-5),mid,polar(r*.8,a+.2,y+3),tip],t=>3.6-3.1*t,9,9)
    crown.add('oak-bough',tip[0],tip[1]-4,tip[2],a,1.55+.45*b.rng())
    crown.add('oak-bough',...polar(r*.8,a+.15,y-1),a+2,1.3+.4*b.rng())
    const high=polar(r*.62,a+.1,y+12+5*b.rng())
    b.tube(bark,[mid,polar(r*.6,a,y+5),high],t=>1.7-1.2*t,7,5)
    crown.add('oak-bough',high[0],high[1]-3,high[2],-a,1.6+.5*b.rng())
    if(j%2===0) b.horizon.oval(0x929e58,...tip,20,15,20,6)
    for(let i=0;i<12;i++) sprays.push(pose(...polar(r-.3*i,a+.38*b.rng(),Math.floor(37*b.rng())),b.rng()*tau))
  }
  b.tube(bark,[[0,40,0],[1,56,1],[-1,72,0]],t=>6.4-5*t,14,12)
  for(let j=0;j<9;j++) {
    const a=j*2.4,p=polar(3+4.6*Math.sqrt(j),a,68+4*b.rng()-j*.8)
    b.tube(bark,[[0,58,0],polar(3,a,64),p],t=>2-1.4*t,7,5)
    crown.add('oak-bough',p[0],p[1]-3,p[2],a,1.75+.35*b.rng())
  }
  crown.bake()
  b.horizon.oval(0xbabe80,0,78,0,45,25,41,8)
  const petal=new Parts()
  petal.oval(0xffc35c,0,0,0,.16,.047,.39,5)
  for(const m of sprays) leaf.join(petal,m)
  b.effect('fall',leaf)
},[[0xc58a5b],[0x72493d],[stave,floor],[0xe6ba76],[bark,amber]])
