import { Vector3, type PerspectiveCamera } from 'three'
import type { Player,Passage } from '../audio/types.ts'
import type { SiteAnchor,SiteDef,View } from '../core/site.ts'
import type { Vec3 } from '../core/frames.ts'
import { relativeTo } from '../core/coordinates.ts'
import { chartX,chartZ } from '../terrain/field.ts'
import { docks } from '../terrain/decks.ts'
import roads from '../../content/world/roads.json' with { type:'json' }
import type { Simulation } from '../travel/simulation.ts'
import type { sight } from '../ui/sight.ts'
import type { openTerrain } from './terrain.ts'
import { Deck } from '../vehicles/deck.ts'

type World = Awaited<ReturnType<typeof openTerrain>>['terrain']

// Only views represented by the silhouette. Events, interiors and unmodelled
// subjects (e.g. the walking sentinels) wait for the site's own reveal.
const silhouettes = new Set([
  'harbour-approach','quarry-rim','sentinel-reveal','inn-balcony-dusk','wood-edge-plain',
  'basalt-towers','moonlit-water','harbour-dusk','round-towers','jasper-temple','thousand-spires',
  'cloud-city-bearing','green-terraces','grey-walls','crystal-arch','basalt-pillars','leaning-towers',
  'marble-city','onyx-city','windowless-monastery','jagged-rock','onyx-castle',
  'sunset-vision','glass-cliffs','great-cataract',
])

function proxySites(terrain:World,base:SiteDef,passages:Passage[]) {
  const road=roads['Skai road']
  const x=chartX(road[4]),z=chartZ(road[5])
  const named:Record<string,Vec3>={
    'skai-road':[x,terrain.sample.height('surface',x,z),z],
    'oak-wharf':docks.get('hlanith')!.point(18,0,1.15),
  }
  const offsets:Record<string,readonly [number,number]>={
    'bronze-gate-street':[-110,0], 'cobbled-street':[0,24], 'mountain-foot':[0,640],
    'temple-plaza':[0,48], 'palace-garden':[-104,-82], 'sunken-hills':[0,65],
  }
  return terrain.places.map(({id,frame,position:origin})=>{
    const anchors:Record<string,SiteAnchor>={centre:{position:[0,0,0]}}
    const views:View[]=[]
    for (const {owner,trigger:t} of passages) {
      if (owner!==id) continue
      if (t.on==='enter') {
        const offset=offsets[t.anchor]
        let point=named[t.anchor] ?? origin
        if (offset) {
          const x=origin[0]+offset[0],z=origin[2]+offset[1]
          point=[x,terrain.sample.height(frame,x,z),z]
        }
        anchors[t.anchor]={position:relativeTo(point,origin)}
      }
      if (t.on==='seen' && silhouettes.has(t.view)) {
        const target=t.view==='great-cataract' ? 'brink' : id
        views.push({name:t.view,eye:[0,65,350],target:[0,40,0],fov:50,reveal:{target,minShare:.01}})
      }
    }
    return {...base,id:'world',frame,origin,radius:80,owns:{[id]:'centre'},anchors,views}
  })
}

export function presentation(sim:Simulation,terrain:World,defs:SiteDef[],base:SiteDef,
  passages:Passage[],seen:ReturnType<typeof sight>,camera:PerspectiveCamera,eye:Vector3) {
  const point=new Vector3(),pos:[number,number,number]=[0,0,0]
  const forward:[number,number,number]=[0,0,0],up:[number,number,number]=[0,0,0]
  const sites=[...defs,...proxySites(terrain,base,passages)]
  seen.watch(sites)
  const motion={ground:'stone',mode:'walk',speed:0,time:0,stride:0,wind:0,black:false,airborne:false}
  const player:Player={sites,motion,frame:sim.frame,position:pos,zone:'ground',bright:0,nightfall:0,
    camera:{forward,up,eye:pos,visibleShare:seen.visibleShare,requestSight:seen.requestSight,
      occluded(target) {
        const {frame}=sim
        if (sim.world.contact.occluded(frame,eye,point.set(...target))) return true
        point.sub(eye)
        const n=Math.ceil(Math.hypot(point.x,point.z)/8)
        for (let i=1;i<n;i++) {
          const t=i/n
          if (terrain.sample.height(frame,eye.x+t*point.x,eye.z+t*point.z)>eye.y+t*point.y) return true
        }
        return false
      },
    },
  }
  const route={id:'',fraction:0},passage={leg:0,along:0}
  return (view:{eye:Vec3;site:SiteDef})=>{
    const {frame,position,journey:j}=sim
    player.frame=frame
    position.toArray(pos)
    player.zone=frame==='surface'?(pos[1]>=3000?'clouds':pos[1]<-2?'seabed':'ground'):'ground'
    player.camera.eye=view.eye
    point.set(0,0,-1).applyQuaternion(camera.quaternion).toArray(forward)
    point.set(0,1,0).applyQuaternion(camera.quaternion).toArray(up)
    player.nightfall=frame==='void'&&j?.route.id!=='black-galley' ? 1 : frame==='surface' ? terrain.sample.nightfall(pos[0],pos[2]) : 0
    player.bright=Number(frame==='surface'&&view.site.realm.id!=='carved'||frame==='sunset')*(1-player.nightfall)
    if(j?.active || j?.resuming) {
      route.id=j.route.id
      route.fraction=j.progress
      passage.leg=j.index
      passage.along=j.fraction
      player.route=route
      player.passage=passage
    } else player.route=player.passage=undefined
    motion.mode=j?.active?(route.id==='night-gaunts'?'gaunt':j.route.mode):sim.mode
    motion.ground=sim.ground
    motion.speed=sim.speed
    motion.stride=j?.deck?.stride ?? (motion.mode!=='aboard'?sim.stride:sim.aft?(-Deck.station.z-sim.aft)*3.28:0)
    motion.time=sim.time
    motion.wind=sim.airRush
    motion.black=sim.vehicle?.kind==='black'
    motion.airborne=sim.falling || !!j&&j.index>0&&(motion.black||j.fraction>=.035)
    return player
  }
}
