import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { step } from '../../../tools/bake/step.ts'
import { blender } from '../../../tools/env.ts'
import { hew, weld } from '../sentinels/stone.ts'
import type { BakeContext } from '../../core/site.ts'
import { lions } from './site.ts'
import { pose, sides, zero } from './masonry.ts'

export const seats=sides.map(s=>pose(5.95,1.31,s*5.38,-Math.PI/2))
export const distant=lions+'-far'

export function sculpture(ctx:BakeContext,crowns:Matrix4[]) {
  const path='build/sarkomand.bin',script='src/regions/sarkomand/carve.py'
  step('sarkomand-model',[script],()=>{
    execFileSync(blender,
      ['--background','--factory-startup','--python-use-system-env','-t','2','--python-exit-code','1','--python',script,'--',path],{stdio:'inherit'})
    return [path]
  })
  const bytes=readFileSync(path)
  let offset=0
  const parts=Array.from({length:8},()=>{
    const p=bytes.readInt32LE(offset),n=bytes.readInt32LE(offset+4)
    const xyz=new Float32Array(bytes.buffer,bytes.byteOffset+offset+8,p)
    const tri=new Uint32Array(bytes.buffer,bytes.byteOffset+offset+8+4*p,n)
    offset+=8+4*(p+n)
    return weld(Array.from(xyz),Array.from(tri))
  })
  const tones=[1,1,1,.042,.86,.92,.99,.89]
  function part(i:number,limit:number,m=new Matrix4()) {
    const {g}=parts[i](limit)
    const a=new Float32Array(2*g.attributes.position.count)
    for(let k=1;k<a.length;k+=2) a[k]=tones[i]
    g.setAttribute('inkTone',new Float32BufferAttribute(a,2))
    return hew(g.applyMatrix4(m),(p,n)=>i===5 ? new Vector3(.31*Math.sign(p.x),.43,-1) :
      i===4 ? new Vector3(.19*Math.sign(p.x),-1,-.26) : new Vector3(.03,1,.09).cross(n))
  }
  for(const [name,limits] of [[lions,[8080,10900,4550,1760,11800,13700]],
    [distant,[1400,1500,440,180,1420,2050]]] as const){
    const pair=seats.flatMap((seat,k)=>limits.map((n,i)=>{
      const turn=sides[k]*(k?.21:.31)
      const m=seat.clone()
      if(i>0 && i<4) m.multiply(pose(0,3.75,1.49,turn)).multiply(new Matrix4().makeRotationX(k?.228:.17))
        .multiply(pose(0,-3.75,-1.49))
      if(i===5) m.multiply(pose(0,2.26,0)).scale(new Vector3(1.21,1.4,1.11)).multiply(pose(0,-2.26,0))
      return part(i,n,m)
    }))
    ctx.mesh({name,geometry:mergeGeometries(pair),ink:0,tone:1,position:zero})
  }
  const name='architecture-granite-crowns'
  ctx.mesh({name,geometry:mergeGeometries([part(0,1920),part(6,2560),part(7,1560)]),
    ink:0,tone:1,position:zero},{repeated:true})
  ctx.place(name,crowns)
}
