import type { Attach } from '../../core/site.ts'
import { buildings } from './levels.ts'
import { vapour } from './vapour.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { painted } from '../../vehicles/paint.ts'
import { release, upload } from '../../travel/shapes.ts'
import { distances } from '../_kit-oukranos/live.ts'
import { murmur } from '../../audio/scene.ts'
import { live, shade } from '../_kit-west/live.ts'
import { jet } from '../_kit-oukranos/jet.ts'

export const attach:Attach=live([
  {kind:'sailor',action:'talk',count:3,path:[[-18,20.05,220]]},
  {kind:'merchant',action:'stand',path:[[11.8,20,164.3]],yaw:Math.PI},
  {kind:'woman-with-jar',action:'walk',path:[[6,20,150],[2,20,144],[-6,20,149],[-3,20,157],[4,20,157]]},
  {kind:'noblewoman',action:'walk',count:3,path:[[-11,51,0],[1,51,12],[11,51,0],[0,51,-12]]},
  {kind:'cat-grey',action:'sit',path:[[-4.4,20,158.8]]},
  {kind:'gardener',action:'sweep',path:[[-8,20,161]]},
],async rt=>{
  const far=distances(rt,675,{
    'fountain-marble':139,'bowl-marble':104,
    'shore-boulder-1':127,'shore-stone-1':72,'shore-pebble-1':32,
  })
  const cloud=vapour(),ships=rt.root.getObjectByName('moorings')!
  await upload(cloud,rt.gpu,rt.site,painted())
  rt.root.parent!.add(cloud)
  const music=await murmur(rt,'lute-thran',(x,z)=>.21*Math.max(0,1-Math.hypot(x-4,z-151)/34))
  const spring=await murmur(rt,'river',(x,z)=>.22*Math.max(0,1-Math.min(Math.hypot(x,z),Math.hypot(x,z-151))/23))
  const water=await shade(rt,'fountain-water',jet)
  const exterior=['turret-gold','turret-alabaster'].map(name=>rt.root.getObjectByName(name)!)
  const streets=rt.root.children.filter(o=>/^(fountain-|bowl-|lilies|near-|street-inlay|bazaar)/.test(o.name))
  const off=beforePlants(rt.gpu,({uniforms,frame,eye:camera})=>{
    const t=uniforms.uTime.value
    cloud.position.set(48*Math.sin(t*.00059),163+29*Math.cos(t*.00078),24*Math.sin(t*.00051))
    cloud.updateMatrixWorld()
    const eye=rt.root.parent!.position,r=Math.hypot(eye.x,eye.z)
    cloud.visible=eye.lengthSq()<1070**2 && uniforms.uClimate.value.y<.96
    // The far districts of the two other cities need only their resident skyline here.
    const game=window.dreamlands?.game
    if(game&&frame==='surface'&&r<166&&-eye.y<80) for(const {site,stream} of game.stream.entries) {
      if(!stream.detailed||stream.pinned||!/^(ulthar|celephais)/.test(site.id)) continue
      if(stream.root.position.length()>Math.max(1120,site.radius*6))
        stream.rebase(camera,rt.gpu.quality.lodScale,false)
    }
    // Below the impost only a sightline down a tunnel can escape the wall.
    for(const group of exterior) group.visible=r>166||-eye.y>80
    for(const group of streets) group.visible=r<290||-eye.y>65
    ships.position.y=.104*Math.sin(t*.039)
    ships.updateMatrixWorld()
  })
  const remove=await buildings(rt,['wall-alabaster','quay-marble','street-inlay'],{
    'arch-ribs':55,'arch-lanterns':39,sentry:51,moorings:313,lilies:80,
  })
  return ()=>{far();off();remove();water();music();spring();release(cloud)}
})
