import type { Vec3 } from '../../core/frames.ts'
import type { Group } from '../../life/data.ts'
import { hash } from '../_kit-basalt/lattice.ts'
import { stalls } from './fittings.ts'
import { front, level, lookout, market, mole, moleAt, moleTop, outdoors, summit, taverns } from './plan.ts'

type Who='merchant'|'sailor'|'woman-with-jar'|'camel-driver'|'child'|'noblewoman'|'gardener'
const crowd:Who[]=['sailor','merchant','sailor','camel-driver','sailor','woman-with-jar']
const day=[6.4,20.3] as const, late=[15,3.5] as const

const on=(x:number,z:number):Vec3=>[x,level(z),z]
const floor=([x,,z]:Vec3)=>on(x,z)
function pose(kind:Who,action:'stand'|'talk'|'sit'|'carry'|'sweep',path:Vec3,yaw:number,awake?:readonly [number,number]):Group {
  return { kind,action,path:[path],yaw,awake }
}
// There and back on the two sides of a street.
function round(way:readonly (readonly [number,number])[],side:number):Vec3[] {
  // The street bends at the gate and at the quay, and so must a path laid on it.
  const points=way.flatMap(([x,z],i)=>{
    const [a,b]=way[i+1] ?? [x,z]
    const bends=[14,140].filter(h=>(h-z)*(h-b)<0).sort((p,q)=>(p-q)*(b-z))
    return [[x,z],...bends.map(h=>[x+(a-x)*(h-z)/(b-z),h])] as [number,number][]
  })
  const shift=(k:number,s:number):Vec3=>{
    const a=points[Math.max(0,k-1)], b=points[Math.min(points.length-1,k+1)]
    const l=Math.hypot(b[0]-a[0],b[1]-a[1])
    return on(points[k][0]-s*(b[1]-a[1])/l,points[k][1]+s*(b[0]-a[0])/l)
  }
  return [...points.map((_,k)=>shift(k,side)),...points.map((_,k)=>shift(points.length-1-k,-side))]
}
export const rounds={
  main:round([[0,2],[0,20],[0,45],[0,75],[0,105],[0,132],[0,150]],2.4),
  lane:round([[-46,146],[-42,130],[-52,113],[-43,95],[-27,82],[-30,65],[-14,54],[-4,51]],1),
  trade:round([[2,31],[18,27],[36,33],[50,37]],1.1),
  butchers:round([[72,54],[86,66],[78,84],[88,103],[84,124],[90,148]],1),
  quay:round([[-88,154],[-40,155],[-8,156],[30,155],[80,155],[122,154]],2.2),
}

