import { PerspectiveCamera, Scene, Vector3 } from 'three'
import { checkGraphics, measure, recording, rendererName } from './app/benchmark.ts'
import { pace } from './app/pace.ts'
import { automatic } from './app/quality.ts'
import { createInterface } from './ui/index.ts'
import { gate, startGame, traveller } from './app/game.ts'
import { DreamClock } from './core/clock.ts'
import { localToFrame, relativeTo } from './core/coordinates.ts'
import { EventBus } from './core/events.ts'
import { frames, type FrameId, type Pose } from './core/frames.ts'
import { input } from './core/input.ts'
import { capacity, drawingCard, profile, quality, tiers, type Tier } from './core/quality.ts'
import { fresh, leaveStory, load, newGame, save as keep, telling } from './core/save.ts'
import { prologue, story } from './story/index.ts'
import { planted } from './flora/forest.ts'
import { configureCamera } from './render/depth.ts'
import { lowMaterialMip, openMaterials } from './render/materials.ts'
import { frameGraph } from './render/graph.ts'
import { createRenderer } from './render/targets.ts'
import { setFrame } from './render/uniforms.ts'
import { Player, type Recording } from './travel/benchmark.ts'
import { sites } from './stream/registry.ts'
import { openSite, selectLod } from './stream/site.ts'
import { arrival, type Name } from './sky-events/programme.ts'

const detection=window.desktop?.adapters()
const params = new URLSearchParams(location.search)
const shot = params.has('shot')
const playing = !shot && !params.has('fly')
const measuring = playing && params.has('benchmark')
const site = playing ? traveller : sites[params.get('shot') ?? '_fixture']
const view = site.views[Number(params.get('view') ?? 0)]
function pixels() {
  return {
    width:measuring ? 2560 : Number(params.get('w') ?? Math.round(innerWidth*devicePixelRatio)),
    height:measuring ? 1440 : Number(params.get('h') ?? Math.round(innerHeight*devicePixelRatio)),
  }
}
let {width,height}=pixels()
const canvas = document.querySelector('canvas')!
const overlay = document.querySelector('output')!
const scene = new Scene()
scene.matrixWorldAutoUpdate = false
const camera = new PerspectiveCamera(playing ? 50 : view.fov, width/height)
const position = playing ? gate : localToFrame(site, view.eye)
const forward = playing ? new Vector3(0,0,1) : new Vector3(...relativeTo(localToFrame(site, view.target), position)).normalize()
const initial: Pose = { position, forward: forward.toArray(), up: [0,1,0] }
if (window.desktop || measuring) checkGraphics(canvas)
const path = measuring ? await recording() : playing && window.__BENCHMARK__
// ?sky=<name> stands the traveller under one of the rare things of the sky and leaves the saved game alone.
const jump = playing && !path && params.has('sky') ? arrival(params.get('sky') as Name) : undefined
const save = jump ? () => {} : keep
const opening = telling && playing && !path && !jump ? prologue(load()) : undefined
const state = opening ? opening.state : path ? newGame(path.start.frame,{ ...initial,position:path.start.position }) :
  jump ? newGame('surface',jump.pose) : (!shot && load()) || fresh(newGame(playing ? 'threshold' : site.frame,initial))
