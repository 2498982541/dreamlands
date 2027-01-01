import { BufferGeometry, Float32BufferAttribute } from 'three'
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'

const tau=2*Math.PI
// What the wind leaves of a tableland. Hard beds stand out as ledges over the soft ones,
// the flanks are gullied, the lid is flat. One metre high as it is placed, foot below zero.
// Drawn eight times as large, so that thin beds do not fall through the lattice of the packing.
export const drawn=8
export function tower(seed:string,around:number,beds:number,long=1) {
  const rng=random(seed), lobes=[2,3,5,7,11,17].map((k,i)=>({k,a:rng()*tau,w:[.13,.12,.08,.06,.035,.02][i]}))
  const plan=(a:number)=>lobes.reduce((r,{k,a:at,w})=>r+w*Math.sin(k*a+at),1)
  const rows:{h:number;r:number;tint:number;hard:number}[]=[{h:-.5,r:1.22,tint:.8,hard:0},{h:-.02,r:1.16,tint:.8,hard:0}]
  let h=.03
  for(let i=0;i<beds;i++) {
    const hard=i%2, thick=(hard?.55:1.1)*(.6+.8*rng())/beds, base=1.10-.62*(h/1)**.85
    const r=base*(hard?1.05:.93), tint=hard?.92+.08*rng():.70+.16*rng(), top=Math.min(.985,h+thick)
    rows.push({h,r:r*(hard?1.0:1.03),tint,hard},{h:(h+top)/2,r:hard?r*1.015:r*.97,tint,hard},{h:top,r:hard?r*.985:r,tint,hard})
    h=top
  }
  const last=rows.at(-1)!
  const lid=rows.length
  rows.push({...last},{h:last.h+.025,r:last.r*.86,tint:1,hard:1},{h:last.h+.035,r:last.r*.45,tint:.98,hard:1},{h:last.h+.04,r:last.r*.06,tint:1,hard:1})
  // The chart climbs with the profile, over every ledge.
  const climb=rows.map(()=>0)
  for(let j=1;j<rows.length;j++) climb[j]=climb[j-1]+Math.hypot(rows[j].h-rows[j-1].h,rows[j].r-rows[j-1].r)
  const position:number[]=[],chart:number[]=[],colour:number[]=[],index:number[]=[], wide=around+1
  const chips=Array.from({length:around},()=>rng())
  for(const [j,{h,r,tint,hard}] of rows.entries()) for(let i=0;i<=around;i++) {
    const a=i/around*tau, k=i%around
    // A block here and there has fallen out of the ledge.
    const chip=hard ? -.09*Math.max(0,chips[k]-.72)/.28 : .03*(chips[(k+j)%around]-.5)
    const q=r*(plan(a+.10*Math.sin(h*9))+chip)
    const p:Vec3=[q*Math.sin(a)+.17*Math.max(0,h),h+.018*Math.sin(3*a+h*4),q*Math.cos(a)*long-.10*Math.max(0,h)]
    position.push(...p)
    if(j<lid) chart.push(a*.9*Math.max(.35,long*.6),climb[j]*1.3)
    else chart.push(p[0],-p[2])
    colour.push(tint,tint*(hard?.965:.93),tint*(hard?.90:.82))
    if(j&&j!==lid&&i<around) { const b=(j-1)*wide+i,c=j*wide+i; index.push(b,b+1,c+1,b,c+1,c) }
  }
  // A plug closes the lid.
  const rim=(rows.length-1)*wide
  for(let i=1;i+1<around;i++) index.push(rim,rim+i,rim+i+1)
  const soup=new BufferGeometry().setIndex(index)
  for(const [name,data,size] of [['position',position,3],['strokeUv',chart,2],['color',colour,3]] as const) soup.setAttribute(name,new Float32BufferAttribute(data,size))
  soup.scale(drawn,drawn,drawn)
  for(let i=0;i<soup.attributes.strokeUv.count;i++) soup.attributes.strokeUv.setXY(i,chart[2*i]*drawn,chart[2*i+1]*drawn)
  // Ledges keep their edge, flanks are round.
  const g=toCreasedNormals(soup,.75), n=g.attributes.normal, flow:number[]=[]
  for(let i=0;i<n.count;i++) {
    const x=n.getX(i),z=n.getZ(i),d=Math.hypot(x,z)
    flow.push(...d>.01?[z/d,0,-x/d,0]:[1,0,0,0])
  }
  return mergeVertices(g.setAttribute('flow',new Float32BufferAttribute(flow,4)))
}
