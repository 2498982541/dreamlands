import { Matrix4, Vector3 } from 'three'
import { random } from '../../../core/random.ts'
import type { House, Roof } from '../houses.ts'
import type { Ink, Pane } from './index.ts'

const half=Math.PI/2, sides=[-1,1]
export const place=(x:number,y:number,z:number,yaw=0,w=1,h=w,d=w)=>
  new Matrix4().makeRotationY(yaw).scale(new Vector3(w,h,d)).setPosition(x,y,z)
type Openings=readonly (readonly Matrix4[])[]

// The dark panes of ../houses.ts, a hand's breadth in front of them.
export const west=(rows:readonly House[],top:Roof):Openings=>rows.map(({x,y,z,a,type})=>{
  const w=type===2 && top!=='square'?10:8, d=type===1?10:8, floors=type===0?1:type===3?3:2
  const at=place(x,y,z,a), put=(...p:Parameters<typeof place>)=>at.clone().multiply(place(...p)), list:Matrix4[]=[]
  for(const k of sides) {
    list.push(put(k*(w/2-.51),2.155,0,k*half,2.33,1.37))
    for(let j=1;j<floors;j++) list.push(put(k*1.515,2.27+3.8*j,d/2-.355,0,1.57,1.78))
  }
  if(type!==4 && top!=='vault') list.push(put(0,2.19,.435-d/2,Math.PI,2.84,1.46))
  return list
})

// The same for ../../_kit-middle/houses.ts, which gives each house a height of its own as it goes.
export function middle(id:string,lots:readonly (readonly [x:number,z:number,angle:number,floors:number,width?:number,depth?:number])[]):Openings {
  const rand=random(id)
  return [...new Set(lots.map(l=>l[3]))].flatMap(count=>lots.filter(l=>l[3]===count).map(([x,z,a,,width=1,depth=1])=>{
    const at=place(x,0,z,a,width,.93+.16*rand(),depth), list:Matrix4[]=[]
    for(let i=0;i<4;i++) for(let j=i?0:1;j<count;j++)
      list.push(at.clone().multiply(place(0,0,0,i*half)).multiply(place(0,3.66*j+1.95,3.625,0,2.3,1.72,1)))
    return list
  }))
}

// Who is awake: a share of the houses, and in them some of the rooms. The late ones go dark before midnight.
export function awake(openings:Openings,seed:string,{ink,share=.7,rooms=.5,bars=[2,2],until=0}:{ink:Ink;share?:number;rooms?:number;bars?:Pane['bars'];until?:number}):Pane[] {
  const rng=random('night of '+seed)
  return openings.flatMap(house=>{
    if(rng()>share) return []
    const own=.75+.5*rng(), warm=.86+.28*rng()
    return house.flatMap(m=>rng()>rooms ? [] : [{m,ink:[ink[0]*own,ink[1]*own*warm,ink[2]*own*warm*warm] as Ink,late:until+(1-until)*rng(),bars}])
  })
}
