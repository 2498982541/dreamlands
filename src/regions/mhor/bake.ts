import { at, build, Form, outcrops, pose, solid, type P } from '../_kit-rim/model.ts'
import { arch, pier } from '../_kit-rim/house.ts'
import { pi, sides } from '../_kit-rim/plan.ts'
import { shore } from './site.ts'
export { inputs } from '../_kit-rim/model.ts'

export const bake=build(w=>{
  const stone=w.part('way-flagstones'),arches=w.part('arch-granite')
  stone.block(0x9e9180,2,-.76,0,16,.94,8.8)
  stone.block(0x9e9180,-7,-.76,0,2,.94,8.8,(x,y,z)=>[x,y+(x+6)*.09,z])
  w.body.quad([-8,0,4.4],[-6,.18,4.4],[-6,.18,-4.4],[-8,0,-4.4])
  w.body.quad([-6,.18,4.4],[10,.18,4.4],[10,.18,-4.4],[-6,.18,-4.4])
  for(const [x,h,r] of [[-3,7,4.9],[7,4.7,4.3]]) {
    for(const s of sides) {
      const z=s*(r+.86)
      pier(w,at(x,0,z),'arch-granite',0x746864,h,1.88)
      arches.block(0x948476,x,h,z,2.51,.63,2.16)
      w.sky.box(0x796e59,x,-1,z,2.51,h+1,2.16)
    }
    arch(arches,at(x,0,0,pi/2),0x8f8271,r,h,1.9,1.12,25)
    w.sky.box(0x796e59,x,h+r-.5,0,2.21,1.9,r*2.4)
  }
  const lights=new Form()
  for(const [start,y,end,grade,n] of [[10,.18,246,.45,59],[246,-106.02,414,.073,42],[414,-118.284,462,.2,12]]) {
    const f=(x:number,v:number,z:number):P=>[start+x,y-grade*x+v,z]
    const top=(u:number,z:number)=>f(u,0,z)
    const span=end-start
    w.body.quad(top(0,4.4),top(span,4.4),top(span,-4.4),top(0,-4.4))
    for(const s of sides) {
      w.body.quad(top(0,s*4.4),f(0,-1,s*4.4),f(span,-1,s*4.4),top(span,s*4.4))
      w.sky.quad(0x82745d,top(0,s*4.4),f(0,-1,s*4.4),f(span,-1,s*4.4),top(span,s*4.4))
    }
    for(let i=0;i<n;i++) {
      const x=4*i,p=top(x,0)
      const low=start>=246
      w.put(start===414?'deep-flagstones':low?'drowned-flagstones':'worn-flagstones',pose(...p),q=>{
        const slope=(a:number,b:number,c:number):P=>[a,b-grade*a,c]
        for(const s of sides) {
          q.block(s===1?0xa48d72:0xb6a38b,2,-1.1,s*2.2,4,1.1,4.4,slope,.09)
          q.block(0x685852,2,-.21,s*4.21,3.97,.45,.51,slope)
        }
      })
      if(i%3===0) for(const s of sides) {
        const z=s*4.31,h=low?19:2.9
        const a=top(x,z)
        w.put(low?'pier-granite':'edge-granite',pose(...a),q=>{
          q.block(0x746762,0,-h,0,1.12,h+.51,1.17)
          q.block(0x958776,0,.51,0,1.27,.21,1.33)
          q.lathe(0x9a8164,0,0,[[.72,.45],[1.31,.37],[1.48,.26]],8)
        })
        solid(w.body,a[0],a[1]-h,z,1.12,h+1.39,1.17)
        if(low) lights.lathe(0xffbc60,a[0],z,[[a[1]+.88,.43],[a[1]+1.21,.41]],8)
      }
      if(low && start+x>=274 && i%2) {
        lights.block(0xdeb473,x+2,.02,0,.98,.07,6.9,f)
        lights.block(0xffca77,x+2,.09,0,1.51,.061,1.59,f)
      }
    }
    w.sky.quad(0x9c8e72,top(0,4.4),top(span,4.4),top(span,-4.4),top(0,-4.4))
  }
  stone.block(0x62534c,-3,.31,5.88,2.2,.6,2.21)
  w.effect('submerged-light',lights)
  const banks=[]
  for(const s of sides) for(const x of [-15,2,16,42,68,95,158,209,227,233,244,249,261,273])
    banks.push([x,s*(8+w.rng()*6),1.5+w.rng()*3.6])
  outcrops(w,'rock-granite',0x75604f,shore,banks)
})
