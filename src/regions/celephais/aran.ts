import { bakedTerrain } from '../../../tools/world/runtime.ts'
import { IcosahedronGeometry, Vector3 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { localToFrame } from '../../core/coordinates.ts'
import { random } from '../../core/random.ts'
import { estuary, kinds, pack, smooth } from '../../terrain/field.ts'
import { aran, port } from './plan.ts'
import { join, paint, pose, type City } from './stone.ts'

// The active metre pages cover only three by three 128 m tiles. The next
// clipmap rings still need the Naraxa, including both sides of the harbour.
export function hillside(ctx:BakeContext,c:City) {
  const {sample}=bakedTerrain('build/assets/world')
  const field=(x:number,z:number)=>sample('surface',x,z)
  const {size,step}=estuary
  const data=new Uint8Array(size*size*4)
  for(let i=0;i<size*size;i++) {
    const p=field(estuary.x+i%size*step,estuary.z+Math.floor(i/size)*step)
    pack(data,i,p.height,kinds.indexOf(p.ground),p.wetness,0)
  }
  ctx.texture('estuary',size,size,data)

  // Billowing groves cover the lower third. Only the steepest ribs and the
  // beds of the gullies show rock, and the upper edge climbs in tongues.
  const rng=random('Aran / sea wind')
  const trees=[]
  const at=(x:number,z:number)=>{
    const [u,,v]=localToFrame(port,[x,0,z])
    return field(u,v).height
  }
  for(let i=0;i<34000;i++) {
    const x=aran[0]+(rng()-.5)*1500,z=aran[2]+rng()*720-120
    const y=at(x,z)
    const bearing=Math.atan2(x-aran[0],z-aran[2])
    const edge=330+70*Math.sin(bearing*9)+46*Math.sin(bearing*23+1)
    if(y<40 || y>edge || z>-396 || rng()<(y/edge)**5) continue
    if(Math.hypot(at(x+9,z)-at(x-9,z),at(x,z+9)-at(x,z-9))>80) continue
    if(Math.sin(.027*y+.009*x+.27*Math.sin(.031*x))>.93) continue
    const s=1.05+rng()**2*.95-.2*y/edge
    trees.push(pose(x,y-1.4,z,rng()*6).scale(new Vector3(s*(.9+.3*rng()),s,s)))
  }
  console.log('ginkgo',trees.length)
  const lumps=[[0,7.4,0,6.1,5.2,5.7],[4.3,5.1,2.6,3.9,3.5,3.8]].map(([x,y,z,w,h,d],k)=>{
    const g=new IcosahedronGeometry(1)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++) {
      // Corners shared by several faces must move together.
      const f=1+.17*Math.sin(p.getX(i)*7+p.getY(i)*5+k)*Math.cos(p.getZ(i)*6-p.getY(i)*3)
      p.setXYZ(i,p.getX(i)*f,p.getY(i)*f,p.getZ(i)*f)
    }
    return paint(g.scale(w,h,d).translate(x,y,z),0xffc62e)
  })
  const crown=join(lumps)
  const {position,color}=crown.attributes
  for(let i=0;i<position.count;i++) {
    const light=.62+.38*smooth((position.getY(i)-3)/8)
    color.setXYZ(i,light,.62*light+.02,.02*light)
  }
  c.show('ginkgo',crown,[0,0,0],trees,384)
}
