import { MathUtils } from 'three'
import type { Attach } from '../../core/site.ts'
import { reach } from '../hatheg-kla/display.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { release } from '../../travel/shapes.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { breath, clouds, gaunts } from './air.ts'
import { shrink } from './shrink.ts'
import { wind } from './sound.ts'
import { coals, hanging, lava, rock } from './paint.ts'

export const attach: Attach = async rt => {
  const {root,events,site}=rt, last={value:0}, out={value:0}, seconds={value:0}
  attachGarden(rt)
  reach(rt,{'cinder-pebble':26,'cinder-stone':64,'cinder-':175,
    'ring-of-stones':85,ashes:66,altar:180,sacks:72,'brick-huts':245,'foliage-dead':185})
  const hearth=kindle(rt.gpu,site,[{at:[671,-461.42,-416],ink:0xff6b23,power:1.4,reach:4,flicker:.36}])
  const [near,far,face,distant,vein,embers,drips,crown,banks,cold,flock]=await Promise.all([
    rt.use('climb',rock(last,false)),rt.use('climb-far',rock(last,false)),
    rt.use('likeness',rock(last,true)),rt.use('likeness-far',rock(last,true)),
    rt.use('vein',lava),rt.use('embers',coals),
    rt.use('icicles',hanging),rt.use('brow-ice',hanging),
    clouds(rt),breath(rt),gaunts(rt,out,seconds),
  ])
  const bodies=[near,far,face,distant,vein,drips,crown,embers]
  for (const g of bodies.slice(0,7)) g.scale.setScalar(shrink)
  const names=['climb','climb-far','likeness','likeness-far','vein','icicles','brow-ice','embers']
  bodies.forEach((body,i)=>root.getObjectByName(names[i])!.add(body))
  const calm=wind(rt)
  let red=false, dark=false
  const off=events.on('tick',({clock,seconds:dt}) => {
    const eye=root.parent!.position, distance=eye.length()
    near.visible=distance<805
    far.visible=!near.visible
    drips.visible=distance<260
    crown.visible=distance<1400
    face.visible=distance<655
    distant.visible=!face.visible
    // From the hour when the sun comes round the western arm until it is gone.
    const hour=clock.hour
    last.value=MathUtils.smoothstep(hour,16.35,17.2)*(1-MathUtils.smoothstep(hour,17.95,18.35))
    if (red!==last.value>.5) {
      red=!red
      if (red) events.emit('event',{site:site.id,name:'sunset'})
    }
    // They come when the last red has gone and are back in the rock before dawn.
    out.value=hour>12 ? MathUtils.smoothstep(hour,18.15,19.1) : 1-MathUtils.smoothstep(hour,4.6,5.4)
    seconds.value=(seconds.value+dt)%7200
    flock.visible=out.value>0 && distance<1500
    cold.visible=distance<850
    embers.visible=distance<1010
    banks.visible=distance<1500
    if (dark!==out.value>.02) {
      dark=!dark
      if (dark) events.emit('event',{site:site.id,name:'night-gaunts'})
    }
  })
  return () => { off(); calm(); hearth.put(); for (const body of bodies) body.removeFromParent(); for (const m of [banks,cold,flock]) release(m) }
}
