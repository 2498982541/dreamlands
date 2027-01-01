import { MathUtils, Mesh, Vector3 } from 'three'
import type { Attach, SiteRuntime } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { passages } from '../../routes/leng-slide/shaft.ts'
import { models, ceiling } from '../leng/print.ts'
import { drone } from '../../audio/scene.ts'
import { pigments } from './paint.ts'
import { altars, centre, deck } from './site.ts'
import { guide, neck, throneZ } from './priest.ts'

// The coarse route markers have their own camera blockers, separate from the
// streamed site's colliders. Their two platforms would otherwise seal the pit.
function entrances(rt:SiteRuntime,{scene,game}:Window['dreamlands']){
  const release=passages(rt,game!.sim.world.routes)
  const restore=['leng-well-entry','leng-slide-entry'].map(name=>{
    const marker=scene.getObjectByName(name) as Mesh
    const proxy=game!.sim.world.contact.cameraSolids.find(s=>s.colliders.some(b=>b.geometry===marker.geometry))!
    const mask=marker.layers.mask,trees=proxy.colliders
    proxy.colliders=[]
    marker.layers.disableAll()
    return ()=>{ marker.layers.mask=mask; proxy.colliders=trees }
  })
  return ()=>{release();restore.forEach(f=>f())}
}

export const attach:Attach=async rt=>{
  const {site,events,root}=rt
  const paint=await pigments(rt)
  const [{parts,remove},sky]=await Promise.all([models(rt,paint.factory),ceiling(rt)])
  const mask=parts['yellow-mask'],flute=parts.ivory,man=parts.guide,clay=parts['clay-lamp']
  // From the dais the silk fills the frame. Let it reject the throne, the
  // relief behind the throne and the outer masonry before shading them.
  parts.windowless.renderOrder=-9
  clay.renderOrder=flute.renderOrder=-8
  mask.renderOrder=-7
  parts['figured-silk'].renderOrder=man.renderOrder=-6
  for(const k of altars) parts[k].renderOrder=-5
  parts.throne.renderOrder=-4
  parts.well.renderOrder=-3
  parts.dome.renderOrder=-2
  parts.maze.renderOrder=-1
  mask.position.set(...neck)
  flute.position.set(...neck)
  man.position.set(...guide)
  const base=new Vector3(...site.origin),feet=new Vector3(),eye=new Vector3()
  const sound=drone('throne-ivory',events)
  const params=new URLSearchParams(location.search)
  const view=site.views[Number(params.get('view'))]
  const signal=(name:string)=>events.emit('event',{site:site.id,name})
  const {lamp,power,lift,time}=paint
  const smooth=MathUtils.smoothstep
  let looking=false,elapsed=0,escaped=false,enclosed=false
  let restore:(()=>void)|undefined
  // These chambers see neither the entrance nor the surrounding terrain.
  // World and stream visibility are recalculated at the next rebase.
  const stop=beforePlants(rt.gpu,({frame})=>{
    const game=window.dreamlands?.game
    if(!game || frame!=='surface') return
    const j=game.sim.journey
    const riding=j?.active && j.route.from.site===site.id && j.distance<j.route.length-8
    if(!riding && !enclosed) return
    game.terrain.root.getObjectByName('surface')!.visible=false
    for(const e of game.stream.entries) if(riding || e.site.id!==site.id) e.stream.root.visible=false
  })
  const off=events.on('tick',({seconds})=>{
    const app=window.dreamlands,sim=app?.game?.sim
    if(sim) restore??=entrances(rt,app)
    if(sim && sim.frame!=='surface'){ sound.set(0); return }
    if(app) eye.copy(app.eye).sub(base)
    else if(params.has('shot')) eye.set(...view.eye)
    else eye.copy(rt.gpu.frame.uWorldEye.value).sub(base)
    if(sim) feet.copy(sim.position).sub(base)
    else feet.copy(eye).setY(deck)
    sky.set(eye)
    const distance=eye.length(),near=distance<203
    enclosed=eye.x>-21 && eye.x<40 && eye.z>-10 && eye.z<19 && eye.y<4.5 && eye.y>0
    parts.far.visible=!near
    parts.windowless.visible=near && !enclosed
    parts.monoliths.visible=parts.apron.visible=near && !enclosed
    parts.ice.visible=distance<114 && !enclosed
    root.getObjectByName('scree')!.visible=distance<111 && !enclosed
    parts.maze.visible=distance<135
    for(const key of ['well','throne','figured-silk','yellow-mask','ivory','dome','guide',
      ...altars]) parts[key].visible=distance<76
    clay.visible=false
    if(distance>100){ sound.set(0); return }
    time.value+=seconds
    const x=feet.x-centre,z=feet.z-throneZ
    const inHall=Math.hypot(x,feet.z)<10.76 && Math.abs(feet.y)<4
    const dx=Math.hypot(x,z)
    if(!inHall && feet.z>10 || distance>42) { looking=false; escaped=false }
    if(!escaped && inHall && !looking){signal('turn'); looking=true}
    const target=inHall ? MathUtils.clamp(Math.atan2(x,z),-1.18,1.18) : 0
    mask.rotation.y=sim?MathUtils.damp(mask.rotation.y,target,1.74,seconds):target
    const song=inHall && !escaped ? 1-smooth(dx,9,17) : 0
    sound.set(song)
    flute.rotation.y=.26*mask.rotation.y
    flute.rotation.x=-.28*(1-song)-.024*Math.sin(time.value*3.4)*song
    man.rotation.y=2.93
    if(sim && (sim.authority!=='player' || sim.mode!=='walk' && sim.mode!=='run')) elapsed=0
    else if(sim && !elapsed && !escaped && inHall && dx<4.69 && sim.world.contact.grounded &&
        x*Math.sin(sim.yaw)+z*Math.cos(sim.yaw)>.47*dx) {
      elapsed=.001
      signal('mask')
    }
    if(elapsed) elapsed+=seconds
    const slip=smooth(elapsed,.18,1.32)
    lift.value=slip
    const fall=smooth(elapsed,1.03,1.94)
    man.position.set(guide[0]-fall*1.84,deck-3.62*fall*fall,guide[2]+fall*.74)
    man.rotation.x=-fall*1.91
    man.visible=distance<76 && !escaped
    const indoors=feet.x>-22 && feet.x<41 && Math.abs(feet.z)<21.1 && feet.y<4.1
    clay.visible=!!sim && indoors && !sim.journey
    const yaw=sim?.facing??0
    clay.position.set(feet.x+.35*Math.cos(yaw)-.1*Math.sin(yaw),
      feet.y+.87+.034*Math.sin(2*time.value),feet.z-.35*Math.sin(yaw)-.1*Math.cos(yaw))
    lamp.value.copy(clay.position).y+=.15
    if(!sim) lamp.value.copy(eye).y-=.42
    power.value=(.98+.047*Math.sin(10.8*time.value)+.027*Math.sin(21*time.value))*(1-smooth(elapsed,1.37,1.78))
    if(sim && elapsed>1.37){
      sim.dark=true
      sim.fade=smooth(elapsed,1.37,1.77)
      if(elapsed>=2.13 && sim.world.contact.grounded) {
        signal('extinguished')
        sim.position.set(6,deck,-.94).add(base)
        sim.velocity.setScalar(0)
        sim.facing=sim.yaw=Math.PI
        sim.pitch=-.05
        escaped=true
        elapsed=0
        signal('slide')
      }
    }
  })
  return ()=>{off();stop();restore?.();sky.dispose();sound.dispose();paint.dispose();remove()}
}
