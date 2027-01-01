import type { BakeContext } from '../../core/site.ts'
import type { Matrix4 } from 'three'
import { Body, Onyx, pose, copies, gold, ink, inlaid, trim, rough, amber, wall, glass, tau, sides } from './carving.ts'
import { designs } from './houses.ts'
import { roof } from './roofs.ts'

// The farther streets share a whole footprint per cell, right up through the drum.
function residence(m:Onyx,id:number) {
  const l=m.level,[floors,type]=designs[id]
  m.slab(rough,0,-5.73,0,14.46,6.21,12.37)
  for(let j=0;j<floors;j++) m.at(pose(0,j*6.4,0),()=>{
    m.box(wall,0,0,0,14,6.3,12)
    if(l<2) {
      m.slab(inlaid,0,.21,0,14.27,.849,12.27)
      m.box(trim,0,5.717,0,14.38,.453,12.38)
    }
    m.box(gold,0,6.04,0,14.481,.167,12.48)
    m.box(trim,0,6.207,0,14.73,.201,12.73)
    for(let k=0;k<4;k++) m.at(pose(0,0,0,k*tau/4),()=>{
      const w=k%2?12:14,n=k%2?4:5,z=13-w/2
      if(l<2) m.box(trim,w/2-.133,.27,z-.092,.748,5.61,.733)
      for(let i=0;i<n;i++) {
        const x=(i-(n-1)/2)*(w-.6)/n
        const pane=(k+3*i+2*j+id)%6===0?amber:glass
        if(k===0&&!j&&i===2) {
          m.slab(inlaid,0,0,z+.256,3.629,5.846,.66)
          m.lancet(ink,0,0,z+.616,1.336,2.933,1.809)
          if(l<2) {
            m.at(pose(0,0,z+.622),()=>m.reveal(1.337,2.93,1.81,5,[[0,0],[.091,.166,gold],[.331,.046,trim]]))
            m.lotus(0,3.12,z+.643,1.2)
            for(const s of sides) m.panel(gold,s*.118,0,z+.65,.089,3.133)
          }
          continue
        }
        if(l>1) {
          m.lancet(pane,x,1.26,z+.029,.768,2.56,1.459,2)
          if(l===2) {
            m.panel(gold,x,1.262,z+.047,.108,3.412)
            m.panel(trim,x,1.09,z+.041,1.94,.17)
          }
          continue
        }
        m.lancet(pane,x,1.234,z+.04,.731,2.542,1.269,4)
        m.at(pose(x,1.234,z+.041),()=>{
          m.reveal(.731,2.542,1.269,4,[[0,0],[.097,.078,gold],[.224,.167,trim],[.269,-.061,ink]])
          m.panel(gold,0,.02,.064,.086,3.053)
          if(l===0&&k===0) m.lotus(0,.672,.046,.821)
        })
        m.box(trim,x,1.072,z,1.975,.222,.746)
      }
    })
  })
  m.level=Math.min(3,l+1)
  m.at(pose(0,floors*6.4,0),()=>roof(m,type))
}

export class Quarters {
  private rows=new Map<number,Matrix4[]>()
  body:Body
  constructor(b:Body) { this.body=b }
  add(x:number,y:number,z:number,a:number,id:number,k=1,loft=1) {
    const [levels,,h]=designs[id],mat=pose(x,y,z,a,k,k*h*loft,k)
    if(!this.rows.has(id)) this.rows.set(id,[])
    this.rows.get(id)!.push(mat)
    this.body.box(0,-5.62,0,14.21,5.62+6.4*levels,12.23,mat)
  }
  bake(ctx:BakeContext) {
    for(const [id,list] of this.rows) copies(ctx,'street-house-'+id,list,m=>residence(m,id),44)
  }
}
