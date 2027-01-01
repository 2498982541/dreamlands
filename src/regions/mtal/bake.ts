import { Matrix4, Quaternion, Vector3 } from 'three'
import { build,pose,Shape } from '../_kit-middle/model.ts'
import { pi,sides,tau,smooth } from '../_kit-middle/plan.ts'
import { tufts } from '../_kit-middle/stone.ts'
import { bay,beach,racks } from './site.ts'
import { inputs as kit } from '../_kit-middle/model.ts'
import { drift as wander } from '../../terrain/grain.ts'
import { inputs as yard,furnish,strewn,type Thing } from '../_kit-west/yard.ts'
export const inputs=[...kit,...yard]

function shell(f:Shape,open:boolean) {
  for(const k of sides) {
    const point=(u:number,v:number,d:number):[number,number,number]=>{
      const h=Math.sin(u*pi),r=(.92+.08*Math.cos(u*34))*.19
      return [(v-.5)*r*2*h**.62,(k>0&&open?.34:0)*u+k*(.05*h*(1.3-4*(v-.5)**2)+d),u*.51]
    }
    f.patch(0x897f7a,9,4,(u,v)=>point(u,k>0?v:1-v,.029))
    f.patch(0xffe8c9,9,4,(u,v)=>point(u,k>0?1-v:v,.01))
    for(const j of [0,1]) f.patch(0xd8c6ba,9,1,(u,v)=>point(u,j,.009+v*.02))
  }
  if(open) f.ink(1,()=>f.oval(0xfffbde,0,-.021,.31,.073,.073,.073,9))
}
const wood=0x92654a
export const bake=build(w=>{
  const f=w.part('racks-driftwood')
  for(const z of [-4,0,4]) {
    for(const k of sides) {
      const bones:[[number,number,number],[number,number,number],[number,number,number],[number,number,number]]=[
        [k*3.29,-.63,z],[k*3.26,3.44,z],[k*2.17,5.72,z],[k*-.78,7.31,z]]
      f.tube(wood,bones,t=>.26-.135*t,8)
      w.solid(k*3.29,-.48,z,.43,4.24,.43)
      w.distant.tube(wood,bones,t=>.29-.11*t,5)
    }
    f.rod(0xb7835c,[-3.66,4.59,z],[3.66,4.59,z],.13,.14,8)
  }
  f.rod(wood,[0,6.79,-5.83],[0,6.79,5.54],.24,.21)
  const tray=new Shape('rack'),open=new Shape('pearl'),closed=new Shape('oyster')
  shell(open,true)
  shell(closed,false)
  const frames=[],pearl:Matrix4[]=[],seed:Matrix4[]=[]
  for(const k of sides) for(const j of sides)
    tray.rod(wood,[.82*k,-.44,j*3.37],[.72*k,2.01,j*3.27],.16,.11)
  for(const y of [.86,1.74]) {
    tray.block(0x9f7853,0,y,0,1.75,.14,7.6)
    for(const k of sides) tray.block(0xa8896a,k*.85,y,0,.12,.23,7.76)
  }
  for(const [x,z,a] of racks) {
    const m=pose(x,0,z,a)
    frames.push(m)
    w.solid(x,-.36,z,1.74,2.31,7.41,a)
    for(const y of [1.07,1.95]) for(let i=0;i<8;i++) {
      const l=m.clone().multiply(pose(w.rand()-.5,y,i*.88-3.25,.78*w.rand()-.44,.8+w.rand()*.44))
      const stack=w.rand()>.28?seed:pearl
      stack.push(l)
    }
    w.distant.at(m,()=>w.distant.box(wood,0,-.19,0,1.92,2.1,7.7))
  }
  w.repeat('trays-driftwood',tray,frames)
  w.repeat('oysters-shell',closed,seed)
  w.repeat('pearls-nacre',open,pearl)
  const drift=new Shape('shell bank'),places=[]
  // Scallops as the tide leaves them: rim in the sand, the ribbed back up.
  for(let j=0;j<5;j++) {
    const a=j*2.4, size=.42+.34*((j*3%5)/5)
    drift.at(pose(Math.sin(a)*(.2+.17*j),0,(.2+.17*j)*Math.cos(a),a*1.7,size),()=>{
      drift.patch(j%2?0xffefd3:0xe2c3b4,8,2,(u,v)=>{
        const d=(.5-u)*2.6
        return [Math.sin(d)*v*.54,-.05+.27*Math.sin(Math.PI*(.12+.88*v))**.8*(1-.25*(2*u-1)**2)+.03*v*Math.cos(8*Math.PI*u),Math.cos(d)*v*.61]
      })
    })
  }
  for(let i=0;i<113;i++) {
    const x=(w.rand()-.5)*176,z=-9-w.rand()*37
    // The bank of shells lies on the beach like a skin and thins out at both ends.
    const skin=(x:number,z:number)=>{
      const v=(4*Math.sin(x*.12)-9-z)/48
      return beach(x,z)+Math.max(0,v>0 && v<1 ? .38-1.55*Math.abs(2*v-1)**6 : 0)
    }
    const up=new Vector3(skin(x-.6,z)-skin(x+.6,z),1.2,skin(x,z-.6)-skin(x,z+.6)).normalize()
    places.push(new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),up))
      .setPosition(x,skin(x,z),z).multiply(pose(0,0,0,w.rand()*tau,1.2+w.rand())))
  }
  w.repeat('dunes-shell',drift,places)
  tufts(w,'sedge',places.filter((_,i)=>i%2))
  // The divers have drawn their boats up. Baskets and nets wait beside the racks.
  const boats:Thing[]=[-27,-13.5,24,41].map((x,i)=>['punt',x,14.9+.3*i,.3*Math.sin(i*2.7),1.25])
  furnish(w.ctx,beach,[...boats,['nets',-31,5.5,.3],['nets',12,13,-.2],['nets',15,12.5,-.12],['pots-3',-11.4,5.4,.5,1.2],['pots-3',13,3.2,1.9,1.1],['crate',-19.8,6.4,.4],['crate',-18.9,7,1.2],
    ['barrel',-3.9,5.4],['barrel',26.4,7.1],['sacks',3.2,13,.7,.9],['bench',-9.4,12.8,2.9]])
  strewn(w.ctx,beach,w.rand,12,()=>{ const x=(w.rand()-.5)*230; return [x,22+bay(x)+9*w.rand()] },()=>true,.34)
  const dune=w.part('ridge-shell')
  dune.patch(0xeadcca,96,26,(u,v)=>{
    const x=194*(u-.5),z=-9-48*v+4*Math.sin(x*.12)
    return [x,beach(x,z)+.38-1.55*Math.abs(2*v-1)**6,z]
  })
  w.solids.push(dune.geometry())
  // Three lines of surf follow the bays. Red says how much of a crest breaks there, green
  // runs across the wave from the sea side to its lip.
  for(let j=0;j<3;j++) w.effect('roller-'+j,m=>{
    const long=(x:number)=>smooth((108-Math.abs(x))/34)*smooth(1.9*wander(x+97*j,j*31,23)-.42)
    m.patch((u,v)=>(Math.round(255*long(222*(u-.5)))<<16)+(Math.round(255*v)<<8),118,8,(u,v)=>{
      const x=222*(u-.5), tall=long(x)*(.42+.16*wander(x,j*9,7))
      const y=-.10+tall*Math.sin(pi*v**1.6)**1.4
      return [x,y,6.2-8*v+bay(x)*(1-.1*j)+1.5*Math.sin(.15*x+j)+1.1*(wander(x,j*7,9)-.5)]
    })
  },[0,-1.5,34+13*j])
  w.effect('deep',m=>{
    m.oval(0x122330,0,.31,0,4.73,.52,.83,20)
    m.tube(0x16293d,[[-3,.5,0],[-5,.51,-.1],[-6,.94,.13],[-6.7,1.83,.21]],u=>.33-.27*u)
    m.oval(0xf6e4a8,3,.66,-.41,.118,.11,.12,9)
  })
})
