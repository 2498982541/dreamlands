import { Matrix4, Vector3 } from 'three'
import type { Bake, BakeContext } from '../../core/site.ts'
import { Shape, Works, pose, body, type P } from '../_kit-middle/model.ts'
import { mending } from '../sunset-city/mend.ts'
import { materials, type Material } from './materials.ts'
export { pose, body, type P }
export { sides, tau } from '../_kit-coast/form.ts'
export const pi=Math.PI, half=pi/2
export const inputs=['src/regions/_kit-wayside/*.ts','src/regions/_kit-coast/form.ts','src/regions/_kit-middle/{model,houses}.ts',
  'src/regions/_kit-ulthar/{shell,parts,mill}.ts','src/regions/sunset-city/mend.ts','src/flora/*.ts']

export class Piece extends Shape {
  of(material:Material,draw:()=>void) { this.ink(materials.indexOf(material),draw) }
  beam(c:number,a:P,b:P,w:number,d=w) {
    const line=new Vector3(...b).sub(new Vector3(...a))
    const m=pose(...a,Math.atan2(line.x,line.z)).multiply(new Matrix4().makeRotationX(Math.atan2(Math.hypot(line.x,line.z),line.y)))
    this.at(m,()=>this.block(c,0,0,0,w,line.length(),d))
  }
  hoop(c:number,x:number,y:number,z:number,r:number,b:number,n=24) {
    this.patch(c,n,6,(u,v)=>{
      const h=r+b*Math.cos(2*pi*v)
      return [x+h*Math.cos(2*pi*u),y+h*Math.sin(2*pi*u),z+b*Math.sin(2*pi*v)]
    })
  }
}

export class Yard extends Works {
  private pieces=new Map<string,Piece>()
  override part(name:string) {
    if(!this.pieces.has(name)) this.pieces.set(name,new Piece(name))
    return this.pieces.get(name)!
  }
  actor(name:string,draw:(f:Piece)=>void,position:P=[0,0,0]) {
    const f=new Piece(name)
    if(name.startsWith('light')||name==='candlelight'||name==='glass')f.of('plain',()=>draw(f))
    else draw(f)
    this.ctx.mesh({name,position,geometry:f.geometry(),ink:0,tone:1},{repeated:true,authored:true})
    this.ctx.place(name,[pose(...position)])
  }
  override finish() {
    for(const [name,m] of this.pieces) this.repeat(name,m,[pose(0,0,0)])
    super.finish()
  }
}
export const build=(make:(w:Yard)=>void):Bake=>async (ctx:BakeContext)=>{
  const yard=new Yard(mending(ctx))
  make(yard)
  yard.finish()
}
