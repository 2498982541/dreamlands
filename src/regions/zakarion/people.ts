import type { Vec3 } from '../../core/frames.ts'
import type { Group } from '../../life/data.ts'
import { crown, face, front, level, poolHalf, pools, quay, reading, square } from './plan.ts'

const pi=Math.PI
// Along the long table they sit so close that their sleeves touch the same sheet.
export const seats=[-1,1].flatMap(s=>Array.from({length:18},(_,i)=>i).filter(i=>i%4!==(s<0?3:1)).map(i=>({x:s*1.62,z:-105-i*2.1,yaw:-s*pi/2})))
export const alcoves=[-1,1].flatMap(s=>[-113,-121,-129,-137].map((z,i)=>({x:s*(19+2*(i%2)),z:z+.4,yaw:i%2?0:pi})))
const benches=pools.flatMap(([a,b])=>{ const l:[number,number,number][]=[]; let i=0; for(let z=a+4;z<b;z+=8.6,i++) for(const s of [-1,1]) if((i+(s>0?1:0))%3!==1) l.push([s*(poolHalf+3.2),z+(i%2?.4:-.5),s*pi/2]); return l })
const cx=(reading.x0+reading.x1)/2, cz=(reading.z0+reading.z1)/2
const ring=[[-8.6,-3,1],[-8.6,4,1],[8.6,2,-1],[8.6,-5,-1],[-3,-9.6,0],[4,-9.6,0]].map(([x,z,t])=>[cx+x,cz+z,t*pi/2] as [number,number,number])
// Those who hold the sheet in their hands.
export const holders:[number,number,number,number][]=[
  ...alcoves.map(({x,z,yaw})=>[x,crown,z,yaw] as [number,number,number,number]),
  ...benches.map(([x,z,yaw])=>[x,square,z,yaw] as [number,number,number,number]),
  ...ring.map(([x,z,yaw])=>[x,square-.84,z,yaw] as [number,number,number,number]),
]
const kinds=['priest','merchant','noblewoman','priest','gardener','priest'] as const
export function population():Group[] {
  const list:Group[]=[]
  const sit=(p:Vec3,yaw:number,i:number)=>list.push({kind:kinds[i%6],action:'sit',path:[p],yaw,phase:(i*.37)%1})
  seats.forEach(({x,z,yaw},i)=>sit([x,crown,z],yaw,i))
  holders.forEach(([x,y,z,yaw],i)=>sit([x,y,z],yaw,i+2))
  const walk=(kind:'priest'|'merchant'|'woman-with-jar'|'noblewoman'|'sailor'|'child',count:number,path:Vec3[],phase=0)=>list.push({kind,action:'walk',count,path,phase})
  walk('priest',5,[[-13,square,28],[-13,square,-42],[-11.4,square,-42],[-11.4,square,28]]); walk('noblewoman',3,[[13,square,28],[13,square,-42],[11.4,square,-42],[11.4,square,28]],.2)
  for(const s of [-1,1]) { walk('merchant',4,[[s*29,square,26],[s*29,square,-45],[s*31,square,-45],[s*31,square,26]],.1); walk('woman-with-jar',3,[[s*61,square,28],[s*61,square,-46],[s*60,square,-46],[s*60,square,28]],.4) }
  for(const i of [1,2]) { const y=level(i),z=face(i)-4.6; walk('merchant',5,[[-108,y,z],[-12,y,z],[-12,y,z-1.4],[-108,y,z-1.4]]); walk('priest',4,[[12,y,z],[108,y,z],[108,y,z-1.4],[12,y,z-1.4]],.3) }
  walk('sailor',7,[[-96,quay,front-11],[96,quay,front-11],[96,quay,front-13],[-96,quay,front-13]])
  walk('priest',3,[[-6.4,crown,-101],[-6.4,crown,-146],[6.4,crown,-146],[6.4,crown,-101]])
  list.push({kind:'sailor',action:'stand',path:[[12,quay,front-3]],yaw:.4},{kind:'merchant',action:'talk',path:[[13.4,quay,front-3.2]],yaw:-1.2},
    {kind:'child',action:'stand',path:[[-3.1,crown,-150]],yaw:pi},{kind:'cat-grey',action:'sit',path:[[1.2,crown,-160.5]],yaw:pi},{kind:'cat-black',action:'watch',path:[[-9.7,square+.42,2]],yaw:1.2})
  const gulls=(x:number,y:number,z:number,r:number,count:number,phase:number)=>list.push({kind:'gull',action:'glide',count,phase,path:Array.from({length:12},(_,i)=>[x+r*Math.cos(i*pi/6),y+5*Math.sin(i*1.7),z+r*.7*Math.sin(i*pi/6)] as Vec3)})
  gulls(-30,96,-90,46,6,0); gulls(40,24,150,38,5,.4)
  return list
}
