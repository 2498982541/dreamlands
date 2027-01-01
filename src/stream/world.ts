import { Vector3, type Scene } from 'three'
import type { EventBus } from '../core/events.ts'
import type { FrameId, Vec3 } from '../core/frames.ts'
import type { SiteDef } from '../core/site.ts'
import type { Resources } from '../render/resources.ts'
import { uploadLimit } from '../core/assets.ts'
import type { Residence } from '../core/routes.ts'
import type { Journey } from '../travel/journey.ts'
import { behind } from './behind.ts'
import { openSite, selectLod } from './site.ts'

export function openWorld(defs: SiteDef[],scene: Scene,gpu: Resources,events: EventBus) {
  const entries = defs.map(site => {
    const stream = openSite(site.id,gpu,events)
    scene.add(stream.root)
    return { site:stream.site,stream,origin:new Vector3(...site.origin),lead:6,near:false,support:false,seen:0,hidden:false }
  })
  // Contact's horizontal slide applies only in the site's vertical support volume.
  const solids = entries.map(e => ({ ...e.site,colliders:e.stream.colliders,
    get stream() { return e.support ? e.stream : undefined } }))
  const owners = new Map<string,typeof entries[number]>()
  for (const e of entries) {
    owners.set(e.site.id,e)
    for (const id of Object.keys(e.site.owns)) owners.set(id,e)
  }

  // Unbaked exits are real, resident pieces of the route scenery and its floor.
  const portals = new Map<string,{ pins:number }>()
  const residence: Residence = {
    gpu,
    pin(id) {
      const e = owners.get(id)
      if (e) {
        void e.stream.request(0)
        return e.stream.pin()
      }
      const portal = portals.get(id)!
      portal.pins++
      return () => { portal.pins-- }
    },
    collisionReady(id) {
      const e = owners.get(id)
      return e ? e.stream.collisionReady : portals.has(id)
    },
  }

  const ahead=new Vector3(), direction=new Vector3()
  function predict(j:Journey) {
    // The descent gives us the entire walk down the stairs to build the wood.
    const parts=j.route.segments
    const to=j.reverse ? -1 : 1
    const distance=j.distance+to*Math.max(6*Math.abs(j.speed),12)
    let i=j.index
    if(j.route.id==='threshold') i=parts.length-1
    else {
      while(i>0 && distance<parts[i].start) i--
      while(i+1<parts.length && distance>=parts[i+1].start) i++
    }
    const part=parts[i]
    part.at(Math.max(0,Math.min(distance-part.start,part.length)),ahead,direction)
    return part.frame
  }

  // What is hidden is looked at again in every frame, what is seen takes turns.
  const covered=behind((frame,x,z)=>gpu.ground.height(frame,x,z))
  let tick=0
  function update(frame: FrameId,feet: Vector3,velocity: Vector3,eye: Vec3,scale: number,destination?:string,journey?:Journey) {
    let nearest = Infinity, current: SiteDef | undefined
    const next=journey && predict(journey)
    const target=destination && owners.get(destination)
    let incoming=entries.some(e=>e.stream.pending && !e.near)
    const {queue,budget}=gpu
    const {geometry,textures,targets}=queue.memory
    const used=geometry+textures+targets+queue.pendingBytes
    // Geometry and texture arrays remain CPU-side. Leave room for the world
    // fields, the browser and temporary allocations during a crossing.
    let cpu=geometry+textures+queue.pendingBytes
    const delay = queue.pendingBytes/uploadLimit/60
    const lead=used<budget*.7 ? Math.min(14,budget/200e6) : 0
    let oldest:typeof entries[number]|undefined
    tick++
    for (const [i,e] of entries.entries()) {
      const {site,stream,origin}=e
      const x=origin.x-feet.x, y=origin.y-feet.y, z=origin.z-feet.z
      const d=site.frame===frame ? Math.sqrt(x*x+y*y+z*z) : Infinity
      const sight=site.frame===frame ? Math.hypot(eye[0]-origin.x,eye[1]-origin.y,eye[2]-origin.z) : Infinity
      if (sight<nearest) { nearest=sight; current=site }
      const r=site.radius
      e.support=Math.abs(y)<r+160
      const radius=Math.max(180,Math.min(r*12*scale,r+3800,5000))
      const closing=d ? Math.max(0,(velocity.x*x+velocity.y*y+velocity.z*z)/d) : 0
      const soon=site.frame===next ? origin.distanceTo(ahead) : Infinity
      const distance=Math.min(soon,d-closing*(e.lead+delay))
      const approaching=distance-closing*lead<radius
      const range=Math.min(r*48,site.light.hazeDistance+r,5000)
      e.near=sight<radius || d<r+160
      if (e.hidden || i%32===tick%32) {
        e.hidden=frame===site.frame && sight<range && !stream.pinned && !!stream.bulk && covered(frame,eye,stream.bulk)
      }
      stream.root.visible=sight<range && !e.hidden
      stream.rebase(eye,scale,sight<radius)
      if(distance<range && !stream.overview) stream.preview()
      const preload=stream.pinned || e===target
      cpu+=stream.collisionBytes
      if (preload || e.near) e.seen=tick
      if (preload || approaching || e.near) {
        const level=preload ? 0 : selectLod(distance,r,stream.lod ?? 3,scale)
        if (stream.state==='resident') {
          if(!preload && !e.near && incoming) continue
          incoming=true
          const before=performance.now()
          void stream.request(level).then(()=>{
            if (stream.collisionReady) e.lead=Math.max(e.lead,(performance.now()-before)*.002)
          })
        } else if (stream.lod!==level && stream.state==='active') void stream.request(level)
      } else if (stream.state==='active' && (!oldest || e.seen<oldest.seen)) oldest=e
    }
    // Wait for deferred VAO releases before charging a second eviction.
    if (!queue.retiring && (used>budget*.85 || cpu>1.25e9)) oldest?.stream.unload()
    return current
  }

  return {
    entries,solids,residence,update,
    portal(id: string) { portals.set(id,{ pins:0 }) },
    ready() { return Promise.all(entries.filter(e=>e.near || e.stream.pinned).map(e=>e.stream.pending)) },
    async dispose() {
      await Promise.all(entries.map(async ({ stream }) => {
        stream.unload()
        await Promise.all([stream.pending,stream.overview])
        stream.dispose()
      }))
    },
  }
}
