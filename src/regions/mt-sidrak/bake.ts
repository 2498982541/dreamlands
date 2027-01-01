import { build, grid, Parts, inputs as west } from '../_kit-west/model.ts'
import { Mass, Talus, shelf, inputs as rocks } from '../_kit-rock/mass.ts'
import { sides } from '../_kit-west/plan.ts'
import { floor, crown, rift } from './site.ts'

export const inputs=[...west,...rocks]
const {sin,cos,abs}=Math

export const bake=build(b=>{
  const peaks=new Mass(),scree=new Talus(b.rng,rift)
  for(const side of sides) {
    // Two exposed faces of one fracture. The outside falls in long
    // fluted shoulders, the inside remains almost sheer above the slit.
    const edge=(u:number,t:number)=>{
      const z=side*(u*478-239), h=crown(z)*t
      const ridge=26*abs(sin(z*.042+.7*side))+12*cos(z*.15)+6*sin(.46*z-side)
      const y=floor(z)-6+h+ridge*t-127*Math.max(0,(abs(z)-166)/73)**1.41
      const flutes=abs(sin(.074*z+.39*sin(.18*z)+side-.005*h))
      const lip=6*shelf((y-.31*z)*.038)+2.7*sin(.34*z+.022*h)
      const x=side*(15+32*t+(lip-11*flutes+4*cos(z*.07-h*.011))*(.3+t))
      return [x,y,z] as const
    }
    const crag=(u:number,t:number)=>{
      const [x,y,z]=edge(1-u,1),r=1-t
      const shoulder=sin(Math.PI*r)*(42*abs(sin(z*.056+r*2+side))+14*cos(z*.19+r*4)+12*shelf(9*r+.016*z))
      return [x+side*(r*192+shoulder),y-r*(crown(z)+59)+.66*shoulder,z+19*sin(r*3.8)*cos(z*.04)] as const
    }
    peaks.patch(120,39,edge)
    peaks.patch(120,18,crag)
    for(const side of [edge,crag]) {
      const ridge=grid(14,2,side).toNonIndexed()
      ridge.computeVertexNormals()
      b.horizon.add(0x92877c,ridge)
    }
    b.solid.add(0,grid(70,12,edge))
    b.solid.add(0,grid(70,8,crag))
    for(let j=0;j<17;j++) {
      const z=(j-8)*22+7*b.rng(),h=crown(z)*(.49+.44*b.rng())
      if(j%5===1) peaks.spur(side*(59+42*b.rng()),floor(z)+21,z,18,h,14+b.rng()*12,-side*.83,side+j)
      if(j%4) continue
      const x=side*(14+2*b.rng()),w=3.1+1.6*b.rng()
      peaks.spur(x,floor(z),z,w,h*.24,w*1.55,side*.56,j+side,12)
      b.solid.post(0,x,floor(z)-3,z,w,h*.16,.5*w,7)
    }
    for(let j=0;j<15;j++) {
      const z=(b.rng()-.5)*405,x=side*(7.4+b.rng()*4)
      const stone=b.oval(0xaaa698,x,rift(x,z)-.28,z,1.22,1+b.rng()*2,1.82,6)
      b.solid.add(0,stone.clone())
    }
    for(let i=0;i<72;i++) {
      const z=(b.rng()-.5)*440
      scree.stone(side*(4.2+7*b.rng()),z,.07+.89*b.rng()**4)
    }
  }
  peaks.emit(b.ctx,'summits',8)
  scree.emit(b.ctx)
  const path=new Parts()
  path.add(0xb7a57f,grid(3,160,(u,v)=>[(u-.5)*(15+1.8*sin(v*56)),floor(200-400*v)+.064,200-400*v]))
  b.effect('noon',path)
})
