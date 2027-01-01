import type { Matrix4 } from 'three'
import { pose, Shape, type Works, type P } from './model.ts'
import { tau, pi, sides } from './plan.ts'
import { garden } from '../../flora/index.ts'
import type { Kind } from '../../flora/kinds.ts'

// Fold a jointed bedding plane over a broken ridge. The chip at the brow
// and the offsets at the two lower beds move with the bedding.
export function ledge(m:Shape,c:number,n:number) {
  const {rand}=m,lean=rand()*.5-.25,tilt=rand()*.33-.16
  const radii=Array.from({length:n},()=>.84+.29*rand())
  const scar=Array.from({length:n},()=>rand()*.18)
  const bed=[[-.63,.91],[.07,1],[.24,.91],[.28,.97],[.54,.88],[.62,.74],[.67,.82],[.89,.71],[.97,.61],[1.02,.43],[1.04,.05]]
  m.patch((_,v)=>v>.8?c+0x0a0908:c,n,bed.length-1,(u,v)=>{
    const a=u*tau,i=Math.round(u*n)%n,j=Math.round(v*(bed.length-1))
    const [h,r]=bed[j]
    const t=r*(radii[i]-(j===5||j===2?scar[i]:0))
    const x=t*Math.sin(a),z=t*Math.cos(a)
    return [x+lean*v,h+x*tilt+z*.1+scar[i]*r*.4,z+.07*Math.sin(v*8)]
  },.32)
  m.turn(c,lean,.07*Math.sin(8),[[1.01,.084],[1.044,.031],[1.044,0]],n)
}

export function outcrop(w:Works,name:string,c:number,places:Matrix4[],solid=true) {
  for(let i=0;i<Math.min(9,places.length);i++) {
    const model=new Shape(name+i)
    ledge(model,c,12+i%4)
    const batch=places.filter((_,j)=>j%9===i)
    w.repeat(name+'-'+i,model,batch,272)
    if(solid) {
      const shape=model.geometry()
      for(const m of batch) w.solids.push(shape.clone().applyMatrix4(m))
    }
  }
}

export function debris(w:Works,c:number,plots:P[],size=1) {
  const chips=new Shape('scree')
  for(let i=0;i<6;i++) {
    const s=.08+chips.rand()*.26
    chips.at(pose(2*chips.rand()-1,-.06,chips.rand()-.5,i,s,.64*s,.77*s),()=>{
      chips.turn(c,0,0,[[-.5,.96],[.42,1],[.74,.79],[.95,.39],[.98,0]],6)
    })
  }
  w.repeat('scree',chips,plots.map(p=>pose(...p,w.rand()*tau,size*(.68+w.rand()))),70)
}

export function tufts(w:Works,kind:Kind,points:Matrix4[],trees:readonly (readonly [kind:Kind,x:number,y:number,z:number,size:number])[]=[]) {
  const plants=garden(w.ctx)
  for(const [kind,x,y,z,size] of trees) plants.add(kind,x,y-.03,z,x*7+z*3,size)
  for(const m of points) {
    const [x,,z]=m.elements, size=Math.hypot(x,z)
    plants.add(kind,m.elements[12],m.elements[13],m.elements[14],Math.atan2(-z,x),.62+.22*size)
  }
  plants.bake()
}

export function arcade(w:Works,c:number,name:string,z:number,width:number,y:number,rise:number,d:number) {
  const f=w.part(name),x=width/2
  for(const k of sides) {
    f.block(c,k*(x+.6),-.52,z,1.26,y+.59,d)
    f.block(c,k*(x+.6),-.52,z,1.68,1.2,d+.47)
    f.block(c,k*(x+.6),y-.4,z,1.57,.47,d+.31)
    w.solid(k*(x+.6),-.52,z,1.3,y+.54,d)
  }
  f.arch(c,0,y,z,x,rise,1.24,d)
  for(const k of sides) f.arch(c,0,y,z+(d/2+.04)*k,x-.06,rise-.03,.32,.26)
  w.solid(0,y+rise-.05,z,width,1.17,d)
  for(const k of sides) w.distant.box(c,k*(x+.6),-.51,z,1.35,y+.55,d)
  for(let i=0;i<8;i++) {
    const a=(i+.5)*pi/8
    w.distant.rod(c,[(x+.6)*Math.cos(a-pi/16),y+(rise+.6)*Math.sin(a-pi/16),z],
      [(x+.6)*Math.cos(a+pi/16),y+(rise+.6)*Math.sin(a+pi/16),z],.88,.88,4)
  }
}