if (jump) state.hours = jump.hours
if (path) {
  state.settings = structuredClone(path.settings)
  state.hours = path.start.hours
  if (measuring) {
    state.settings.quality='auto'
    state.graphics=load()?.graphics
  }
}
const zh = state.settings.language === 'zh'
document.documentElement.lang = state.settings.language
document.title = zh ? '幻梦境' : 'Dreamlands'
const clock = new DreamClock(state.hours)
const events = new EventBus()
const renderer = createRenderer(canvas)
const interactive = playing && !path
const interfaceReady = interactive || measuring ? createInterface(events,clock,state) : undefined
const gl=renderer.getContext() as WebGL2RenderingContext
const adapters=await detection ?? []
const card=drawingCard(rendererName(gl),adapters)
const requested=params.get('tier') as Tier
const forced=tiers.includes(requested) ? requested : !playing ? 'high' : undefined
const check=params.has('w') && !measuring && !params.has('tier')
if (playing) state.graphics=profile(card,width,height,state.graphics)
const choice=()=>forced ?? (state.settings.quality!=='auto' ? state.settings.quality : check ? 'high' : state.graphics!.tier)
let tier=quality[choice()]
const graph = frameGraph(renderer, width, height, tier.samples, tier)
const auto=playing && !forced && !check ? automatic(state,card,graph,apply) : undefined
const budgetBytes=capacity(card.bytes).budget
function apply() {
  const next=quality[choice()]
  graph.gpu.budget=!auto ? next.budget : state.settings.quality==='auto' ? budgetBytes : Math.min(budgetBytes,next.budget)
  if (tier===next && width===canvas.width && height===canvas.height) return
  tier=next
  camera.aspect=width/height
  graph.setSize(width,height,tier)
}
apply()
if (interactive && auto) canvas.addEventListener('webglcontextlost',()=>{
  auto.lost()
  state.hours=clock.hours
  if (window.__READY__) window.dreamlands.game!.snapshot()
  save(state)
  location.reload()
},{once:true})
const uploads = graph.gpu.queue
const keys = playing ? undefined : input(canvas)
const eye = new Vector3(...state.pose.position)
camera.rotation.order = 'YXZ'
camera.up.set(...state.pose.up)
camera.lookAt(...state.pose.forward)
configureCamera(camera, renderer.capabilities.reversedDepthBuffer, eye.y)

const startupUploads: number[] = []
async function start() {
  const stream = openSite(site.id,graph.gpu,events)
  scene.add(stream.root)
  stream.rebase(position,tier.lodScale)
  await stream.request(selectLod(eye.distanceTo(new Vector3(...site.origin)), site.radius, 0, tier.lodScale))
  return stream
}

let starting = true
function pump() {
  if (!starting) return
  renderer.info.reset()
  const bytes = uploads.drain()
  if (bytes) startupUploads.push(bytes)
  requestAnimationFrame(pump)
}
pump()
const materialReady = openMaterials(graph.gpu,tier===quality.low ? lowMaterialMip : 0)
const game = playing ? await startGame(state,scene,graph,camera,eye,events,params.get('fixture'),interactive ? interfaceReady : undefined) : undefined
const ui = interactive ? await interfaceReady : undefined
if (measuring) (await interfaceReady!).dispose()
const signal = game?.signal
if (!shot && !path) {
  let timer=0
  function resize() {
    clearTimeout(timer)
    timer=window.setTimeout(async ()=>{
      const size=pixels()
      // A minimised window on Windows is 0 × 0.
      if (!size.width || !size.height || size.width===width && size.height===height) return
      const fade=ui?.playing && canvas.animate({opacity:[1,0]},{duration:120,fill:'forwards'})
      if (fade) await fade.finished
      width=size.width
      height=size.height
      auto?.resize(width,height)
      apply()
      if (auto && state.settings.quality==='auto') auto.calibrate(()=>draw(0))
      if (fade) {
        fade.reverse()
        fade.onfinish=()=>fade.cancel()
      }
    },180)
  }
  window.addEventListener('resize',resize,{signal})
  function trackDisplay() {
    resize()
    matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change',trackDisplay,{once:true,signal})
  }
  trackDisplay()
  function persist() {
    if (ui && !ui.started) return
    state.hours = clock.hours
    if (game) game.snapshot()
    else state.pose = { position: eye.toArray(), forward: camera.getWorldDirection(forward).toArray(), up: camera.up.toArray() }
    save(state)
  }
  window.addEventListener('pagehide',persist,{signal})
}
const stream = game ? (game.stream.entries.find(e=>e.site.id===params.get('fixture')) ?? game.stream.entries[0]).stream : await start()
if (path && game) {
  const player = new Player(path)
  player.start(game.sim)
  game.benchmark.player = player
  game.chase.step(game.sim,false)
}
if (ui && game) {
  const off = events.on('event',e => {
    if (e.site!=='ui') return
    if (e.name==='wake') game.sim.wake()
    if (e.name==='settings') {
      apply()
      if (auto && state.settings.quality==='auto') auto.calibrate(()=>draw(0))
    }
    game.snapshot()
    if (e.name==='quit') {
      save(state)
      leaveStory()
      if (window.desktop) window.desktop.quit()
      else location.reload()
    }
  })
  game.signal.addEventListener('abort',off)
}
const tale = opening && ui && game ? story(opening,game,ui,state,clock,events,() => arrived()) : undefined
if (tale) ui!.narrate(tale)
const origin = new Vector3(...site.origin)
const delta = new Vector3()
const pos: [number,number,number] = [0,0,0]
const point = { site:stream.site, frame:state.frame,zone:site.zone,eye:pos }
const zones = new Map((Object.keys(frames) as FrameId[]).map(id => [id,Object.entries(frames[id].zones)]))
const tick = { seconds:0,clock }
await Promise.all([materialReady,graph.ready])
starting = false

