import type { Attach } from '../../core/site.ts'
import type { Vec3 } from '../../core/frames.ts'
import { attachLife } from '../../life/index.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { nearestFirst } from '../_kit-zakarion/order.ts'
import { mount } from '../_kit-baharna/use.ts'
import { smoke } from '../_kit-ulthar/smoke.ts'
import { beside, murmur, struck } from '../../audio/scene.ts'
import { hut, rain, walls } from './plan.ts'
import { paint } from './paint.ts'

const ring=(x:number,y:number,z:number,r:number)=>Array.from({length:12},(_,i)=>[x+r*Math.cos(i*Math.PI/6),y+4*Math.sin(i*1.9),z+r*.7*Math.sin(i*Math.PI/6)] as Vec3)
export const attach:Attach=async rt=>{
  attachGarden(rt)
  // Beyond the fine pages the crest is drawn a little lower. Stones there would hang in the sky.
  const reach=Object.fromEntries(rt.root.children.map(c=>c.name).flatMap(name=>/pebble/.test(name)?[[name,34]]:/^hill-stone/.test(name)?[[name,80]]:/^hill-/.test(name)?[[name,122]]:/^foliage-(grass|meadow|lavender|poppy|iris)/.test(name)?[[name,60]]:[]))
  await mount(rt,paint,reach)
  const sorted=nearestFirst(rt,/^spill$/)
  const c=Math.cos(hut.yaw),s=Math.sin(hut.yaw)
  // Three goats, each with a bell of its own, that are always behind the next fold of the hill.
  const goats=[[-14,30],[34,-150],[-60,-120],[-150,90]]
  const off=await Promise.all([
    smoke(rt,[[hut.x-2.2*c-.7*s,hut.y+4.9,hut.z+2.2*s-.7*c]]),
    attachLife(rt,[{kind:'gardener',action:'stand',path:[[hut.x+3.4*s+2.2*c,hut.y,hut.z+3.4*c-2.2*s]],yaw:hut.yaw+.3},
      {kind:'raven',action:'glide',count:3,path:ring(-104,132,40,30)},{kind:'gull',action:'glide',count:4,phase:.3,path:ring(-60,140,-190,60)}]),
    murmur(rt,'sea-air',(x,z)=>Math.hypot(x,z)<460?.075:0),
    murmur(rt,'river',(x,z)=>.13*Math.max(0,1-Math.hypot(x-rain.x,z-rain.z)/17)),
  ])
  const bells=struck(rt,'goat-bell',here=>goats.map((goat,i)=>{
    const beat=Math.floor(here.t*(1.1+.17*i)+i*.37),{gain,pan}=beside(here,goat)
    return {beat,pan,gain:Math.sin(beat*2.3+i)>-.1?.4*gain:0,rate:[1,1.18,.83,1.32][i]}
  }))
  // Contact kept a copy of the site from before it was loaded. Widen that copy alone.
  const reachable=rt.events.on('tick',()=>{
    const own=window.dreamlands?.game?.sim.world.contact.solids.find(s=>'id' in s&&s.id===rt.site.id)
    if(own) own.radius=walls
  })
  return ()=>{ reachable(); off.forEach(stop=>stop()); bells(); sorted() }
}
