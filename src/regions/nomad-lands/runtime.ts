import { attachGarden } from '../../render/extensions/flora.ts'
import { live,shade } from '../_kit-west/live.ts'
import { camps } from './site.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { fire,light } from '../pnath/flames.ts'
import { plain } from '../../render/material.ts'

import { life } from '../../render/extensions/life.ts'
import { group,type Motion } from '../../life/motion.ts'

export const attach=live([],async rt=>{
  attachGarden(rt)
  const people=life(rt.gpu)
  const members:Motion[]=[]
  const release=await Promise.all((['camel','camel-driver'] as const).map(kind=>{
    const family=kind==='camel'?'camel':'people'
    return people.add(rt.site,family,models=>{
      const data=kind==='camel'?{path:[[4,0,17]],yaw:-1.43} as const:{path:[[1.7,0,16]],yaw:1.1} as const
      const actors=group(rt.site,{kind,action:'stand',...data},models[kind],family)
      members.push(...actors)
      return actors
    })
  }))
  // Yesterday's hearth is cold.
  const ashes=await shade(rt,'embers',plain)
  const flames=await light(rt,fire(0,0,0,.9,[2.5,.8,.13],'camp',true))
  const lamp=kindle(rt.gpu,rt.site,[{at:[0,1,0],ink:0xff9a48,power:2,reach:16,flicker:1}])
  const hearth=[...lamp.hearths[0].at]
  const objects=[...['wagons-0','wagons-1','wagons-2','wagon-yard'].map(name=>rt.root.getObjectByName(name)!),flames]
  const past=rt.root.getObjectByName('embers')!
  let here=0
  const off=rt.events.on('tick',({clock})=>{
    const day=Math.floor(clock.hours/24)%4
    const [u,v]=camps[(day+3)%4]
    past.position.set(u,0,v)
    if(here===day) return
    const [x,z]=camps[day],[a,c]=camps[here]
    const game=window.dreamlands.game
    if(game) {
      const {stream}=game.stream.entries.find(e=>e.site.id===rt.site.id)!
      for(const tree of stream.colliders) {
        tree.geometry.translate(x-a,0,z-c)
        tree.refit()
      }
    }
    for(const {body,group} of members) {
      body.x+=x-a
      body.z+=z-c
      group!.area.center.set(body.x,body.y,body.z)
    }
    for(const o of objects) o.position.set(x,0,z)
    lamp.hearths[0].at=[hearth[0]+x,hearth[1],hearth[2]+z]
    here=day
  })
  return ()=>{
    for(const o of objects) o.position.set(0,0,0)
    off();ashes();lamp.put();flames.put()
    for(const free of release) free()
  }
})
