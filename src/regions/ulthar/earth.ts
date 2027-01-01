import { BufferGeometry, Float32BufferAttribute, type Vector3 } from 'three'
import { Color } from 'three'
import { stuff } from '../_kit-ulthar/shell.ts'
import { random } from '../../core/random.ts'
import { arched, edge, ground, paving, smooth } from './plan.ts'

// The town stands on its own skin of cobbles and gardens. Beyond the last
// yards it dives under the field.
export function earth(lamps:readonly Vector3[]) {
  const step=1.5, x0=-84, z0=-78, nx=136, nz=146
  const at=(i:number,j:number)=>[x0+i*step,z0+j*step] as const
  const ids=new Map<number,number>(), position:number[]=[],normal:number[]=[],colour:number[]=[],uv:number[]=[],flow:number[]=[],chart:number[]=[],tone:number[]=[],index:number[]=[]
  const grass=new Color(0x7f8f3a), dry=new Color(0xa3964a), mould=new Color(0x5d4a35), wall=new Color(0x7d7468), c=new Color()
  const rng=random('gardens')
  const height=(x:number,z:number)=>ground(x,z)-(arched(x,z)?.9:0)-.75*smooth(-.2,2.4,edge(x,z))
  function vertex(i:number,j:number) {
    const key=j*1000+i
    if(ids.has(key)) return ids.get(key)!
    const [x,z]=at(i,j), y=height(x,z), e=.4
    const dx=(height(x-e,z)-height(x+e,z))/(2*e), dz=(height(x,z-e)-height(x,z+e))/(2*e), l=Math.hypot(dx,1,dz)
    position.push(x,y,z)
    normal.push(dx/l,1/l,dz/l)
    const plot=Math.sin(x*.31+2*Math.sin(z*.13))*Math.sin(z*.37)
    c.copy(grass).lerp(dry,.35+.3*rng()).lerp(mould,smooth(.25,.6,plot)*.8).lerp(wall,smooth(.24,.42,1-1/l))
    colour.push(c.r,c.g,c.b)
    uv.push(stuff.paving,paving(x,z))
    const f=Math.hypot(1,dz)
    let light=0
    for(const p of lamps) light+=1/(1+((p.x-x)**2+(p.z-z)**2+(p.y-y)**2*.5)*.55)**2*6
    flow.push(0,-dz/f,1/f,Math.min(1,light))
    chart.push(z,x)
    tone.push(0,.95)
    ids.set(key,position.length/3-1)
    return position.length/3-1
  }
  for(let j=0;j<nz;j++) for(let i=0;i<nx;i++) {
    const inside=[[0,0],[1,0],[0,1],[1,1]].filter(([a,b])=>edge(...at(i+a,j+b))<2.2).length
    if(!inside) continue
    const a=vertex(i,j),b=vertex(i+1,j),d=vertex(i,j+1),e=vertex(i+1,j+1)
    index.push(a,d,b,b,d,e)
  }
  const g=new BufferGeometry().setIndex(index)
  for(const [name,data,size] of [['position',position,3],['normal',normal,3],['color',colour,3],['uv',uv,2],['flow',flow,4],['strokeUv',chart,2],['inkTone',tone,2]] as const)
    g.setAttribute(name,new Float32BufferAttribute(data,size))
  return g
}