function fly(seconds: number) {
  const input = keys!
  const [dx,dy] = input.look()
  camera.rotation.y -= dx*.003
  camera.rotation.x = Math.max(-1.56, Math.min(1.56, camera.rotation.x - dy*.003))
  delta.set(input.axis('KeyD','KeyA'), 0, input.axis('KeyS','KeyW')).applyQuaternion(camera.quaternion)
  delta.y += input.axis('KeyE','KeyQ')
  eye.addScaledVector(delta.normalize(), seconds * (input.keys.has('ShiftLeft') ? 55 : 6.5))
}

function viewpoint() {
  eye.toArray(pos)
  point.frame = state.frame
  const list = zones.get(state.frame)!
  point.zone = point.site.zone
  if (game) return point
  for (let i=0; i<list.length; i++) {
    const [name,[lo,hi]] = list[i]
    if (eye.y>=lo && eye.y<hi) { point.zone = name; break }
  }
  return point
}

// Behind a closed fade the traveller may be set down far away. The world waits there for its trees.
let held = 0, quiet = 0
const from = new Vector3()
const arrived = () => planted(graph.gpu) && !game!.stream.entries.some(e => e.near && e.stream.pending)

function advance(seconds: number) {
  const { sim } = game!
  from.copy(sim.position)
  tale?.frame()
  const shown = game!.advance(ui && !ui.playing || held || tale?.still ? 0 : seconds)
  if (!held && !tale?.still && sim.fade > .8 && from.distanceToSquared(sim.position) > 40**2) {
    held = performance.now() + 10_000
    quiet = 0
    game!.reset()
  }
  return shown
}

function draw(seconds: number) {
  renderer.info.reset()
  const before = performance.now()
  if (game) seconds = advance(seconds)
  else if (!shot) fly(seconds)
  clock.step(seconds)
  tick.seconds = seconds
  events.emit('tick',tick)
  const simulation = performance.now() - before
  eye.toArray(pos)
  if (game) point.site = game.prepare()
  else {
    const level = selectLod(eye.distanceTo(origin),site.radius,stream.lod!,tier.lodScale)
    void stream.request(level)
    stream.rebase(pos,tier.lodScale)
  }
  configureCamera(camera, renderer.capabilities.reversedDepthBuffer, eye.y)
  setFrame(graph.uniforms, camera, pos, clock.hours, game ? game.light : point.site.light)
  game?.update(eye,graph.uniforms)
  scene.updateMatrixWorld()
  camera.updateMatrixWorld()
  const prepare = performance.now() - before - simulation
  const frame = graph.render(scene,camera,viewpoint())
  const presented = performance.now()
  if (held) {
    quiet = arrived() ? quiet+1 : 0
    if (quiet === 3 || performance.now() > held) held = 0
  }
  if (ui) ui.frame(game!.player!(point),(game!.sim.dark ? -1 : 1) * (held ? 1 : game!.sim.fade),game!.sim.breakProgress)
  return { ...frame, cpu: { simulation, prepare:prepare+(performance.now()-presented) } }
}

