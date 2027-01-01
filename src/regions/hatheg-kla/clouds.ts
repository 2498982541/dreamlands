import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { Paint, tau } from './paint.ts'

const white=0xfff4dc,blue=0x859ac9,pearl=0xcbd9fa

function ship() {
  const g=new Paint()
  // Stem and stern run out into long tresses. The clouds share the rake of
  // the sails, even in the flute of the keel.
  for(const s of [-1,1]) for(const [y,h,w,tint] of [[-1.7,3.2,4.5,blue],[1.4,1.7,4.7,pearl],[3,.32,4.9,white]]) {
    g.grid(40,4,(u,v)=>{
      const t=2*u-1,beam=(.035+Math.sin(u*Math.PI))**.73
      return [22*t+.8*v+t**5*2,y+v*h+5.3*t**4+2.8*t**7+.42*Math.cos(t*8),
        s*w*beam*(y<0?.23+.77*v:1+.04*v)]
    },tint)
  }
  for(const [x,h,w] of [[-12,18,10],[-1.8,26,14],[10,21,12]]) {
    const top:Vec3=[x-2,h,0]
    g.rod([x,2,0],top,.32,.14,white)
    g.rod(top,[x+3,3,4],.061,.08,pearl,4)
    g.rod(top,[x-4,3,3],.064,.09,pearl,4)
    for(const j of [0,1]) {
      const lip=j?h*.72:h-1,size=w*(j?1:.65),drop=j?h*.49:h*.25
      function wind(u:number,v:number):Vec3 {
        const t=u-.5
        return [x-1+size*(t+.59*Math.sin(v*2.66)+.05*Math.sin(u*6+v*3)),
          lip-v*drop-4*t-2*Math.sin(u*Math.PI)+v*2*Math.sin(u*3.4),
          size*(t*.22+.18*Math.sin(u*Math.PI)+.31*Math.sin(v*Math.PI))]
      }
      g.grid(13,9,wind,j?pearl:white)
      for(const t of [0,1]) for(let i=0;i<8;i++)
        g.rod(wind(i/8,t),wind((i+1)/8,t),.108,.112,white,4)
      g.rod(wind(0,0),wind(1,0),.17,.105,white)
    }
    g.grid(16,1,(u,v)=>[x-2-u*9,h+.75*Math.sin(u*8)+v*(1.1-u),Math.sin(u*6)],white)
  }
  const rng=random('wake of a cloud')
  for(let i=0;i<35;i++) {
    const x=rng()*48-25,z=rng()*8-4,r=1.3+rng()**2*3.1
    g.oval(x,.22+3*(x/26)**4-r*.28,z,r*1.56,r*.62,r*.81,i%3?pearl:white)
  }
  for(let j=0;j<13;j++) {
    const y=rng()*4,z=5-rng()*10,l=18+27*rng()
    g.grid(19,2,(u,v)=>[-13-u*l, y+Math.sin(8*u+j)*(.4+u*2)+v*(1.4-u),z+1.2*Math.sin(u*9)],j%3?pearl:white)
  }
  return g
}

function shadows() {
  const g=new Paint(),c=0x364771
  for(const [i,a] of [.1,1.3,3.46,4.15,5.26].entries()) {
    const r=[64,91,53,78,111][i],size=.76+r*.006
    const at=(x:number,y:number,z:number):Vec3=>[
      (r+z)*Math.sin(a)+size*x*Math.cos(a),y*size,(r+z)*Math.cos(a)-size*x*Math.sin(a)]
    g.grid(17,12,(u,v)=>{
      const t=tau*u,w=2.9+6.9*(1-v)**2+1.21*Math.sin(9*v)+.62*Math.cos(5*t+v*6)
      return at(w*Math.sin(t)+7*v*v+1.3*Math.sin(7*v+2*i)*(1-v),31*v-9,w*.78*Math.cos(t))
    },c)
    g.oval(...at(7,24,0),2.28*size,3.3*size,2*size,c)
    for(const s of [-1,1]) {
      const elbow=at(6+9*s,21+s*i*.78,1)
      g.rod(at(5,18,0),elbow,2.42,1.43,c)
      g.rod(elbow,at(7+13*s,27+s*i*.75,-3),1.46,.53,c)
      g.grid(14,8,(u,v)=>{
        const veil=7+8*Math.sin(Math.PI*(1-u))+.89*Math.cos(13*u+i)
        return at(5+s*9*u-v*v*7,19+(2+s*i*.78)*u-v*veil,1+2*Math.sin(v*4+u*11))
      },c)
    }
  }
  return g
}

export function clouds(ctx:BakeContext) {
  const rng=random('memories of the gods'),ring=new Paint(),surf=new Paint(),sea=new Paint()
  for(let i=0;i<38;i++){
    const start=rng()*tau,d=.57+rng()*1.53,r=171+rng()*161,y=642+rng()*88,w=28+rng()*74
    ring.grid(36,5,(u,v)=>{
      const a=start+u*d
      const radius=r+21*Math.sin(a*5+i)+v*30
      return [Math.sin(a)*radius,y+w*v+14*Math.sin(a*10)+29*Math.cos(a*3.1),Math.cos(a)*radius]
    },i%3?pearl:white)
  }
  for(let i=0;i<23;i++){
    const start=rng()*tau,r=34+rng()**2*70,y=-4.7+rng()*3,w=7+rng()*8
    surf.grid(23,4,(u,v)=>{
      const a=start+u*1.14
      const radius=r+4*Math.cos(a*7)+v*6
      return [Math.sin(a)*radius,y+w*v+1.7*Math.sin(a*9+start),Math.cos(a)*radius]
    },i%2?pearl:white)
  }
  sea.grid(116,44,(u,v)=>{
    const a=-tau*u,r=20.5+v*94+v**5*1520
    return [Math.sin(a)*r,.24+.82*Math.sin(11*a+r*.15)+.55*Math.cos(a*21-r*.31)+1.1*Math.cos(a*6+r*.16)-v**5*33,Math.cos(a)*r]
  },pearl)
  ring.authored(ctx,'aureole',8)
  sea.authored(ctx,'cloud-sea',32)
  surf.authored(ctx,'pale-vapours',4)
  ship().authored(ctx,'cloud-ship')
  shadows().authored(ctx,'revel',3)
}
