import { PerspectiveCamera, Scene, Vector3 } from 'three'
import { DreamClock } from '../../../src/core/clock.ts'
import { localToFrame, relativeTo } from '../../../src/core/coordinates.ts'
import { EventBus } from '../../../src/core/events.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { configureCamera } from '../../../src/render/depth.ts'
import { frameGraph } from '../../../src/render/graph.ts'
import { createRenderer } from '../../../src/render/targets.ts'
import { setFrame } from '../../../src/render/uniforms.ts'
import { openSite, selectLod } from '../../../src/stream/site.ts'
import { createWorld } from '../../../src/terrain/index.ts'
import { site } from '../../../src/regions/celephais/site.ts'

const params=new URLSearchParams(location.search)
const view=site.views[Number(params.get('view'))]
// Free viewpoints in port metres: &eye=x,y,z&target=x,y,z&hour=h.
const metres=(name:string)=>params.get(name)?.split(',').map(Number) as Vec3|undefined
view.eye=metres('eye') ?? view.eye
view.target=metres('target') ?? view.target
const hour=Number(params.get('hour') ?? (view.name==='harbour-dusk'?17.94:15.2))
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
const stream=openSite(site.id,graph.gpu,events)
scene.add(stream.root)
stream.rebase(pos,1)
await stream.request(selectLod(eye.distanceTo(new Vector3(...site.origin)),site.radius,0,1))
if(params.has('hour')) stream.site.light={...stream.site.light,time:{mode:'clock'}}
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
  stream.rebase(pos,1)
  setFrame(graph.uniforms,camera,pos,clock.hours,stream.site.light)
  scene.updateMatrixWorld()
  const cpu={simulation:prepared-start,prepare:performance.now()-prepared}
  return {...graph.render(scene,camera,point),cpu}
}
graph.prime(draw)
Object.assign(window,{dreamlands:{scene,camera,graph,eye,draw,stream,viewpoint:()=>point,budget:draw()}})
graph.gpu.queue.controlled=true
window.__READY__=true
