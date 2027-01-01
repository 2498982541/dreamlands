import { MathUtils } from 'three'
import type { Vec3 } from '../core/frames.ts'
import { random } from '../core/random.ts'

export const names = ['shadow','fleet','rising','moon','rainbow','aurora','comet','absence'] as const
export type Name = typeof names[number]

interface Rule {
  from:number // dream hours, counted on past midnight
  length:number
  late?:number // it may begin this much later
  chance:number // of one dream day
  places:readonly (readonly [x:number,z:number,radius:number])[]
  at:readonly [x:number,ground:number,z:number,toX:number,toZ:number] // where ?sky= puts the traveller
}

const valley=[-1250,3650,1100] as const, bay=[1000,1650,1500] as const
// A dream hour is two minutes.
export const rules:Record<Name,Rule> = {
  shadow:{from:11.2,length:1.5,late:.6,chance:.42,places:[bay,valley,[-500,1900,1500]],at:[-1300,28.34,3646,-1120,3696]},
  fleet:{from:17.95,length:1.1,late:.1,chance:.38,places:[[600,3600,4600],[-3600,3200,3000],[-7600,3400,3000]],at:[-1352,48.88,3338,-1400,3000]},
  rising:{from:20.4,length:5,late:.4,chance:.55,places:[bay,[1100,8300,1900],[-600,700,1000],[-5000,8500,1900],[-9100,8600,1500]],at:[1590,62,2058,1560,2300]},
  moon:{from:23.2,length:.5,late:1.5,chance:.42,places:[[-1450,3420,1000],[-7900,4000,1700],[-9300,8500,1300]],at:[-1352,48.88,3338,-1100,3600]},
  rainbow:{from:20.5,length:2,late:.5,chance:.36,places:[valley],at:[-1300,28.34,3646,-1350,3880]},
  aurora:{from:20.8,length:6,late:.5,chance:.75,places:[[-9400,-6700,3000]],at:[-9072,397,-6191,-9030,-6400]},
  comet:{from:19.5,length:9.5,chance:1/7,places:[[0,3600,7500],[-8000,3000,7000]],at:[-1352,48.88,3338,-1270,3000]},
  absence:{from:19.5,length:9.5,chance:0,places:[[0,3600,7500],[-8000,3000,7000]],at:[-1352,48.88,3338,-1270,3000]},
}

export interface Showing { name:Name; begin:number; share:number }

// A dream day runs from nine to nine, so that a night is never cut in two.
const dawn=9
export const dayOf=(hours:number)=>Math.floor((hours-dawn)/24)
const cometNight=(day:number)=>random('sky/comet/'+day)()<rules.comet.chance

export function drawn(day:number) {
  const comet=cometNight(day), absence=!comet && cometNight(day-1)
  return names.flatMap(name=>{
    const rule=rules[name], rng=random(`sky/${name}/${day}`)
    // The comet has its night for itself, and so has the hole it leaves.
    const comes=name==='comet' ? comet : name==='absence' ? absence :
      rng()<rule.chance && !((comet || absence) && rule.from>19)
    return comes ? [{name,begin:24*day+rule.from+(rule.late ?? 0)*rng()}] : []
  })
}

export function shareAt(name:Name,x:number,z:number) {
  return Math.max(...rules[name].places.map(([a,b,r])=>1-MathUtils.smoothstep(Math.hypot(x-a,z-b),r,1.25*r)))
}

let day=NaN, today:ReturnType<typeof drawn>=[]
export function showing(hours:number,[x,,z]:Vec3):Showing | undefined {
  if(dayOf(hours)!==day) today=drawn(day=dayOf(hours))
  for(const {name,begin} of today) {
    if(hours<begin || hours>=begin+rules[name].length) continue
    const share=shareAt(name,x,z)
    if(share>0) return {name,begin,share}
  }
}

export function arrival(name:Name) {
  const {at:[x,ground,z,u,v],from,late=0}=rules[name], l=Math.hypot(u-x,v-z), up=name==='shadow' ? 0 : .2
  return {hours:24*9+from+late/2,pose:{position:[x,ground,z] as Vec3,forward:[(u-x)/l*Math.sqrt(1-up*up),up,(v-z)/l*Math.sqrt(1-up*up)] as Vec3,up:[0,1,0] as Vec3}}
}
