import type { Vec3 } from '../../core/frames.ts'
import { court, shrine, temple } from './plan.ts'

export const files=[-3,-2,-1,0,1,2,3]
export const cx=-2, radius=11.6, angle=.386, floor=-3.24, mouth=-8
export const width=2*radius*Math.tan(angle/2)
export const landing=temple+24

export function lodge(i:number,r=radius,y=floor):Vec3 {
  const a=i*angle
  return [cx+Math.sin(a)*r,y,court-Math.cos(a)*r]
}
export function procession(i:number) {
  const a=i*Math.PI/8,side=i<0?-1:1,x=i*2.36
  const start:Vec3=[24*Math.sin(a),shrine,temple+24*Math.cos(a)]
  const p:Vec3[]=[start]
  if(i) for(let j=0;j<Math.abs(i)*3;j++) {
    const b=a*(1-j/(3*Math.abs(i)))
    const r=25.8+(3-Math.abs(i))*1.35
    p.push([Math.sin(b)*r,shrine,temple+Math.cos(b)*r])
  }
  const offset=3-Math.abs(i)
  const far=cx+side*(16+offset*1.62)
  const lane=cx+i*1.84
  const crest=p.length
  p.push([x,shrine,-72],[x,0,-40],[x,0,-38.8],[far,0,-37.4-offset*.64],
    [far,0,1.53+offset*1.57],[far-side*3,0,5+offset*1.57],[lane+side*2,0,5+offset*1.57],
    [lane,0,3.1],
    [lane,0,mouth],[lane,floor,-17],[lane,floor,court+1],lodge(i),lodge(i,radius+3,floor-2.79))
  const along=[0]
  for(let j=1;j<p.length;j++) {
    const [x,y,z]=p[j-1],[u,v,w]=p[j]
    along.push(along[j-1]+Math.hypot(u-x,v-y,w-z))
  }
  const turn=crest+7
  // Let the higher doors open first. All seven ranks align on the main stair
  // and fall back into step a second time on the approach to the court.
  const length=along.at(-1)!
  const arrival=along[turn]
  for(let j=crest+2;j<=turn;j++)
    along[j]=along[crest+2]+(along[j]-along[crest+2])*62/(arrival-along[crest+2])
  const offsetTime=along[turn]-arrival
  for(let j=turn+1;j<along.length;j++) along[j]+=offsetTime
  return {p,along,crest:along[crest],length:length+offsetTime}
}
export const paths=files.map(procession)
export const lead=Math.max(...paths.map(p=>p.crest))
export const pace=1.87, gap=1.17, count=9
export const finish=2+Math.max(...paths.map(p=>lead-p.crest+p.length))/pace+gap*(count-1)
