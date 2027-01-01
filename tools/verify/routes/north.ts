import { crest } from '../../../src/terrain/crest.ts'
import { Controls,dt } from '../../../src/travel/simulation.ts'
import { requireTravel } from './run.ts'

export function north() {
  const { game,state,draw,graph } = window.dreamlands
  const { sim,chase,terrain } = game!
  const gl = graph.renderer.getContext()
  const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight
  const pixels = () => {
    draw(0)
    const data = new Uint8Array(w*h*4)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
    return data
  }
  const c = new Controls(), p = sim.position, last = p.clone()
  const rim = crest(1150)
  sim.frame = 'surface'
  sim.yaw = sim.pitch = sim.facing = 0
  state.settings.travel.free = true
  p.set(1150,3500,rim+650)
  let step = 0, ticks = 0, extent = 0
  function advance() {
    last.copy(p)
    sim.step(c)
    chase.step(sim,true)
    ticks++
    step = Math.max(step,last.distanceTo(p))
    extent = Math.max(extent,rim-p.z)
    requireTravel(step<.97 && extent<=3000.001 && sim.mode==='free','jump in northern current')
  }
  const differences: number[] = []
  function compare() {
    const a = pixels()
    advance()
    const b = pixels()
    let delta = 0
    for (let i=0;i<a.length;i++) delta += Math.abs(a[i]-b[i])
    const mean = delta/(w*h*3)
    requireTravel(mean<2 && !gl.getError(),'discontinuous flight at '+ticks+' mean '+mean)
    differences.push(mean)
  }
  advance()
  requireTravel(p.z<last.z,'no polar current')
  c.forward = 1
  for (const distance of [0,2500,2950]) {
    while (rim-p.z<distance && ticks<600/dt) advance()
    compare()
  }
  while (ticks<600/dt-1) advance()
  compare()
  const far = p.clone()
  requireTravel(extent>2999 && !terrain.sample('surface',p.x,p.z).hasGround &&
    !terrain.water('surface',p.x,p.z),'land or water in the void')
  c.forward = -1
  compare()
  for (const distance of [2500,0]) {
    while (rim-p.z>distance && ticks<680/dt) advance()
    compare()
  }
  requireTravel(p.z>rim && ticks<680/dt,'did not return across the crest')
  p.copy(far)
  sim.velocity.setScalar(0)
  c.forward = 0
  state.settings.travel.free = false
  for (let i=0; i<60 && sim.fade<1; i++) sim.step(c)
  requireTravel(sim.dark && sim.fade===1 && sim.frame==='surface','missing dark return')
  for (let i=0;i<62;i++) sim.step(c)
  requireTravel(!state.settings.travel.free && sim.world.contact.grounded && sim.position.z>rim &&
    sim.position.z<rim+100, 'missed the crest')
  return { ticks,step,extent,differences }
}
