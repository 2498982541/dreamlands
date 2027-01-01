import type { Vec3 } from '../../../src/core/frames.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { port } from '../../../src/regions/celephais/plan.ts'
import { sight } from '../../../src/ui/sight.ts'

export async function play() {
  const {game,graph,eye,state,draw}=window.dreamlands
  const {sim,stream,chase}=game!, {queue}=graph.gpu
  const gl=graph.renderer.getContext()
  const links=gl.linkProgram
  let linked=0
  gl.linkProgram=function(program){linked++; links.call(gl,program)}
  // The threshold now has both the cavern and Gate, with the Wood at its exit.
  const opened=stream.entries.filter(e=>e.stream.overview).map(e=>e.site.id).sort()
  if (opened.join()!=='cavern-flame,deeper-slumber,enchanted-wood') throw Error('Unexpected sites at Gate: '+opened)
  state.settings.travel.free=true
  sim.mode='free'
  sim.frame='surface'
  function move(position:Vec3,yaw=0,pitch=0) {
    sim.position.set(...position)
    sim.yaw=sim.facing=yaw
    sim.pitch=pitch
    game!.reset()
    for(let i=0;i<150;i++) chase.step(sim,true)
    game!.advance(0)
    return game!.prepare()
  }
  async function settle() {
    let quiet=0
    while(quiet<5) {
      await new Promise(resolve=>setTimeout(resolve,4))
      game!.prepare()
      game!.update(eye,graph.uniforms)
      queue.drain()
      if (queue.pendingCount || stream.entries.some(e=>e.stream.pending)) quiet=0
      else quiet++
    }
  }
  if (move([288,10,-16]).id==='serannian') throw Error('Sky light at sea level')
  move([1056,7200,1744])
  if (stream.entries.some(e=>e.stream.pinned) || graph.uniforms.uRealm.value.z!==1)
    throw Error('Incorrect cloud activation')
  await settle()
  move(localToFrame(port,[0,48,520]),-.54,-.09327)
  await settle()
  const {calls,triangles}=draw(0)
  // This point is outside the resident metre tiles. Its buried relief used
  // to stop a flyer at 112 m while the drawn estuary was only 3 m high.
  const terrain=game!.terrain
  if (terrain.pages.at('surface',1140,1492)>=0 || terrain.sample('surface',1140,1492).height!==3)
    throw Error('Inconsistent estuary fallback')
  const shares:number[]=[]
  let resolve:()=>void
  const probe=sight(()=>resolve())
  graph.passes.push(probe.pass)
  async function gaze() {
    for(let i=0;i<2;i++) {
      const ready=new Promise<void>(done=>{resolve=done})
      probe.requestSight()
      draw(0)
      await ready
      shares.push(probe.visibleShare('celephais','mt-aran',true))
    }
  }
  move(localToFrame(port,[-86,38,-46.5]),-.2482,.3301)
  await settle()
  await gaze()
  move([1550.5888,56,1571.607],-2.66351,-1.26799)
  await settle()
  await gaze()
  graph.passes.pop()
  probe.pass.dispose()
  move([288,8005,-16])
  await settle()
  draw(0)
  move([-240,510,-7264])
  await settle()
  draw(0)
  await game!.dispose()
  graph.dispose()
  graph.renderer.dispose()
  return {calls,triangles,shares,linked,peak:queue.peak,pending:queue.pendingCount,memory:queue.memory}
}
