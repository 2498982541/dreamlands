import { DataTexture, Group, LinearFilter, LinearMipmapLinearFilter, MathUtils } from 'three'
import type { Attach } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { seam, stair, offset } from '../../routes/threshold/way.ts'
import { grove } from './grove.ts'
import { council, moon, ring as circle, slab, side } from './plan.ts'
import { zoogs } from './zoogs.ts'

export const attach: Attach=async rt=> {
  const {gpu,site,events}=rt, living=new Group()
  const baked=rt.textures.get('glow/0/0') as DataTexture
  const glow=new DataTexture(baked.image.data as Uint8Array,side,side)
  glow.magFilter=LinearFilter
  glow.minFilter=LinearMipmapLinearFilter
  glow.generateMipmaps=true
  await gpu.texture(glow,baked.image.data!.byteLength)
  gpu.frame.uGlow.value=glow
  living.name='living'
  const leave=await Promise.all([grove(rt,living),zoogs(rt,living)])
  rt.root.add(living)
  const stone=rt.root.getObjectByName('iron-ring-slab')!, ring=rt.root.getObjectByName('iron-ring')!
  const rest=stone.position.y
  // Trunks close every view long before these distances.
  const hollow=stair.along(seam).p.add(offset), [east,,south]=site.origin
  const seen=([['hollow-inside',hollow.x-east,hollow.z-south,75],['last-steps',hollow.x-east,hollow.z-south,75],['hollow-oak',hollow.x-east,hollow.z-south,190],
    ['moon-tree',moon.x,moon.z,130],['council-tree',council.x,council.z,150],['iron-ring-slab',slab.x,slab.z,130],['iron-ring',slab.x,slab.z,70],
    ['elder-stones',circle.x,circle.z,150]] as const).map(([name,x,z,far])=>({object:rt.root.getObjectByName(name)!,x,z,far}))
  const hide=beforePlants(gpu,({frame,eye})=> {
    if (frame!==site.frame) return
    for (const {object,x,z,far} of seen) object.visible=Math.hypot(eye[0]-east-x,eye[2]-south-z)<far
  })
  let wait=14, moved=-1
  const off=events.on('tick',({seconds})=> {
    const at=window.dreamlands
    if (!at?.game || at.game.sim.frame!=='surface') return
    const p=at.game.sim.position, near=Math.hypot(p.x-site.origin[0]-slab.x,p.z-site.origin[2]-slab.z)
    if (near<48) wait-=seconds
    if (wait<0) {
      wait=38+37*Math.random()
      moved=0
      events.emit('sound',{site:site.id,name:'stir'})
      events.emit('event',{site:site.id,name:'stir'})
    }
    if (moved<0) return
    moved+=seconds
    // It lifts by the width of a finger, stays a moment too long, and settles.
    const lift=MathUtils.smoothstep(moved,0,.9)*(1-MathUtils.smoothstep(moved,2.3,2.75))
    const shake=lift ? .004*Math.sin(moved*61) : 0
    for (const part of [stone,ring]) {
      part.position.y=rest+.045*lift+shake
      part.rotation.x=.009*lift
    }
    if (moved>3) moved=-1
  })
  return ()=> {
    off()
    hide()
    for (const stop of leave) stop()
    living.removeFromParent()
    if (gpu.frame.uGlow.value===glow) gpu.frame.uGlow.value=null
    glow.dispose()
  }
}
