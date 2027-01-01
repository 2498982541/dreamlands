import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { at, inputs as common, pose, Relief, skyline, tau } from '../pnath/relief.ts'
import { shore } from '../pnath/shore.ts'

export const inputs=[...common,'src/regions/pnath/shore.ts']
const {cos,sin}=Math

export const bake:Bake=async ctx=>{
  const rng=random('salt on a dead lake'),sil=new Relief()
  for(let i=0;i<3;i++){
    const salt=new Relief(),places=[]
    // Six-sided prisms of rock salt grown out of one root, every one with its own bearing and point.
    for(let k=0;k<11;k++){
      const lead=k===0,a=k*2.4+i,lean=lead?.10:.16+.30*rng(),h=lead?118:28+72*rng(),w=(lead?6.4:2.2+3.4*rng()),foot=lead?0:4+7*rng(),turn=rng()*tau
      const flat=.72+.28*rng(),tip=.86+.07*rng(),skew=rng()*.12
      for(let side=0;side<6;side++) {
        const edge=(q:number,v:number,r:number)=>{
          const b=turn+(side+q)*tau/6
          return [foot*sin(a)+lean*h*v*v*sin(a)+r*sin(b),h*v+(v>.8?skew*r*sin(b)*2:0),foot*cos(a)+lean*h*v*v*cos(a)+r*cos(b)*flat] as const
        }
        const rows=[[0,1],[.22,.965],[.225,.93],[.55,.90],[.553,.86],[tip,.80],[1,.02]]
        salt.grid(2,rows.length-1,(u,_v,_i,j)=>edge(u,rows[j][0],w*rows[j][1]),(_u,v)=>.55+.45*v)
      }
    }
    for(let j=0;j<21;j++){
      const side=j%2?1:-1,x=side*(36+3.14*j+35*rng())
      const z=j*7-94+19*i,h=1.32+.69*sin(j*.17)+.37*rng(),a=-side*1.57+.59*(rng()-.5)
      places.push(pose(x,-19,z,a,.61+rng(),h,1))
      if(i===0 && j%3<2){
        const f=at(x,-19,z,a)
        sil.grid(5,4,(u,v)=>{
          const r=12-10.6*v,a=u*tau
          return f(r*sin(a)+29*v*v,v*h*113,r*cos(a))
        },.92)
      }
    }
    salt.instances(ctx,i?'halite-'+i:'salt-spines',places,1,192)
  }
  shore(ctx,true)
  skyline(ctx,sil)
}
