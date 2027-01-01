import { Vector3 } from 'three'
import type { FrameId, Vec3 } from '../../../src/core/frames.ts'
import { stableId } from '../../../src/core/random.ts'
import { levels } from '../../../src/terrain/clipmap.ts'
import { docks } from '../../../src/terrain/decks.ts'
import { flat } from '../../../src/terrain/index.ts'
import { Contact } from '../../../src/travel/collision.ts'
import { Controls, Simulation, type World } from '../../../src/travel/simulation.ts'
import { ready } from './capture.ts'
import { prepare } from './live.ts'
import { embark, requireTravel } from './run.ts'

function approaches(world:World) {
  const { settings } = window.dreamlands.game!.sim
  const terrain = world.contact.terrain
  const c = new Controls()
  function walk(id:string,frame:FrameId,start:Vector3,dx:number,dz:number,reach:number,ground=terrain) {
    const contact=new Contact(ground,[])
    const sim = new Simulation({...world,contact},settings,frame,start.toArray())
    c.right = dx
    c.forward = -dz
    const p = sim.position
    for (let i=0; i<780; i++) {
      sim.step(c)
      requireTravel(sim.mode==='walk' && sim.frame===frame && !sim.fade,'interrupted '+id+' '+p.toArray())
      if ((p.x-start.x)*dx+(p.z-start.z)*dz>=reach) return true
    }
    requireTravel(!contact.enclosed(frame,p,false,true),'trapped beside '+id)
    return false
  }
  const {terrain:{places},stream} = window.dreamlands.game!
  const owners = stream.entries.flatMap(e => Object.keys(e.site.owns))
  requireTravel(new Set([...places.map(p=>p.id),...owners]).size===129,'incomplete place inventory')
  let passed = 0, beside = 0, offshore = 0
  for (const { id,frame,position:[x,y,z] } of places) for (let i=0; i<8; i++) {
    const a = i*Math.PI/4, dx = Math.sin(a), dz = Math.cos(a), d = frame==='threshold' ? 2 : 14
    const p = new Vector3(x-dx*d,y,z-dz*d)
    const g = world.contact.ground(frame,p)
    const deep = (terrain.water(frame,p.x,p.z)?.depth ?? 0)>1.15
    const reach = d+Math.min(d,5)
    if (!deep && g.hasGround && Math.abs(g.height-y)<200) {
      p.y = g.height
      if (walk(id,frame,p,dx,dz,reach)) { passed++; continue }
      beside++
    } else offshore++
    // Where the terrain itself blocks walking, independently require passage
    // through the same marker on level footing, including undersea and void sites.
    const height=frame==='surface' || frame==='sunset' ? Math.max(240,y) : y
    const level={ ...flat,sample:() => ({ ...flat.sample(frame,x,z),height }) }
    requireTravel(walk(id,frame,p.setY(height),dx,dz,reach,level),'blocked '+id+' from '+i)
  }
  for (const start of [world.find('enchanted-wood'),world.find('dylath-leen')]) {
    requireTravel(walk('west','surface',new Vector3(...start),-1,0,36),'blocked going west from '+start)
  }
  return { passed,beside,offshore }
}

export async function arrivals() {
  const { game,graph,draw } = window.dreamlands
  const { sim,chase } = game!
  const { find,routes } = sim.world
  for (let scene=1;scene<=22;scene++) window.dreamlands.state.scenes.add(scene)
  const walks = approaches(sim.world)
  const { renderer,buffers } = graph
  const gl = renderer.getContext() as WebGL2RenderingContext
  const { width,height } = buffers.visibility
  const pixels = new Uint32Array(width*height*4)
  const ground = new Set(['approach','quays','ocean','oil','pools','rivers',
    ...Array.from({length:levels},(_,i) => 'clipmap/'+i)].map(name => stableId('world/'+name)))
  for (const floor of ['west-quay','sky-quay','lower-landing','upper-landing','marble-stair'])
    ground.add(stableId('serannian/'+floor))
  ground.add(stableId('deeper-slumber/terrace'))
  ground.add(stableId('sunset-city/floor-marble'))
  ground.add(stableId('pnath/bone-floor'))
  const dome=stableId('traveller/firmament')
  const views:Record<string,number[]> = {}
  function view(name:string,frame:FrameId,position:Vec3,yaw:number) {
    sim.frame = frame
    sim.position.set(...position)
    sim.yaw = yaw
    sim.facing = sim.vehicle?.yaw ?? yaw
    sim.mode = sim.vehicle?.mode ?? 'walk'
    game!.reset()
    for (let i=0; i<210; i++) chase.step(sim,false)
    draw(0)
    renderer.setRenderTarget(buffers.visibility)
    gl.readBuffer(gl.COLOR_ATTACHMENT0)
    gl.readPixels(0,0,width,height,gl.RGBA_INTEGER,gl.UNSIGNED_INT,pixels)
    renderer.setRenderTarget(null)
    const counts = [0,0,0]
    const surface = name==='sunken-city' ? stableId('world/ocean') : 0
    for (let i=0; i<pixels.length; i+=4) {
      const id = pixels[i]
      counts[id===surface || id===dome ? 0 : ground.has(id) ? 1 : 2]++
    }
    const [sky,floor,subject]=counts
    // These end in caverns, with rock or darkness overhead and no sky: the foot of the rope in the Vale of
    // Pnath, the vaults of Zin under the well, the covered way at the foot of the stair from Sarkomand.
    requireTravel(!gl.getError() && subject>0 && (floor>0 || frame==='void') && (sky>0 || ['ladder-reverse','leng-well','sarkomand'].includes(name)),
      'missing sky, ground or subject '+name+' '+counts)
    views[name] = counts
  }
  sim.frame='threshold'
  sim.position.set(...find('deeper-slumber'))
  await prepare(['deeper-slumber'])
  view('gate','threshold',find('deeper-slumber'),Math.PI)
  view('ulthar','surface',find('ulthar'),0)
  view('ulthar-bridge','surface',[-1407.2,51.1,3485.6],8/3)
  const c=new Controls()
  async function settle() {
    for (let i=0;sim.mode==='waking';i++) {
      requireTravel(i<185,'Gate not ready')
      sim.step(c)
      // The night holds until the gate has streamed in, and only frames bring it.
      if (!sim.world.residence.collisionReady('deeper-slumber')) await prepare()
    }
  }
  for (const route of routes) for (const reverse of route.reversible ? [false,true] : [false]) {
    sim.wake()
    await settle()
    if (route.from.site==='celephais' && !reverse) {
      sim.frame='surface'
      sim.position.set(...docks.get('celephais')!.home.shore)
      await prepare(['celephais','celephais-quays'])
    }
    embark(sim,route,reverse)
    await ready()
    c.forward=1
    for (let i=0; sim.journey && i<160000; i++) sim.step(c)
    c.forward=0
    requireTravel(!sim.journey,'arrival timeout '+route.id)
    await settle()
    // The stepped journey skipped every frame between pinning the collider and attaching the town.
    if (route.id==='celephais-serannian') await prepare([reverse ? 'celephais' : 'serannian'])
    if (route.id==='leap') await prepare(['sunset-city'])
    view(route.id+(reverse ? '-reverse' : ''),sim.frame,sim.position.toArray(),sim.yaw)
  }
  for (const dock of docks.values()) {
    const v = sim.vehicles.find(v => v.home===dock.id && v.mode==='aboard')!
    sim.vehicle=v
    view('crew-'+dock.id,'surface',dock.point(0,0,v.seat),0)
  }
  return { walks,views }
}
