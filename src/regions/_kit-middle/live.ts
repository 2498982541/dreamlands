import { attachGarden } from '../../render/extensions/flora.ts'
import { DoubleSide } from 'three'
import { frameToLocal } from '../../core/coordinates.ts'
import type { Attach, SiteRuntime } from '../../core/site.ts'
import type { Group } from '../../life/data.ts'
import { attachLife } from '../../life/index.ts'
import { reach } from '../hatheg-kla/display.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'

export function live(groups:Group[],setup?:(rt:SiteRuntime)=>Promise<()=>void>) {
  const attach:Attach=async rt=>{
    attachGarden(rt)
    reach(rt,{
      scree:54,rushes:76,'dunes-shell':72,'oysters-shell':53,'pearls-nacre':53,
      'barrel-oak':176,'crate-oak':152,'bench-oak':114,'sleepers-fur':97,'guide-marble':154,
      'knots-hemp':127,'waves-pigment-1':138,'waves-pigment-2':138,'wheels-teak':230,
      'east-cedar':259,'west-cedar':259,
    })
    const release=await attachLife(rt,groups)
    const off=await setup?.(rt)
    return ()=>{ release(); off?.() }
  }
  return Object.assign(attach,{groups})
}

export const light=(gain:number,move='',opacity?:number):MaterialFactory=>ctx=>({
  ...plain(ctx),side:DoubleSide,
  vertex:'uniform float uTime; void deform(inout vec3 p,inout vec3 n,inout vec3 tangent){'+move+'}',
  surface:'vec3 surface(){return vColour*'+gain.toFixed(2)+';}',
  alpha:opacity?.toFixed(3),
})

export async function effect(rt:SiteRuntime,name:string,factory:MaterialFactory) {
  const group=await rt.use(name,factory)
  rt.root.getObjectByName(name)!.add(group)
  return group
}

export function watch(rt:SiteRuntime,update:(x:number,y:number,z:number,hour:number,dt:number)=>void) {
  return rt.events.on('tick',({clock,seconds})=>{
    const sim=window.dreamlands?.game?.sim
    const p=sim?frameToLocal(rt.site,sim.position.toArray()):rt.site.views[Number(new URLSearchParams(location.search).get('view'))].eye
    update(...p,clock.hour,seconds)
  })
}
