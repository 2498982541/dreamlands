import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { escarpment, scree } from '../sarkomand/crags.ts'
import { ridge } from '../sarkomand/ridge.ts'
import { pose, sides, Stone } from '../sarkomand/masonry.ts'
import { Mass,inputs as rocks } from '../_kit-rock/mass.ts'
import { terraces } from './town.ts'
import { vault } from './vault.ts'
import { coast, hall } from './site.ts'
import { mix, smooth } from '../../terrain/field.ts'

export const inputs=[...rocks,'src/regions/sarkomand/{masonry,crags,ridge}.ts']

export const bake:Bake=async ctx=>{
  const body=new Stone(),sky=new Stone(),cut=new Stone()
  const rng=random('the sides of the rock')
  const {peak,emit}=escarpment(ctx,body,sky)
  terraces(ctx,body,sky)
  vault(ctx,body)
  const scarp=new Stone()
  for(const s of sides) {
    ridge(scarp,body,sky,'jaw '+s,40,s,0,i=>{
      const j=s>0?i:40-i
      const z=-132+9.53*j
      const height=(65+61*rng())*(1-.69*Math.max(0,z/250))
      const u=z<64?84:coast(z)
      return [s*(u+2+3*rng()),z,-11,j===40?-2:height,48-16*Math.max(0,z/250)]
    })
    for(let j=0;j<16;j++){
      const z=33+13.7*j
      peak(s*(coast(z)+1),-3,z,4+5*rng(),7,13+27*rng()*(1-z/310),rng()*.2)
    }
    for(let j=0;j<6;j++){
      const z=41-j*23
      peak(s*(85+8*rng()),-3,z,8,14,37+27*rng(),.24)
    }
    for(const g of [cut,body]) {
      g.frame=pose(0,hall,-25.4)
      g.block(s*28.49,-25.46,-2.2,47.04,53.6,1.82,.58,.38)
      g.block(s*51.1,-26,-34.6,3.78,97.46,65.7,.58,.41)
      g.block(s*5.03,-1,1.47,1.43,6.61,2.73,.76,.154)
    }
  }
  for(const g of [cut,body]){
    g.frame=pose(0,hall,-25.4)
    g.block(0,9.82,0,11.21,24.6,2.22,.61,.18)
    g.block(-14,31,-30,75,42,65,.54,.7)
    g.block(0,-27,-64.4,105,61.22,3.35,.51,.25)
    g.arch(4.23,5.2,4.14,2.09,4.64,.86)
  }
  ridge(scarp,body,sky,'howling',18,0,-1,i=>[-103+11.5*i,-123-6*rng(),57,85+57*rng(),30])
  ridge(scarp,body,sky,'the place of unnameable horrors',17,0,-1,i=>{
    const x=-48+i*5.25
    return [x,-30-9*rng(),94,132+39*rng()+57*Math.exp(-((x+5)**2)/249),37]
  })
  // One face of split basalt leans out over the blind street, from the backs of the upper
  // houses to the lip of the high road. It is open at the tunnel and at the foot of the ramp.
  const jaw=new Mass()
  const chance=(a:number,b:number)=>{ const h=Math.sin(a*127.1+b*311.7)*43758.5453; return h-Math.floor(h) }
  const mouth=(x:number)=>smooth((10.5-Math.abs(x))/2.5), door=(x:number)=>smooth((9.4-Math.abs(x-62))/2.2)
  const crown=(x:number)=>{
    const column=Math.floor(x/4.6), side=Math.max(0,x-34,-70-x)
    return side ? 92-.62*side-11*chance(column,7) : x>21 ? 97-5*chance(column,7) : 94.6-1.7*chance(column,7)
  }
  const face=(u:number,v:number)=>{
    const x=-86+172*u, low=20+16*mouth(x)+16*door(x), y=low+(crown(x)-low)*v
    const c=(x+1.6*Math.sin(y*.071)+.7*Math.sin(y*.19+x*.3))/4.6, k=Math.floor(c), f=Math.abs(2*(c-k)-1)
    const t=(y+21*chance(k,3))/16.5, bed=Math.floor(t)
    const out=3.1*chance(k,1)+2.6*chance(k,bed)-1.1*(t-bed)-2.7*f**7+.35*Math.sin(3.1*x+y*.8)
    // A shoulder stands before the wall that bears the last flight of the road.
    const fall=-22.6+24.6*smooth((y-34)/60), lean=mix(fall,Math.max(fall,-2.4),smooth((10-Math.abs(x+62))/3.6))
    return [x,y,lean+out*(.55+.45*smooth((y-26)/20))] as const
  }
  jaw.patch(264,58,(u,v)=>[...face(u,v)])
  jaw.patch(264,3,(u,v)=>{ const [x,y,z]=face(1-u,0); return [x,y+v*4,z-v*9] })
  // Behind the lip the top gives way to the road that climbs through it.
  jaw.patch(264,5,(u,v)=>{ const [x,y,z]=face(u,1); return [x,y-1.5*v-13*smooth((9.4-Math.abs(x+62))/2)*Math.min(1,5*v),z+(-29-z)*v] })
  for(const side of sides) for(let i=0;i<11;i++)
    jaw.spur(side*(26+i*2.23),61,-26,4.4,23+15*rng(),5.3,side*.67,i,15)
  jaw.emit(ctx,'buttresses')
  ctx.collider('buttresses',jaw.geometry())
  scarp.emit(ctx,'strata-headlands')
  // The cliff projects over the blind street, on stone shoulders at each end.
  for(const s of sides) {
    peak(s*10.15,hall-2,-24.7,5.2,6,59,.23)
    peak(s*17.2,hall-2,-24.7,6.27,6,52,.28)
  }
  cut.emit(ctx,'strata-cut')
  emit()
  scree(ctx,Array.from({length:58},(_,i)=>[(i%2?1:-1)*(3.9+64*rng()),i%3?1.25:8.45,i%3?50.8:20.8]))
  body.solid(ctx,'rock')
  sky.horizon(ctx)
}
