import { Frustum, InstancedMesh, MathUtils, Matrix4, Mesh, PerspectiveCamera, Scene, Sphere, Vector3, type Object3D, type WebGLRenderer } from 'three'
import { startGame } from '../app/game.ts'
import { DreamClock } from '../core/clock.ts'
import { EventBus } from '../core/events.ts'
import { newGame } from '../core/save.ts'
import { quality } from '../core/quality.ts'
import { random } from '../core/random.ts'
import { planted } from '../flora/forest.ts'
import { configureCamera } from '../render/depth.ts'
import { life } from '../render/extensions/life.ts'
import { frameGraph } from '../render/graph.ts'
import { openMaterials } from '../render/materials.ts'
import { setFrame } from '../render/uniforms.ts'
import { sites, routes } from '../stream/registry.ts'
import { selectLod } from '../stream/site.ts'
import { action } from './action.ts'
import { track, type Shot } from './shots.ts'

/** One sample of the shutter, the pixel, the lens and the sun; all within [-.5,.5] or the unit disc. */
export interface Jitter { x:number; y:number; lensX:number; lensY:number; sunX:number; sunY:number }

export async function world(s:Shot,final:boolean,lod:number,renderer:WebGLRenderer) {
  Math.random=random('film/'+s.id)
  const w=innerWidth,h=innerHeight
  const tier=final ? {...quality.ultra,samples:0,moving:0,lodScale:lod,budget:7e9} : quality.ultra
  const graph=frameGraph(renderer,w,h,tier.samples,tier,final)
  const {gpu,uniforms:u}=graph, queue=gpu.queue
  Object.assign(life(gpu).cast,{people:s.people,animals:s.animals,extra:final})
  const cast=life(gpu).cast
  const path=track(s,sites), events=new EventBus(), clock=new DreamClock()
  const actor=s.traveller
  const origin=actor && 'passage' in actor ?
    Object.values(routes).find(route=>route.id===actor.passage)!.segments[actor.segment??0].entry.position :
    actor ? path.point(actor.at).toArray() : [0,0,0] as const
  const eye=path.camera(0,new Vector3(...origin),0).eye
  const state=newGame(path.frame,{position:eye.toArray(),forward:[0,0,-1],up:[0,1,0]})
  const scene=new Scene(), camera=new PerspectiveCamera(50,w/h)
  scene.matrixWorldAutoUpdate=false
  configureCamera(camera,renderer.capabilities.reversedDepthBuffer,eye.y)
  const pump=setInterval(()=>queue.drain(),4)
  const [game]=await Promise.all([startGame(state,scene,graph,camera,eye,events,null),graph.ready,openMaterials(gpu,0)])
  Object.assign(window,{dreamlands:{game,scene,camera,eye,graph,events,state,filmed:true}})
  const {stream,field,sim}=game
  const seek=await action(s,game,path)
  const halves=Math.ceil(s.seconds*2)
  const course=Array.from({length:halves+1},(_,i)=>i*s.seconds/halves)
  const places=course.map(t=>seek(t))
  const scale=tier.lodScale
  // Choose one level for the whole take. Keeping the cell selector anchored also
  // prevents repeated meshes replacing their geometry while passing the camera.
  const visible=stream.entries.flatMap(({site,stream,origin})=>{
    let distance=Infinity, closest:Vector3|undefined
    for (const p of places) if (p.frame===site.frame && p.eye.distanceTo(origin)<distance) {
      distance=p.eye.distanceTo(origin)
      closest=p.eye
    }
    stream.root.visible=false
    if (!closest || distance>=Math.min(site.radius*48,site.light.hazeDistance+site.radius,5000)) return []
    stream.root.visible=true
    const anchor=closest.toArray()
    stream.rebase(anchor,scale)
    if (distance<Math.max(180,Math.min(site.radius*12*scale,site.radius+3800,5000)) || stream.pinned)
      void stream.request(stream.pinned || distance<site.radius+160 ? 0 : selectLod(distance,site.radius,0,scale))
    return [{site,stream,origin,anchor}]
  })
  await Promise.all(stream.entries.flatMap(e=>[e.stream.pending,e.stream.overview]))

  const cues=(s.events??[]).slice().sort((a,b)=>a.at-b.at)
  const cats=cues.find(e=>e.site==='ulthar' && e.name==='roofs')
  const hour=s.hour??12
  const hours=(t:number)=>(s.day??0)*24+(typeof hour==='number' ? hour+t/120 :
    MathUtils.lerp(...hour,MathUtils.clamp(t/s.seconds,0,1)))
  let previous=-(s.elapsed??0), next=0
  // The world is stepped at the game's pace from before the take, never jumped.
  function advance(t:number) {
    do {
      const now=Math.max(previous,Math.min(t,previous+1/30))
      if (cats) cast.cats=now<cats.at ? 22*120+now : 23*120+now-cats.at
      clock.hours=hours(now)
      while (next<cues.length && cues[next].at<=now) events.emit('event',cues[next++])
      events.emit('tick',{seconds:now-previous,clock})
      previous=now
    } while (previous<t)
  }
  const right=new Vector3(), up=new Vector3(), forward=new Vector3()
  let aloof=false
  function prepare(t:number,jitter?:Jitter,moving=true) {
    const p=seek(t)
    state.frame=p.frame
    eye.copy(p.eye)
    camera.fov=p.fov
    camera.lookAt(p.target.sub(eye))
    camera.rotateX(p.tilt)
    camera.rotateZ(p.roll)
    configureCamera(camera,renderer.capabilities.reversedDepthBuffer,eye.y)
    camera.updateMatrixWorld()
    if (jitter) {
      right.setFromMatrixColumn(camera.matrixWorld,0)
      up.setFromMatrixColumn(camera.matrixWorld,1)
      camera.getWorldDirection(forward)
      const focus=(v:number | readonly [number,number,number])=>typeof v==='number' ? v :
        path.point(v).sub(eye).dot(forward)
      const near=focus(s.focus??p.target.dot(forward))
      const d=Math.max(camera.near,MathUtils.lerp(near,s.focusTo===undefined ? near : focus(s.focusTo),
        MathUtils.smoothstep(t/s.seconds,0,1)))
      const x=jitter.lensX*(s.aperture??0), y=jitter.lensY*(s.aperture??0)
      eye.addScaledVector(right,x).addScaledVector(up,y)
      const m=camera.projectionMatrix.elements
      m[8]+=-2*jitter.x/w-x*m[0]/d
      m[9]+=-2*jitter.y/h-y*m[5]/d
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    }
    const pos=eye.toArray()
    u.uWaveTime.value=sim.time
    let nearest=Infinity, near
    for (const item of visible) {
      const {site,stream,origin,anchor}=item
      stream.root.visible=site.frame===p.frame
      if (!stream.root.visible) continue
      stream.rebase(anchor,scale)
      stream.root.position.copy(origin).sub(eye)
      const distance=origin.distanceTo(eye)
      if (distance<nearest) { nearest=distance; near=site }
    }
    const land=field.update(p.frame,pos,eye)
    const site=near && near.zone===land.zone && nearest<near.radius ? near : land
    clock.hours=hours(t)
    if (moving) advance(t)
    setFrame(u,camera,pos,clock.hours,land.light)
    if (jitter && u.uDirect.value.r>0) {
      right.set(u.uSun.value.z,0,-u.uSun.value.x).normalize()
      up.crossVectors(u.uSun.value,right)
      // The sun is half a degree wide.
      u.uSun.value.addScaledVector(right,jitter.sunX*.0093).addScaledVector(up,jitter.sunY*.0093).normalize()
    }
    game.update(eye,u)
    // The game centres its shadows on the traveller; a camera far from them needs its own. The walk before
    // the take decides, for a change on the way would show.
    aloof||=u.uTraveller.value.distanceTo(eye)>40
    if (aloof) u.uTraveller.value.copy(eye)
    if (!actor) u.uDreamer.value.set(0,0,0,0)
    scene.updateMatrixWorld()
    renderer.info.reset()
    return {site,frame:p.frame,zone:land.zone,eye:pos}
  }
  async function draw(t:number,jitter?:Jitter,moving=true) {
    const view=prepare(t,jitter,moving)
    if (view.frame!=='threshold') {
      const drain=setInterval(()=>queue.drain(),0)
      try { await field.terrain.pages.move(view.frame,eye.x,eye.z) } finally { clearInterval(drain) }
    }
    const {uploaded}=graph.render(scene,camera,view)
    if (window.__ERROR__) throw Error(window.__ERROR__)
    return uploaded
  }
  // Moving people and ripples send a little every frame; what is still loading sends much or is not planted.
  async function settle(t:number,calm:number) {
    let since=performance.now()
    for (let quiet=0;quiet<3 || performance.now()-since<calm;) {
      const uploaded=await draw(t,undefined,false)
      if (planted(gpu) && uploaded<1e6 && !queue.pendingCount) quiet++
      else { quiet=0; since=performance.now() }
      await new Promise(requestAnimationFrame)
    }
  }
  // Everything the camera will pass is fetched, planted and compiled before the first picture.
  // The far end first, so that the take starts from a settled first view.
  // On the same walk every part of a place is asked which form it takes from each spot. A part that
  // changes with the distance keeps, for the whole take, what it is where the camera comes nearest.
  const parts=new Map<Object3D,{shown:boolean; near:number; best:boolean; changed:boolean; hidden:boolean}>()
  const ball=new Sphere(), frustum=new Frustum(), projection=new Matrix4()
  function survey() {
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
    for (const {stream} of visible) stream.root.traverse(o=>{
      if (o===stream.root || o.parent===stream.root) return
      let mesh:Object3D|undefined=o
      while (mesh && !(mesh instanceof Mesh)) mesh=mesh.children[0]
      if (!mesh) return
      const {geometry}=mesh as Mesh
      const bounds=mesh instanceof InstancedMesh && mesh.boundingSphere || (geometry.boundingSphere ?? (geometry.computeBoundingSphere(),geometry.boundingSphere!))
      ball.copy(bounds).applyMatrix4(mesh.matrixWorld)
      const near=Math.max(0,ball.center.length()-ball.radius), shown=o.visible, part=parts.get(o)
      // What is left out only because it lies behind the camera says nothing of its form.
      const hidden=!shown && frustum.intersectsSphere(ball)
      if (!part) parts.set(o,{shown,near,best:shown,changed:false,hidden})
      else {
        part.changed||=part.shown!==shown
        part.hidden||=hidden
        if (near<part.near) { part.near=near; part.best=shown }
      }
    })
  }
  for (const [i,t] of course.slice().reverse().entries()) {
    await settle(t,i ? 0 : 3000)
    if (!final) continue
    events.emit('tick',{seconds:0,clock})
    await draw(t,undefined,false)
    survey()
  }
  for (const [o,{changed,best,hidden}] of parts) if (changed && (best || hidden))
    Object.defineProperty(o,'visible',{get:()=>best,set() {},configurable:true})
  await settle(0,1000)
  // One unseen draw brings the world up to the take, so that the first picture is lit like the second.
  await draw(0)
  clearInterval(pump)
  // Whatever is still asked for during the take arrives before the next picture.
  async function sample(t:number,jitter?:Jitter) {
    await draw(t,jitter)
    while (queue.pendingCount) { queue.drain(); await new Promise(go=>setTimeout(go)) }
  }
  return {sample,graph,camera,eye,path}
}