export function population():Group[] {
  const out:Group[]=[
    { kind:'sailor',action:'walk',path:rounds.main,count:7,awake:late },
    { kind:'merchant',action:'walk',path:rounds.main,count:5,phase:.07,awake:day },
    { kind:'woman-with-jar',action:'walk',path:rounds.main,count:3,phase:.31,awake:day },
    { kind:'camel-driver',action:'carry',path:rounds.main,count:4,phase:.17,awake:day },
    { kind:'sailor',action:'walk',path:rounds.lane,count:9 },
    { kind:'merchant',action:'walk',path:rounds.lane,count:4,phase:.06,awake:late },
    { kind:'merchant',action:'walk',path:rounds.trade,count:3,awake:day },
    { kind:'woman-with-jar',action:'walk',path:rounds.trade,count:3,phase:.2,awake:day },
    { kind:'camel-driver',action:'carry',path:rounds.butchers,count:4,awake:day },
    { kind:'sailor',action:'walk',path:rounds.butchers,count:3,phase:.13 },
    { kind:'sailor',action:'carry',path:rounds.quay,count:7,awake:day },
    { kind:'sailor',action:'walk',path:rounds.quay,count:6,phase:.05 },
    { kind:'cat-black',action:'walk',path:[on(-45,99),on(-36,89),on(-30,84),on(-40,91)],count:2 },
    { kind:'cat-grey',action:'sit',path:[on(-9.5,-9.2)],yaw:.6 },
    { kind:'cat-black',action:'watch',path:[on(-14,-9)],yaw:-.4 },
    { kind:'gull',action:'glide',path:[[-60,24,215],[20,31,205],[70,19,230],[-10,14,280]],count:7 },
    { kind:'raven',action:'flap',path:[[-60,88,40],[-10,104,95],[45,82,60],[10,74,10]],count:9 },
  ]
  for(const [i,t] of taverns.entries()) {
    const seat=(u:number,v:number,turn:number,kind:Who,action:'sit'|'talk'|'stand'='sit')=>
      {
      const p=outdoors(t,u,level(t.z)+.02,v)
      out.push(pose(kind,action,v>1 ? floor(p) : p,t.yaw+turn))
    }
    // Shoulders to the door, except for the one who watches who comes in.
    for(const [k,u,z] of [[0,-1.55,-2.5],[1,1.6,-2.9]]) {
      for(const [dx,dz,turn] of [[-.4,.74,Math.PI],[.42,.74,Math.PI],[-.36,-.74,0],[.4,-.74,0]])
        if(hash(i*8+k*4+Math.round(dx*3),Math.round(dz),80)<.76) seat(u+dx,z+dz,turn,crowd[Math.floor(6*hash(i,k*9+Math.round(dx*5)+Math.round(dz*2),81))])
    }
    seat(.6,-5.75,0,'merchant','stand')
    seat(-.3,-3.85,Math.PI,'sailor','talk')
    if(i%2) seat(1.7,1.5,.7,'sailor','stand')
    else { seat(-2.9,1.6,1.3,'sailor','talk'); seat(-2,2.2,-2.2,crowd[i%6],'talk') }
  }
  for(const [i,s] of stalls.entries()) {
    const s0=floor(outdoors(s,.3,0,-.35))
    out.push(pose(i%3 ? 'merchant' : 'woman-with-jar',i%2 ? 'talk' : 'stand',s0,s.yaw,day))
    if(i%4!==3) out.push(pose(crowd[(i*5+1)%6],'talk',floor(outdoors(s,-.7+.4*(i%3),0,2.1)),s.yaw+Math.PI+.3*(i%3-1),day))
    if(i%3===1) out.push(pose('woman-with-jar','stand',floor(outdoors(s,.9,0,2.2)),s.yaw+Math.PI-.3,day))
  }
  out.push(
    { kind:'merchant',action:'talk',path:[on(market.x-6,market.z+4)],count:3,awake:day },
    { kind:'child',action:'walk',path:[on(58,41),on(61.5,46),on(67,45),on(62,42)],count:3,awake:day },
    { kind:'camel',action:'stand',path:[on(9.5,-14)],yaw:2.4 },{ kind:'camel',action:'kneel',path:[on(13,-10)],yaw:1.6 },
    { kind:'camel-driver',action:'talk',path:[on(7.5,-11)],count:2,awake:day },
    // They stand in knots well back from the planks and look at the ship.
    { kind:'sailor',action:'talk',path:[on(-15.5,163)],count:4 },
    { kind:'sailor',action:'talk',path:[on(24,164.5)],count:3 },
    { kind:'merchant',action:'talk',path:[on(13.5,146.5)],count:2,awake:late },
    pose('sailor','stand',on(-24,front-2.4),.5),pose('sailor','stand',on(-26,front-2.2),.7),
    pose('camel-driver','stand',on(27,front-2.4),-.5),pose('woman-with-jar','stand',on(33,front-2.6),-.6,day),
    pose('sailor','stand',[lookout.x+2.8,summit,lookout.z+3.6],.8),
    pose('sailor','stand',[mole[2][0]+1.2,moleAt(...head(2)).height,mole[2][1]],1.1),
    pose('sailor','talk',[mole[3][0]-1,moleTop,mole[3][1]-2],-2.4),
  )
  return out
}
const head=(k:number):[number,number]=>[mole[k][0],mole[k][1]]
