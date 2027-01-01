import { CylinderGeometry } from 'three'
import { build,pose,Shape,type P } from '../_kit-middle/model.ts'
import { pi,sides,tau } from '../_kit-middle/plan.ts'
import { debris,tufts } from '../_kit-middle/stone.ts'
import { halls } from './site.ts'
export { inputs } from '../_kit-middle/model.ts'

const mud=0xbf5936, lip=0xe48753, deep=0x441d26
function tower(m:Shape,door:Shape,h:number,lean:number) {
  const radius=(y:number)=>4.94-3.25*(y/h)**.68+.23*Math.sin(11*y/h)
  const point=(a:number,y:number,d=0):P=>[lean*(y/h)**2+Math.sin(a)*(radius(y)+d),y,(radius(y)+d)*Math.cos(a)]
  const gap=.32
  m.patch(mud,30,5,(u,v)=>point(gap+(tau-2*gap)*u,v*3.3))
  m.patch(mud,32,1,(u,v)=>point(u*tau,3.3+v*.54))
  m.patch(0x954931,30,2,(u,v)=>point(gap+(tau-2*gap)*u,v*.7,.3-.23*v**3))
  for(const k of sides) {
    const x=k*1.37
    m.block(lip,x,-.37,4.03,.47,3.38,1.09,.16)
    m.rod(lip,[x,2.8,4.14],[0,3.76,4.09],.36,.24,9)
    door.block(deep,k*.59,-.26,3.74,1.18,3.45,.17)
    door.ink(1,()=>door.rod(0xfac569,[k*.22,1.1,3.85],[k*.22,1.53,3.85],.073))
  }
  m.block(mud,0,3.11,3.86,2.61,.79,.54)
  // From a square bay to the circular lip, then down the throat of the flute.
  let y=3.84
  for(let j=0;j<3;j++) {
    const base=y+(h-y-1.3)/(4-j)
    m.patch(mud,32,5,(u,v)=>point(u*tau,y+(base-y)*v))
    const n=[9,7,6][j],s=tau/n,dh=1.33
    for(let i=0;i<n;i++) {
      const a=s*i+.32*j,off=(i+j)%3===0?.42:.28
      const hole=(t:number,k:number):P=>{
        const c=Math.cos(t*tau),b=Math.sin(t*tau)
        const l=1/Math.max(Math.abs(c),Math.abs(b))
        const r=[0,off+.19,off+.12,off,off*.81][k]
        return point(a+c*(k?r/radius(base):l*s*.5),base+dh*.5+b*(k?r:l*dh*.5),[0,.074,.142,.087,-.46][k])
      }
      m.patch((_,v)=>v>.8?deep:v>.2?lip:mud,16,4,(u,v)=>hole(u,Math.round(v*4)),.5)
      m.oval(deep,...point(a,base+dh*.5,-.51),off,.43,off,6)
    }
    y=base+dh
  }
  m.patch(mud,32,4,(u,v)=>point(u*tau,y+(h-y)*v))
  m.turn(lip,lean,0,[[h-.08,1.56],[h+.04,1.81],[h+.37,1.66],[h+.57,1.47],[h+.57,1.04],[h-.85,1.06]],24)
}

export const bake=build(w=>{
  for(const [i,[h,lean]] of [[14,-.61],[21,1.58],[32,-2.08]].entries()) {
    const m=new Shape('termite'),door=new Shape('acacia')
    tower(m,door,h,lean)
    const transforms=halls.filter(a=>(a[3]<17?0:a[3]<28?1:2)===i).map(([x,z,a,actual])=>{
      const t=pose(x,0,z,a,1,actual/h,1)
      w.solids.push(new CylinderGeometry(1.44,4.5,h,12).translate(0,h*.5,0).applyMatrix4(t))
      w.distant.at(t,()=>w.distant.turn(mud,0,0,[[-1,5.41],[4,4.12],[h*.79,2],[h,1.66]],9))
      return t
    })
    w.repeat('towers-adobe-'+i,m,transforms)
    w.repeat('doors-acacia-'+i,door,transforms)
  }
  const frame=w.part('hive-adobe')
  for(const k of sides) {
    for(let i=0;i<5;i++) {
      const z=27-i*12.4,x=k*(26.8+2*Math.sin(.47*i))
      frame.turn(mud,x,z,[[-.53,2.98],[2.2,2.74],[5,1.47],[7.64,.78],[8.31,.48],[8.61,0]],11)
      w.solid(x,-.44,z,4.43,5.31,4.1)
      if(i===2) continue
      frame.block(mud,x,-1,z-6,2.15,5.18,12.4,.39)
      w.solid(x,-1,z-6,2.15,5.18,12.4)
    }
    for(const z of [28,-31]) {
      frame.block(mud,16*k,-.54,z,23,5.47,2.13,.42)
      w.solid(16*k,-.54,z,23,5.47,2.13)
      frame.turn(lip,5*k,z,[[-.8,2.01],[3.7,1.59],[5.44,1.22],[8.29,.82],[10.58,.32],[10.73,0]],14)
      w.solid(5*k,-.4,z,3,7,3.1)
    }
  }
  for(const z of [28,-31]) {
    frame.arch(mud,0,4.21,z,4.49,2.56,1.67,2.05,20)
    w.solid(0,6.7,z,7.68,1.6,2)
  }
  const points:P[]=Array.from({length:63},(_,i)=>{
    const a=i*2.41,r=31+w.rand()*5
    return [r*Math.cos(a),0,r*Math.sin(a)]
  })
  debris(w,0xae5c41,points,1.8)
  tufts(w,'sedge',points.map(p=>pose(...p,pi*w.rand(),1.46)))
})
