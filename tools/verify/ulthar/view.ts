import { PerspectiveCamera, Scene, Vector3 } from 'three'
import { DreamClock } from '../../../src/core/clock.ts'
import { localToFrame, relativeTo } from '../../../src/core/coordinates.ts'
import { EventBus } from '../../../src/core/events.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { configureCamera } from '../../../src/render/depth.ts'
import { frameGraph } from '../../../src/render/graph.ts'
import { createRenderer } from '../../../src/render/targets.ts'
import { setFrame } from '../../../src/render/uniforms.ts'
import { sites } from '../../../src/stream/registry.ts'
import { openSite, selectLod } from '../../../src/stream/site.ts'
import { createWorld } from '../../../src/terrain/index.ts'
import { site } from '../../../src/regions/ulthar/site.ts'

const params=new URLSearchParams(location.search)
const view=site.views[Number(params.get('view'))]
view.fov=Number(params.get('fov') ?? view.fov)
// Free viewpoints in town metres: &eye=x,y,z&target=x,y,z&hour=h.
const metres=(name:string)=>params.get(name)?.split(',').map(Number) as Vec3|undefined
view.eye=metres('eye') ?? view.eye
view.target=metres('target') ?? view.target
const hour=Number(params.get('hour') ?? (view.name==='inn-balcony-dusk'?17.97:15))
const width=Number(params.get('w')), height=Number(params.get('h'))
const pos=localToFrame(site,view.eye)
const eye=new Vector3(...pos)
const scene=new Scene()
scene.matrixWorldAutoUpdate=false
const renderer=createRenderer(document.querySelector('canvas')!)
const graph=frameGraph(renderer,width,height,4)
const camera=new PerspectiveCamera(view.fov,width/height)
camera.lookAt(...relativeTo(localToFrame(site,view.target),pos))
configureCamera(camera,renderer.capabilities.reversedDepthBuffer,eye.y)
camera.updateMatrixWorld()

let loading=true
function pump() {
  if(!loading) return
  graph.gpu.queue.drain()
  requestAnimationFrame(pump)
}
pump()
const world=await createWorld(graph,scene,pos,site.frame)
const events=new EventBus()
// The town, and the farms beside it.
const streams=await Promise.all(Object.keys(sites).filter(id=>id.startsWith('ulthar')).map(async id=>{
  const s=openSite(id,graph.gpu,events)
  scene.add(s.root)
  s.rebase(pos,1)
  await s.request(selectLod(eye.distanceTo(new Vector3(...s.site.origin)),s.site.radius,0,1))
  return s
}))
const stream=streams.find(s=>s.id==='ulthar')!
const clock=new DreamClock(hour)
const point={site:stream.site,frame:site.frame,zone:site.zone,eye:pos}
const tick={clock,seconds:0}
loading=false
function draw() {
  const start=performance.now()
  renderer.info.reset()
  events.emit('tick',tick)
  const prepared=performance.now()
  world.update(pos,site.frame)
  for(const s of streams) s.rebase(pos,1)
  setFrame(graph.uniforms,camera,pos,clock.hours,stream.site.light)
  scene.updateMatrixWorld()
  const cpu={simulation:prepared-start,prepare:performance.now()-prepared}
  return {...graph.render(scene,camera,point),cpu}
}
graph.prime(draw)
Object.assign(window,{dreamlands:{scene,camera,graph,eye,draw,stream,viewpoint:()=>point,budget:draw()}})
graph.gpu.queue.controlled=true
window.__READY__=true