// On a cold mobile GPU, the command processor takes several submissions to
// leave its idle clock. Bound the work and fence only the completed scene.
if (shot) graph.prime(()=>draw(0))
// The curtain: the first frames ask for the near trees, and until those are in they would be drawn as far ones.
if (playing) document.body.style.visibility = 'hidden'
let budget=draw(0)
if (!playing) graph.gpu.retain(scene)
if (playing) {
  const start=performance.now()
  const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)!
  gl.flush()
  while(gl.getSyncParameter(sync,gl.SYNC_STATUS)!==gl.SIGNALED) await new Promise(requestAnimationFrame)
  gl.deleteSync(sync)
  for(let i=0;i<7 && performance.now()-start<600;i++) budget=draw(0)
  for(let still=0; still<3 && performance.now()-start<10_000; still=planted(graph.gpu) ? still+1 : 0) {
    await new Promise(requestAnimationFrame)
    budget=draw(0)
  }
  document.body.style.visibility=''
}
uploads.controlled = true
if (auto && state.settings.quality==='auto') {
  // Give ANGLE and the GPU a few presentations to leave idle clocks.
  // On a cold launch the first fence alone can exhaust the warm-up above.
  if (state.graphics!.median===undefined && state.graphics!.tier!=='low') {
    const deadline=performance.now()+360
    for (let i=0;i<24 && performance.now()<deadline;i++) {
      await new Promise(requestAnimationFrame)
      budget=draw(0)
    }
  }
  auto.calibrate(()=>{budget=draw(0)})
  if (ui?.started) save(state)
}
const ready = { adapters, card, game, ui, graph, viewpoint, scene, camera, eye, stream, startupUploads, budget, state, events, draw }
declare global {
  interface Window { dreamlands: typeof ready; __READY__: boolean; __BENCHMARK__?: Recording; __FLIGHT__?: Awaited<ReturnType<typeof measure>> }
}
window.dreamlands = ready
// Restore the frozen city and its colliders before the first simulation step.
if (state.ice) events.emit('tick',tick)
window.__READY__ = true

if (measuring) {
  window.__FLIGHT__ = await measure(game!,gl,clock,draw,()=>({adapters,card,tier:choice(),peak:uploads.peak,internal:graph.uniforms.uResolution.value.toArray()}))
} else if (!shot) {
  overlay.hidden = playing
  let previous = performance.now()
  const even = pace()
  document.addEventListener('visibilitychange',() => {
    previous = 0
    game?.reset()
  },{ signal })
  function loop(now: number) {
    if (game?.disposed) return
    if (document.hidden) { requestAnimationFrame(loop); return }
    const interval=previous ? now-previous : 0, step=even(interval)
    if (ui?.playing && state.settings.quality==='auto') auto?.begin(now)
    const frame = draw(step/1000)
    if (auto && ui && game) {
      const covered=!ui.playing || held!==0 || !!tale?.busy || game.sim.dark && game.sim.fade===1
      // The median of intervals that alternate would be the longer one.
      auto.tick(now,step,covered,frame.cpu.simulation+frame.cpu.prepare+frame.renderMs)
    }
    previous = now
    if (!playing) {
      const { calls, triangles, memory, uploaded } = frame
      const mb = (memory.geometry + memory.textures + memory.targets) / 1e6
      overlay.textContent = zh
        ? `绘制 ${calls}/800 · 三角形 ${triangles} · 显存 ${mb.toFixed(1)} MB · 上传 ${uploaded/1000} kB`
        : `${calls}/800 calls · ${triangles} triangles · ${mb.toFixed(1)} MB GPU · ${uploaded/1000} kB upload`
    }
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
