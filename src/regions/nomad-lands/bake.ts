import { build,Parts,pose,grid } from '../_kit-west/model.ts'
import { sides,tau } from '../_kit-west/plan.ts'
import { camps,wagons } from './site.ts'
import { furnish,landOf,planted,strewn } from '../_kit-west/yard.ts'
export { inputs } from '../_kit-west/yard.ts'

const oak=0x6c3926, rim=0x3d3028,amber=0xffbc51
function caravan(cloth:number,height:number) {
  const p=new Parts()
  p.box(oak,0,1.36,0,5,.41,8.41)
  p.box(rim,0,1.77,-3.87,4.91,3.17,.28)
  for(const k of sides) {
    p.box(oak,1.85*k,1.77,3.93,1.34,3.13,.31)
    p.box(rim,1.22*k,1.77,4.08,.24,3.18,.22)
    p.box(oak,2.35*k,1.77,0,.21,1.31,7.93)
    for(const j of sides) {
      p.box(cloth,2.34*k,3.08,j*2.42,.27,1.83,3.06)
      p.box(oak,2.38*k,1.85,j*3.94,.34,3.15,.34)
      const x=k*2.72, z=j*2.48
      p.ring(rim,0,0,0,1.26,.145,16).rotateZ(Math.PI/2).translate(x,1.4,z)
      for(let i=0;i<5;i++) p.box(0xac6934,0,-1.26,0,.16,2.52,.12).rotateX(i*tau/10).translate(x,1.4,z)
      p.rod(rim,[0,1.4,z],[k*3,1.4,z],.26)
    }
    p.box(rim,2.34*k,4.74,0,.31,.24,8.42)
    p.box(oak,2.34*k,3.08,0,.24,1.73,.15)
    p.rod(oak,[k*1.74,1.42,4],[k*.63,.35,7],.16,.09)
    p.add(cloth,grid(12,1,(u,v)=>[2.84*Math.cos(tau*(k<0?u:1-u)*.5),
      4.91+2.14*Math.sin(u*tau*.5)*v,k*3.98]))
  }
  p.box(rim,0,4.45,4,2.37,.46,.36)
  p.box(cloth,0,1.76,2.94,3.6,3.05,.19)
  p.add(cloth,grid(12,1,(u,v)=>[2.84*Math.cos(u*tau*.5),4.91+2.14*Math.sin(u*tau*.5),v*9-4.5]))
  for(const z of [-4.46,-1.54,1.54,4.46]) for(let j=0;j<12;j++) {
    const arch=(i:number)=>[2.87*Math.cos(i*tau/24),4.9+2.18*Math.sin(i*tau/24),z] as const
    p.rod(oak,arch(j),arch(j+1),.128,.128,8)
  }
  p.post(rim,-2.29,1.73,4.29,.14,height-1.73,.104)
  p.box(oak,-1.68,height-.35,4.29,2.37,.21,.19)
  for(const [x,y] of [[-2.56,height-1.25],[-.86,height-1.67],[-1.55,height-2.42]]) {
    p.post(oak,x,y,4.29,.051,height-y)
    p.turn(amber,x,y,4.29,[[.37,-.49],[.3,-.31],[.21,0],[.08,.13]],8)
    p.oval(oak,x,y-.51,4.29,.098,.167,.098,6)
  }
  return p
}
export const bake=build(b=>{
  for(let i=0;i<3;i++) {
    const row=wagons.filter((_,j)=>j%3===i)
    b.repeat('wagons-'+i,caravan([0xc98238,0xa14d36,0xe6c887][i],11+i*2),
      row.map(([x,z,a])=>pose(x,0,z,a)))
    for(const [x,z,a] of row) {
      b.solid.box(0,x,0,z,5.45,6.44,8.2,a)
      b.horizon.box(oak,x,.21,z,5,6.34,8,a)
      b.horizon.post(rim,x,6,z,.19,6+i*1.7)
    }
  }
  for(const s of sides) {
    b.post(oak,4*s,0,0,.17,7.5)
    b.solid.post(oak,4*s,0,0,.17,7.5)
    b.rod(oak,[4*s,6,0],[0,7,0],.15)
    b.rod(oak,[4*s,5,0],[6*s,.04,0],.06)
    b.add(0xc99656,grid(3,6,(u,v)=>[s*4*(1-v),6+v-.73*Math.sin(Math.PI*u),s*(.5-u)*6]))
  }
  const ashes=new Parts()
  for(let j=0;j<12;j++) {
    const x=Math.sin(j*2.39),z=Math.cos(j*2.39)
    b.oval(0x6e5f52,x,.147,z,.283,.25,.29,6)
    ashes.oval(j%3 ? 0x8a8078 : 0x4a423d,x*.6,.062,z*.6,.24,.11,.25,5)
  }
  ashes.post(0x232022,0,-.08,0,1.26,.11)
  b.effect('embers',ashes)
  const level=landOf(b.ctx),away=(x:number,z:number)=>camps.every(([u,v])=>Math.hypot(x-u,z-v)>34)
  furnish(b.ctx,level,camps.slice(1).flatMap(([u,v],i)=>[['cart',u+30,v+9*(i-1),i*2],['crate',u-29,v+7,i],['crate',u-28,v+8.2,i+.6],['barrel',u-31,v+5.6]] as const))
  planted(b.ctx,level,[['thorn',42,14,1.1],['thorn',-44,-38,1],['thorn',33,-104,1.2],['thorn',-128,-9,1],['thorn',112,-20,1.15],['umbrella',-57,44,.8],['umbrella',47,-88,.9],['thorn',-12,54,.9],['gorse',18,48,1],['gorse',-48,17,1],
    ...Array.from({length:70},(_,i)=>{ const a=i*2.4,r=34+1.6*i; return ['sedge',r*Math.sin(a),r*Math.cos(a),1.1] as const }).filter(([,x,z])=>away(x,z))])
  strewn(b.ctx,level,b.rng,40,()=>{ const a=6.283*b.rng(),r=36+130*b.rng(); return [r*Math.sin(a),r*Math.cos(a)] },away,.5)
})
