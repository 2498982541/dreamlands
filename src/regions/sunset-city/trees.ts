import { BufferGeometry, Color, Float32BufferAttribute, Vector3, type Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import type { Body } from '../_kit-oukranos/stone.ts'
import { mend } from './mend.ts'

// Broad trees with real sprays of leaves. Ink 0 bark, 1 leaf. Every leaf takes the
// light of the side of the crown it hangs on, so a crown has one bright and one dark half.
interface Kind {
  high:number; clear:number; girth:number; spread:number; lift:number; boughs:number; wander:number
  leaves:number; size:number; bark:number; tints:number[]; bare?:boolean
}
export const kinds={
  elm:{high:15,clear:.30,girth:.42,spread:.62,lift:.95,boughs:7,wander:.16,leaves:1150,size:.40,bark:0xa08a70,tints:[0x8f8c3a,0xa8983c,0x717a36,0xc4a544,0x5f6d33]},
  maple:{high:10,clear:.24,girth:.30,spread:.85,lift:.6,boughs:8,wander:.2,leaves:950,size:.34,bark:0x9a8872,tints:[0xc9742c,0xdd9c38,0xa84a28,0xe2b34a,0x8f7a34]},
  blossom:{high:5.2,clear:.26,girth:.17,spread:1,lift:.55,boughs:7,wander:.35,leaves:820,size:.19,bark:0x8c7a6c,tints:[0xf5cdd2,0xfff1ea,0xe8a2b2,0xf9ddd6,0x8a9a50]},
  bay:{high:2.7,clear:.42,girth:.06,spread:.5,lift:.7,boughs:6,wander:.1,leaves:560,size:.13,bark:0x8c7a62,tints:[0x56703a,0x6d8540,0x47602f,0x86934a,0xf0a040]},
  gilded:{high:14,clear:.28,girth:.46,spread:.8,lift:.72,boughs:8,wander:.26,leaves:1500,size:.36,bark:0x8a745c,tints:[0xdba12e,0xf2c44c,0xb97a22,0xe9b43c,0xc88a2a]},
  twisted:{high:13,clear:.2,girth:.95,spread:1.25,lift:.38,boughs:9,wander:.75,leaves:1050,size:.37,bark:0x8d8474,tints:[0xc08c2c,0xd8ac3e,0x8c6a2a,0x9a8a3a,0xb8742a]},
  bare:{high:12,clear:.18,girth:1.05,spread:1.3,lift:.34,boughs:9,wander:.95,leaves:0,size:0,bark:0x9a9282,tints:[],bare:true},
} satisfies Record<string,Kind>
export type Tree=keyof typeof kinds

function grow(name:Tree,level:number) {
  const k:Kind=kinds[name],rng=random('tree '+name)
  const xyz:number[]=[],nrm:number[]=[],col:number[]=[],uv:number[]=[],flow:number[]=[],ink:number[]=[],index:number[]=[],c=new Color()
  const vertex=(p:Vector3,n:Vector3,t:Vector3,u:number,v:number,hue:number,i:number,tone:number)=>{ c.setHex(hue); xyz.push(...p); nrm.push(...n); flow.push(...t,.2); uv.push(u,v); col.push(c.r,c.g,c.b); ink.push(i,tone); return xyz.length/3-1 }
  const tips:Vector3[]=[]
  // Limbs wind like rope, each piece handing its frame to the next.
  const limb=(from:Vector3,way:Vector3,long:number,r0:number,r1:number,depth:number)=>{
    const steps=[7,5,3,2][level]-(depth?1:0),sides=Math.max(3,[9,6,4,3][level]-depth*2),p=from.clone(),d=way.clone().normalize(),old=d.clone()
    const path=[p.clone()],turn=rng()*6.28
    for(let i=1;i<=steps;i++) {
      const a=turn+i*1.9,w=k.wander*(depth?1:.55)
      d.add(new Vector3(Math.cos(a)*w,depth?.05:.12,Math.sin(a)*w).multiplyScalar(4/steps)).normalize()
      p.addScaledVector(d,long/steps)
      path.push(p.clone())
    }
    if(depth<=[2,1,1,0][level]) {
      const rows:number[][]=[]
      const side=new Vector3(1,0,0)
      if(Math.abs(old.x)>.8) side.set(0,0,1)
      let run=0
      for(let i=0;i<=steps;i++) {
        const t=path[Math.min(steps,i+1)].clone().sub(path[Math.max(0,i-1)]).normalize(),e=side.clone().addScaledVector(t,-side.dot(t)).normalize(),f=t.clone().cross(e)
        const flare=depth?1:1+.9*Math.max(0,1-i/steps*4)**2, r=(r0+(r1-r0)*i/steps)*flare
        if(i) run+=path[i].distanceTo(path[i-1])
        rows.push(Array.from({length:sides+1},(_,j)=>{
          const a=j/sides*Math.PI*2,rib=1+(depth?0:.13*Math.sin(a*3+i*1.3*k.wander)+.07*Math.sin(a*5)),n=e.clone().multiplyScalar(Math.cos(a)).addScaledVector(f,Math.sin(a))
          return vertex(path[i].clone().addScaledVector(n,r*rib),n,t,run,j/sides*6.28*r0,k.bark,0,.8+.2*i/steps)
        }))
      }
      for(let i=1;i<=steps;i++) for(let j=1;j<=sides;j++) { const [a,b,g,h]=[rows[i-1][j-1],rows[i-1][j],rows[i][j],rows[i][j-1]]; index.push(a,b,g,a,g,h) }
    }
    return {path,d}
  }
  const base=k.high*k.clear
  const trunk=limb(new Vector3(0,-.6,0),new Vector3(0,1,0),k.high*.62+.6,k.girth,k.girth*.42,0)
  const at=(t:number)=>{ const q=t*(trunk.path.length-1),i=Math.min(trunk.path.length-2,Math.floor(q)); return trunk.path[i].clone().lerp(trunk.path[i+1],q-i) }
  for(let i=0;i<k.boughs;i++) {
    const t=(base+.6)/(k.high*.62+.6)+(1-(base+.6)/(k.high*.62+.6))*(i/(k.boughs-1)),a=i*2.4+rng()*.5,out=k.spread*(1-.45*t)
    const way=new Vector3(Math.cos(a)*out,k.lift*(.55+.8*t),Math.sin(a)*out),long=k.high*(.42-.12*t)*(.85+.3*rng())
    const b=limb(at(t),way,long,k.girth*(.44-.12*t),k.girth*.12,1)
    for(let j=0;j<4;j++) {
      const s=b.path[Math.min(b.path.length-1,1+Math.round(j*(b.path.length-2)/3))],q=a+(j%2?1:-1)*(.7+.5*rng())
      const f=limb(s,new Vector3(Math.cos(q)*k.spread,.25+k.lift*rng(),Math.sin(q)*k.spread),long*(.46-.05*j),k.girth*.13,k.girth*.03,2)
      tips.push(f.path[f.path.length-1],f.path[1])
    }
    tips.push(b.path[b.path.length-1])
  }
  if(!k.bare) {
    const middle=tips.reduce((s,p)=>s.add(p),new Vector3()).divideScalar(tips.length)
    const n=Math.round(k.leaves*1.35/[1,2.3,6,18][level]),size=k.size*[1,1.45,2.25,3.8][level]
    const p=new Vector3(),out=new Vector3(),e=new Vector3(),f=new Vector3(),m=new Vector3()
    for(let i=0;i<n;i++) {
      const tip=tips[i%tips.length],q=k.high*.105*(1-.12*level)
      do p.set(rng()*2-1,rng()*1.5-.75,rng()*2-1); while(p.lengthSq()>1)
      p.multiplyScalar(q).add(tip)
      out.subVectors(p,middle).multiply(new Vector3(1,1.35,1)).normalize()
      e.set(rng()-.5,(rng()-.5)*.8,rng()-.5).normalize()
      f.copy(out).add(new Vector3(rng()-.5,rng()-.5,rng()-.5).multiplyScalar(1.7)).cross(e).normalize()
      m.crossVectors(e,f)
      if(m.dot(out)<0) f.negate()
      const s=size*(.7+.6*rng()),hue=k.tints[Math.floor(rng()*k.tints.length)],tone=.62+.38*Math.min(1,p.distanceTo(middle)/(k.high*.36))*(.8+.2*rng())
      // A spray, not a leaf. The painter cuts the leaves out of it.
      const pts=[[-1.15,-.12],[.1,-.86],[1.15,.14],[-.1,.9]].map(([u,v])=>vertex(p.clone().addScaledVector(e,u*s).addScaledVector(f,v*s).addScaledVector(out,-.18*s*(u*u+v*v)),out,e,u*s,v*s,hue,1,tone))
      index.push(pts[0],pts[1],pts[2],pts[0],pts[2],pts[3])
    }
  }
  const g=new BufferGeometry().setIndex(index)
  for(const [key,data,w] of [['position',xyz,3],['normal',nrm,3],['color',col,3],['strokeUv',uv,2],['flow',flow,4],['inkTone',ink,2]] as const) g.setAttribute(key,new Float32BufferAttribute(data,w))
  return mend(g)
}
// far marks what nobody ever walks up to. It starts at the third level, in large cells.
export function plant(ctx:BakeContext,groups:Map<Tree,Matrix4[]>,body:Body,far:(x:number,z:number)=>boolean=()=>false) {
  for(const [name,list] of groups) {
    const [geometry,...coarse]=[0,1,2,3].map(level=>grow(name,level))
    const hills=list.filter(m=>far(m.elements[12],m.elements[14])),close=list.filter(m=>!far(m.elements[12],m.elements[14]))
    if(close.length) { ctx.mesh({name:'tree-'+name,geometry,coarse,position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize:name==='bay'?400:170}); ctx.place('tree-'+name,close) }
    if(hills.length) { ctx.mesh({name:'tree-hill-'+name,geometry:coarse[2],coarse:[coarse[2],coarse[2],coarse[2]],position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize:1300}); ctx.place('tree-hill-'+name,hills) }
    if(name==='bay') continue
    for(const m of close) { const [x,y,z]=m.elements.slice(12,15); body.post(x,y-1,z,kinds[name].girth*m.getMaxScaleOnAxis()*.9,3.6,7) }
  }
}

