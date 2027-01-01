import { Vector3 } from 'three'
import type { EventBus } from '../core/events.ts'
import { frameToLocal } from '../core/coordinates.ts'
import type { FrameId } from '../core/frames.ts'
import type { SaveState } from '../core/save.ts'
import type { SiteDef } from '../core/site.ts'
import { locations } from '../routes/places.ts'
import type { Places } from '../routes/path.ts'
import { footprints, type Place } from '../terrain/places.ts'
import type { Terrain } from '../terrain/index.ts'
import towns from '../../content/world/terraces.json' with { type:'json' }
import built from '../../content/world/grounds.json' with { type:'json' }
import { dt } from './simulation.ts'

const terraces=new Map(Object.entries(towns.terraces))
const grounds=new Map(Object.entries(built))
const returnTicks=Math.ceil(120/dt)
// Where two grounds overlap they are split by relative distance, and a vast one counts for no more than this.
const vast=600
// The name already given holds a little past its edge, and further upwards: a flight skims that limit.
const hold=1.15, holdHeight=1.5

export type Area=ReturnType<typeof visitAreas>[number]

export function visitAreas(find:Places,sites:SiteDef[],places:Place[]) {
  const owners=new Map(sites.flatMap(site=>Object.keys(site.owns).map(id=>[id,site] as const)))
  const frames=new Map(places.map(place=>[place.id,place.frame]))
  const frameOf=(id:string)=>owners.get(id)?.frame??frames.get(id)!
  return [...locations.values()].map(({id,scene,tier})=>{
    const site=owners.get(id),point=new Vector3(...find(id)),land=footprints[id]
    const frame=frameOf(id)
    // A frame of its own is all one place, at any height.
    const alone=[...locations.keys()].every(other=>other===id || frameOf(other)!==frame)
    const main=site?.id===id
    // The stair above the wood is indoors: its places are rooms, measured in space.
    const indoors=frame==='threshold'
    const reach=indoors ? site!.radius : land?.radius??grounds.get(id)??terraces.get(id)![2]
    const clearance=indoors?12: Math.max(24, Math.min(110,reach*.45))
    return {
      id,frame,point,scene:tier==='hero'?scene:null,reach,
      // Distance in reaches, Infinity off the ground of the place.
      score(p:Vector3,ground:()=>number,held=false) {
        const slack=held ? hold : 1, ceiling=clearance*(held ? holdHeight : 1)
        const d=indoors ? p.distanceTo(point) : Math.hypot(p.x-point.x,p.z-point.z)
        if(d>reach*slack) return Infinity
        const height=point.y<0&&frame==='surface' ? Math.max(0,point.y) : point.y
        if (!indoors && !alone && Math.abs(p.y-height)>ceiling) {
          if (main && site!.zone!=='ground' || !main&&(!land || land.prominence && p.y<land.elevation[0])) return Infinity
          const aboveGround=p.y-ground()
          if(aboveGround< -3 || aboveGround>ceiling) return Infinity
        }
        return d/Math.min(reach,vast)
      },
    }
  })
}

// One place at most. The one the traveller is in is kept until they have left it.
export function placeAt(areas:Area[],frame:FrameId,p:Vector3,ground:()=>number,current?:Area) {
  let best:Area|undefined,score=Infinity
  for(const area of areas) {
    if(area.frame!==frame) continue
    const candidate=area.score(p,ground)
    if(candidate<score) {
      score=candidate
      best=area
    }
  }
  if(current?.frame===frame) {
    const held=current.score(p,ground,true)
    if(held<Infinity && held<=score*hold) return current
  }
  return best
}

export function visits(state:SaveState,events:EventBus,find:Places,sites:SiteDef[],terrain:Pick<Terrain,'sample'>&{places:Place[]},
  away:Record<string,number>={}) {
  const areas=visitAreas(find,sites,terrain.places)
  const waysides=sites.filter(site=>site.id.startsWith('wayside-')||site.id==='kuranes-manor')
  let inside:Area|undefined
  let flown:{frame:FrameId;point:Vector3}|undefined
  function enter(area:Area|undefined) {
    if(inside===area) return
    if(inside) events.emit('event',{site:inside.id,name:'leave'})
    inside=area
    if(!area) return
    const {id,scene}=area
    state.place=id
    events.emit('event',{site:id,name:'enter'})
    if (!state.visited.has(id)) {
      state.visited.add(id)
      if(scene) state.scenes.add(scene)
      events.emit('visit',{place:id,first:true})
    } else if (away[id]>=returnTicks) events.emit('event',{site:id,name:'return'})
    delete away[id]
  }
  function track(frame:FrameId,p:Vector3,ticks=1) {
    for(const {id,reach,point,frame:there} of areas) {
      if (away[id]>=returnTicks || !state.visited.has(id)) continue
      if (there!==frame || point.distanceToSquared(p)>(reach+600)**2) away[id]=(away[id]??0)+ticks
      else delete away[id]
    }
    // Carried to a place, the traveller is there until they set off.
    if(flown && (frame!==flown.frame || p.distanceToSquared(flown.point)>18**2)) flown=undefined
    if(flown) return
    let height:number|undefined
    const area=placeAt(areas,frame,p,()=>height??=terrain.sample(frame,p.x,p.z).height,inside)
    // A wayside has no name of its own and lets no other be given while one stands at it.
    const wayside=area!==inside && waysides.some(site=>{
      if(site.frame!==frame||Math.abs(p.y-site.origin[1])>25||
        Math.abs(p.x-site.origin[0])>60||Math.abs(p.z-site.origin[2])>60) return false
      const [x,,z]=frameToLocal(site,p.toArray())
      const [left,top,right,bottom]=site.terrain!.bounds
      return x>=left&&x<=right&&z>=top&&z<=bottom
    })
    enter(wayside ? undefined : area)
  }
  return Object.assign(track,{
    areas,
    // For a teleport: the place counts as reached, from above as well.
    arrive(id:string,frame:FrameId,point:Vector3) {
      flown={frame,point:point.clone()}
      enter(areas.find(area=>area.id===id))
    },
  })
}
