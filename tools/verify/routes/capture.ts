import { stableId } from '../../../src/core/random.ts'
import { prepare } from './live.ts'
import { names } from '../../../src/regions/celephais/plan.ts'
import { docks } from '../../../src/terrain/decks.ts'
import { Controls } from '../../../src/travel/simulation.ts'
import { connections, endpoints } from './inventory.ts'
import { cross, embark, requireTravel } from './run.ts'

export async function ready() {
  const { game,graph } = window.dreamlands
  const { sim } = game!
  const deadline = performance.now()+90000
  const c = new Controls()
  while (sim.authority==='waiting') {
    requireTravel(performance.now()<deadline,sim.journey!.route.id+' readiness timeout')
    // Pump pinned endpoints at frame cadence before the first captured pose.
    await new Promise(requestAnimationFrame)
    game!.prepare()
    requireTravel(graph.gpu.queue.drain()<=2000000,'readiness upload budget')
    sim.step(c)
  }
}

export async function capture(id: string,reverse: boolean) {
  const { game,graph,draw,state } = window.dreamlands
  const { sim,chase } = game!
  const r = sim.world.routes.find(r => r.id===id)!
  const c = connections[id]
  endpoints(r,sim.world.find,sim.world.contact.terrain)
  state.settings.travel.free = false
  game!.reset()
  const idle=new Controls()
  sim.wake()
  while(sim.mode==='waking') sim.step(idle)
  sim.pitch=0
  if (r.from.site==='celephais' && !reverse) {
    sim.frame='surface'
    sim.position.set(...docks.get(r.from.site)!.home.shore)
    await prepare(names)
  }
  embark(sim,r,reverse)
  await ready()
  // The crossing is stepped without a pause, in which no pinned place could finish attaching.
  await prepare()
  if (id==='kadath') {
    // A direct spawn skips the surface frames that stream the travelling mount.
    draw(0)
    const deadline=performance.now()+90000
    // The birds of the road of Leng have the same name and are there sooner.
    const mounts=()=>{ let found=false; window.dreamlands.scene.traverse(o=>{ found||=o.name==='shantak' && o.parent!.parent!.name!=='road-heights' }); return found }
    while(!mounts()) {
      requireTravel(performance.now()<deadline,'shantak readiness timeout')
      await new Promise(requestAnimationFrame)
      requireTravel(graph.gpu.queue.drain()<=2000000,'mount upload budget')
    }
  }
  const shots: { frame:string; metres:number; triangles:number; calls:number; png:string }[] = []
  const seen = new Set<string>()
  const { renderer,buffers } = graph
  const gl = renderer.getContext() as WebGL2RenderingContext
  const { width,height } = buffers.visibility
  const pixels = new Uint32Array(width*height*4)
  // Alpha-blended clouds intentionally leave no opaque visibility ID. Check
  // their actual contribution to the same fixed pose in the colour buffer.
  function cloudPixels() {
    const {scene,camera,viewpoint}=window.dreamlands
    // They are a pass over the finished picture, see render/clouds/sea.ts.
    const sea=graph.passes.find(p=>Reflect.get(p,'name')==='rose-clouds')!, {render}=sea
    const colour=()=>{
      const data=new Uint8Array(width*height*4)
      gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,data)
      return new Uint32Array(data.buffer)
    }
    const before=colour()
    sea.render=()=>{}
    graph.render(scene,camera,viewpoint())
    const clear=colour()
    sea.render=render
    graph.render(scene,camera,viewpoint())
    const after=colour()
    let count=0
    for(let i=0;i<before.length;i++) if(before[i]===after[i] && before[i]!==clear[i]) count++
    return count
  }
  const result = cross(sim,false,() => chase.step(sim,false),metres => {
    const { calls,triangles,uploaded } = draw(0)
    requireTravel(triangles>0 && triangles<=2500000 && calls<=800 && uploaded<=2000000,id+' render budget '+JSON.stringify({metres,calls,triangles,uploaded}))
    renderer.setRenderTarget(buffers.visibility)
    gl.readBuffer(gl.COLOR_ATTACHMENT0)
    gl.readPixels(0,0,width,height,gl.RGBA_INTEGER,gl.UNSIGNED_INT,pixels)
    renderer.setRenderTarget(null)
    if (id==='night-gaunts' && sim.journey!.progress<.96) {
      const gaunt = stableId('traveller/night-gaunt'), robe = stableId('traveller/dreamer')
      let grip = 0, hem = 0
      for (let i=0; i<pixels.length; i+=4) {
        const y = Math.floor(i/(4*width))
        if (pixels[i]===gaunt) grip = Math.max(grip,y)
        if (pixels[i]===robe) hem = Math.max(hem,y)
      }
      requireTravel(hem>0 && grip>hem+height*.16,'gaunt lost its grip')
    }
    for (const name of c.enclosure) {
      const object = stableId(name.includes('/') ? name : 'traveller/'+name)
      let coverage = 0
      for (let i=0; i<pixels.length; i+=4) if (pixels[i]===object) coverage++
      if (name==='rose-clouds' && !seen.has(name) && sim.position.y>1000) coverage=cloudPixels()
      if (coverage>=5) seen.add(name)
      if (name==='sun-barge' || name==='black-galley') requireTravel(coverage>width*height*.01,id+' lost galley at '+metres)
      if (name==='dreamer') requireTravel(coverage>=5,id+' lost rider at '+metres)
    }
    shots.push({ frame:sim.frame,metres,triangles,calls,png:graph.renderer.domElement.toDataURL().split(',')[1] })
  })
  const {frame} = sim
  const input = new Controls()
  for (let i=0; i<60; i++) {
    sim.step(input)
    requireTravel(sim.frame===frame && sim.authority==='player',id+' unsafe landing')
  }
  return { shots,result,missing:c.enclosure.filter(name => !seen.has(name)) }
}
