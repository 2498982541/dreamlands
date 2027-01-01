import { ready } from './capture.ts'
import { prepare } from './live.ts'
import { Controls,dt } from '../../../src/travel/simulation.ts'
import { embark,requireTravel } from './run.ts'

export async function border() {
  const { game,draw,graph,state } = window.dreamlands
  const { stream,sim,chase } = game!
  const { site,origin,stream:fixture } = stream.entries.find(e => e.site.id==='_fixture')!
  const c = new Controls()
  state.settings.travel.free = true
  sim.frame = 'surface'
  const {budget,queue,quality}=graph.gpu
  const radius=site.radius*12*quality.lodScale
  const lead=6+Math.min(14,budget/200e6)
  sim.position.copy(origin).z += radius+55*lead-35
  sim.position.y += 3
  sim.velocity.x = 55
  c.forward = 1
  let peak = 0, bytes = 0
  const frames: Promise<ImageBitmap>[] = []
  function account(uploaded:number) {
    bytes += uploaded
    peak = Math.max(peak,uploaded)
    requireTravel(uploaded<=2000000,'stream over budget')
  }
  function render() {
    chase.step(sim,false)
    account(draw(0).uploaded)
  }
  function take() {
    render()
    frames.push(createImageBitmap(graph.renderer.domElement))
  }
  await prepare()
  take()
  // Finish the first surface shader compilation before timing disk traffic.
  const gl=graph.renderer.getContext()
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
  requireTravel(fixture.state==='resident','tangential flight triggered prefetch')
  sim.velocity.set(0,0,-55)
  sim.position.z += 70
  for (let i=0; i<120; i++) void graph.gpu.queue.schedule(4,() => {})
  game!.prepare()
  requireTravel(!Boolean(fixture.pending),'tiny upload jobs inflated lead')
  render()
  sim.position.z -= 70
  game!.prepare()
  requireTravel(Boolean(fixture.pending),'approach missed')
  const deadline = performance.now()+60000
  async function tick() {
    requireTravel(performance.now()<deadline,'fixture load timeout '+fixture.state+' '+bytes+' B')
    await new Promise(resolve => setTimeout(resolve,1000*dt))
    if (!graph.gpu.queue.pendingCount) return
    // Time the same disk traffic and frame uploads on both approaches.
    // Rasterising intervening frames on SwiftShader measures software fill time.
    if (!contact.holds) {
      chase.step(sim,false)
      game!.advance(0)
      game!.prepare()
    }
    account(graph.gpu.queue.drain())
  }
  const contact = sim.world.contact
  while (sim.position.z>origin.z+site.radius+1) {
    sim.step(c)
    game!.prepare()
    if (fixture.pending) await tick()
  }
  requireTravel(contact.holds===0 && fixture.collisionReady && fixture.colliders.length,'late collision')
  requireTravel(bytes>=20000000,'incomplete disk test')
  const release = stream.residence.pin('_fixture')
  while (fixture.lod!==0) await tick()
  for (let t=0; t<50; t++) sim.step(c)
  take()
  sim.position.z = origin.z+1600
  // An inbound velocity would prefetch the fixture again during the eviction check.
  sim.velocity.z = 55
  // The cache only retires a distant site under pressure. Make this one
  // the sole eviction candidate after checking the pin.
  const pressure=queue.reserve('geometry',Math.ceil(budget*.86)-queue.memory.geometry)
  render()
  requireTravel(fixture.pinned && fixture.collisionReady,'evicted through pin')
  release()
  for (let i=0; i<stream.entries.length && fixture.collisionReady; i++) {
    queue.collect()
    game!.prepare()
  }
  pressure()
  take()
  requireTravel(!fixture.collisionReady && !fixture.colliders.length,'retained unpinned colliders')
  const normal = contact.holds, approachBytes = bytes

  // Starve I/O for the entire second approach. Oblique input must still slide.
  sim.position.copy(origin).z += site.radius+4
  sim.velocity.z = -55
  sim.position.x += 5
  game!.prepare()
  for (let t=0; t<30; t++) {
    sim.step(c)
    requireTravel(sim.position.distanceTo(origin)>=site.radius,'entered without collision')
  }
  requireTravel(contact.holds>0 && sim.position.x>origin.x+5 && sim.velocity.z===-55,'no slide')
  while (fixture.pending) await tick()
  render()
  for (let t=0; t<15; t++) sim.step(c)
  requireTravel(sim.position.distanceTo(origin)<site.radius,'still held after loading')
  // The 300 m lift in disk() only lasts for this page. Stop eight radii
  // from the original centre, with no velocity-dependent prefetch.
  sim.position.copy(origin).z += Math.sqrt((8*site.radius)**2-origin.y**2)
  sim.velocity.setScalar(0)
  // Avoid serialising the GPU and PNG encoder between the two disk reads.
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('bitmaprenderer')!
  const images = (await Promise.all(frames)).map(bitmap => {
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    context.transferFromImageBitmap(bitmap)
    return canvas.toDataURL().split(',')[1]
  })
  return { peak,images,bytes:approachBytes,normal,starved:contact.holds }
}

export async function saveJourney() {
  const { game,state,draw } = window.dreamlands
  const { sim,chase } = game!
  state.settings.travel.free = false
  sim.wake()
  const c = new Controls()
  // Waking waits for the gate to stream in, and only frames bring it.
  for (let i=0; sim.mode==='waking'; i++) {
    requireTravel(i<400,'Gate not ready')
    sim.step(c)
    if (!sim.world.residence.collisionReady('deeper-slumber')) await prepare()
  }
  const route = sim.world.routes.find(r => r.id==='night-gaunts')!
  embark(sim,route,false)
  await ready()
  for (let i=0; i<1200; i++) {
    sim.step(c)
    chase.step(sim,false)
  }
  draw(0)
  requireTravel(sim.frame==='underworld','save before hand-over')
  return { frame:sim.frame, position:sim.position.toArray(),travel:sim.snapshot() }
}
