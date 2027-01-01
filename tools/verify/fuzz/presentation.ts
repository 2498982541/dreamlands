import { names } from '../../../src/regions/celephais/plan.ts'
import { prepare } from '../routes/live.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { stableId } from '../../../src/core/random.ts'

export async function presentation() {
  const { game,ui,draw,viewpoint,eye,graph } = window.dreamlands
  const { sim,chase } = game!
  const player = game!.player!
  const site = game!.stream.entries.find(e => e.site.owns.celephais)!.site
  const approach = site.views.find(v => v.name==='harbour-approach')!
  const reveal = approach.reveal!
  const [x,,z] = localToFrame(site,approach.target)
  sim.position.set(...localToFrame(site,approach.eye))
  sim.yaw = Math.atan2(sim.position.x-x,sim.position.z-z)
  sim.pitch = .09
  await prepare(names)
  draw(0)
  const p = player(viewpoint())
  const share = () => p.camera.visibleShare(site.id,reveal.target)
  // Drain the previous pose's readback before requesting the harbour.
  const gl = graph.renderer.getContext() as WebGL2RenderingContext
  const flush = async () => {
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
    await new Promise(resolve => setTimeout(resolve,50))
  }
  await flush()
  p.camera.requestSight()
  draw(0)
  await flush()
  const visible = share()
  if (visible<reveal.minShare) throw Error('Invisible harbour '+site.id+'/'+reveal.target+' '+visible)
  sim.yaw = Math.PI
  chase.step(sim,true)
  draw(0)
  if (share()) throw Error('Stale reveal after turning away')
  await flush()
  const { anchors } = p.sites.find(s => s.owns.ulthar)!
  const [a,,b] = anchors['cobbled-street'].position
  const [c,,d] = anchors['skai-road'].position
  const distance = Math.hypot(a-c,b-d)

  eye.set(...sim.world.find('hatheg')).y += 300
  sim.position.copy(eye)
  const regions = ui!.audio.library.regions
  const view = viewpoint()
  let count = 0, blocked = 0
  function update() {
    count = blocked = 0
    const { camera,sites,frame } = player(view)
    for (const s of sites) if (s.frame===frame) for (const [id,name] of Object.entries(s.owns)) {
      const [x,y,z] = localToFrame(s,s.anchors[name].position)
      if (Math.hypot(x-eye.x,y-eye.y,z-eye.z)>s.radius+480) continue
      for (const sound of regions[id].sounds) {
        const seed = stableId(id+'/'+sound)
        count++
        blocked += Number(camera.occluded([x+Math.sin(seed)*65,y+7,z+Math.cos(seed)*65]))
      }
    }
  }
  for (let i=0; i<500; i++) update()
  const start = performance.now()
  for (let i=0; i<2000; i++) update()
  return { visible,distance,count,blocked,ms:(performance.now()-start)/2000 }
}
