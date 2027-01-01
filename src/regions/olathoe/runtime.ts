import { MathUtils, Mesh } from 'three'
import type { Attach } from '../../core/site.ts'
import { release } from '../../travel/shapes.ts'
import { backdrop } from '../hatheg-kla/display.ts'
import { torches } from './fire.ts'
import { glacier, spindrift } from './frost.ts'
import { distanceBands, illumination, pavement } from './marble.ts'
import { watcher } from './sleep.ts'
import { firmament } from './sky.ts'
import { voices } from './voices.ts'

export const attach:Attach=async rt=>{
  const {root,events,site}=rt
  const params=new URLSearchParams(location.search)
  const preview=params.get('shot')===site.id
  const view=preview?site.views[Number(params.get('view'))].name:''
  const stumps=root.getObjectByName('stumps')!
  const buildings=root.children.filter(g=>g!==stumps)
  const lamp=illumination()
  distanceBands(rt)
  const [slabs,sky,ground,people,column,ice,frost]=await Promise.all([
    rt.use('forum',pavement),firmament(rt),backdrop(rt,1440,0x888996),voices(rt),torches(rt),glacier(rt),spindrift(rt,true),
  ])
  root.getObjectByName('forum')!.add(slabs)
  let frozen=false,time=0
  function change(state:boolean) {
    frozen=state
    for(const g of buildings) g.visible=!state
    stumps.visible=ice.visible=frost.veils.visible=state
  }
  change(preview&&view==='forgetfulness')
  const eyes=await watcher(rt,change)
  function apply() {
    root.traverse(obj=>{if(obj instanceof Mesh) lamp.apply(obj)})
  }
  apply()
  const off=events.on('tick',({seconds,clock})=>{
    if(preview) clock.hours=view==='high-road'?11.7:view==='voices'?17.96:23.3
    lamp.light(clock.hour)
    time+=seconds
    eyes.update(seconds,time)
    sky.extent(1-MathUtils.smoothstep(root.parent!.position.length(),1460,2040))
    column.march.value=time
    frost.march.value=.93*time
    people.update(time,frozen)
    apply()
  })
  return ()=>{
    off();eyes.dispose();ground();sky.dispose();people.dispose();column.dispose();frost.dispose()
    release(ice)
    slabs.removeFromParent()
    change(false)
  }
}
