import { random } from '../../core/random.ts'
import { city, tower } from '../pnath/plan.ts'
import { smooth } from '../../terrain/field.ts'

export const end=tower[2]-city[2]
export const offset=tower[0]-city[0]
export function avenue(z:number) {
  return offset*smooth((-z-112)/490)
}

export const roads=[0,-64,-127,-192,-258,-319,-384,-449,-514,-578,-639,end]
export const columns=[-157,-94,-31,31,94,157,220]
export const radius=[16,18.25,20]
const rand=random('the kingdom of the gugs')
export const streets=roads.flatMap((z,i)=>columns.flatMap((x,k)=>{
  const paw=i===1 && k===3
  if(i===roads.length-1 && (k===2 || k===3) || i===0 && k>4 || k===6 && i%3===1) return []
  const form=paw?1:Math.floor(rand()*3)
  const X=avenue(z)+x+(paw?0:rand()*7-3.5),Z=z+(paw?0:rand()*10-5)
  const yaw=paw?-Math.PI/2:(x>0?-1:1)*(i%3===0?.86:1.34)+(rand()-.5)*.41
  return [{x:X,z:Z,form,yaw,i,k,paw}]
}))

// Fires that nobody tends: low in the lanes of the cemetery, and behind every other door.
export const pits=[[-7,64,1.7],[8,99,1.4],[-8,136,1.8],[7,181,1.5],[-9,219,1.6],[38,82,1.6],[-44,112,1.7],[48,150,1.5],[-52,190,1.6],[34,224,1.4],
  [-9.5,14,1.5],[11,-31,1.4],[-10,-96,1.5],[avenue(-160)+10,-160,1.4],[avenue(-226)-10,-226,1.5],[avenue(-288)+10,-288,1.4],[avenue(-352)-10,-352,1.5],[avenue(-417)+10,-417,1.4],[avenue(-482)-10,-482,1.5],[avenue(-546)+10,-546,1.4],[avenue(-608)-10,-608,1.5]] as const
export const doors=streets.filter(t=>!t.paw && (t.i+t.k)%2===0).map(t=>{
  const r=radius[t.form],s=Math.sin(t.yaw),c=Math.cos(t.yaw)
  const at=(d:number,y:number,u=0)=>[t.x+s*d+c*u,y,t.z+c*d-s*u] as [number,number,number]
  return { fire:at(r-6.4,3.5,t.k%2?1.3:-1.1), glow:at(r-3.1,5.2) }
})
