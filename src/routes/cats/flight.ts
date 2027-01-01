import { MathUtils } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { actor } from '../../life/motion.ts'
import { life } from '../../render/extensions/life.ts'
import { berth, ground, harbour } from '../../regions/moon-city/plan.ts'
import { turn } from '../../travel/journey.ts'

const coats=[['white',1.2],['grey',0],['black',0],['white',0],['white',1.8]] as const
const {sin,cos,PI}=Math
const {smoothstep,lerp}=MathUtils

// The route pins its departure site, even while crossing the void.
export function flight({gpu,site}:SiteRuntime) {
  const centre=gpu.frame.uTraveller.value
  return life(gpu).add(site,'cat',models=>Array.from({length:36},(_,i)=>{
    const [coat,tint]=coats[i%coats.length], b=actor(models['cat-'+coat],'cat')
    const side=i%2?1:-1, row=Math.floor(i/2), phase=i*2.39996
    const slope=row>=15, stage=row>=11 && row<15, walk=row%3===1
    const homeX=slope ? 13+side*2-(row-15)*.6 : stage ? 11.43+side*1.52 : 3.72-row%6*1.51
    const homeZ=slope ? -166+(row-15)*2.3 : stage ? [2,4.4,10.9,12.3][row-11] : side*(1.65+Math.floor(row/6)*2.1+.24*sin(phase))
    const x=i ? side*(.68+row%4*1.18) : 0, z=i ? (Math.floor(row/4)-2)*1.56+.42*sin(phase) : 0
    b.size=1.58+.19*sin(phase)+.14*Number(!i)
    b.tint=20+tint
    return {body:b,move(t:number) {
      const sim=window.dreamlands?.game?.sim, j=sim?.journey
      const flying=j?.route.id==='cats' && j.active
      b.frame=flying ? j.segment.frame : 'moon'
      if(!flying && sim && sim.frame!=='moon') return
      const s=t*.82+phase
      b.x=homeX+(walk?.86*sin(s):0)
      b.z=homeZ+(walk?.56*cos(s):0)
      b.y=(slope?ground(b.x,b.z):harbour[1]+(stage?berth[1]:0))+.018
      b.yaw=walk?Math.atan2(.86*cos(s),-.56*sin(s)):stage?Math.atan2(berth[0]-homeX,berth[2]-homeZ):Math.atan2(-homeX,-homeZ)
      b.pitch=b.bank=0
      b.action=walk?'walk':row%3?'sit':'watch'
      b.seconds=t+i*.37
      if(!flying) return
      const join=smoothstep(j.distance,slope?28:row*.08,slope?100:5+row*.26)
      if(!join) return
      const yaw=j.heading, a=t*2.4+phase
      const height=i ? -1.02-.07*Math.abs(x)+.35*sin(a)+.28*cos(phase) : -.65
      b.x=lerp(b.x,centre.x+x*cos(yaw)+z*sin(yaw),join)
      b.z=lerp(b.z,centre.z+z*cos(yaw)-x*sin(yaw),join)
      b.y=lerp(b.y,centre.y+height,join)+.65*sin(PI*join)
      if(stage && join<1) b.y+=11*sin(PI*join)
      if(b.frame==='moon' && b.x<7.4) b.y=Math.max(harbour[1]+.018,b.y)
      b.yaw+=turn(yaw+PI+.32*sin(phase)+.12*sin(a*.5)-b.yaw)*smoothstep(join,0,.55)
      b.pitch=join*(-.76*Math.asin(j.direction.y)+.17*cos(a))
      b.bank=.09*sin(a*.72)
      b.action='leap'
      b.seconds=i%3===0 ? .355+.11*sin(2.4*a) : (t*1.26+phase)%b.model.clips.leap.seconds
    }}
  }))
}
