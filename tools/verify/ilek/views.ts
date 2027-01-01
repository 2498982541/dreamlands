import { localToFrame } from '../../../src/core/coordinates.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { bridge, incline, port } from '../../../src/regions/ilek-vad/plan.ts'

function look(name:string,p:Vec3,dx:number,dz:number,pitch:number,hours:number,mode:'walk'|'free'|'aboard'='walk') {
  return {name,at:localToFrame(port,p),yaw:port.yaw+Math.atan2(-dx,-dz)-(mode==='aboard'?.79:.16),pitch,hours,mode}
}
export const views=[
  look('approach',[-420,.5,-240],393,428,.215,18,'aboard'),
  look('fairway',[0,.5,-316],0,1,.21,18.3,'aboard'),
  look('pier',[0,1.15,6.7],-.13,1,.64,14),
  look('ascent',[0,incline(83)+.18,83],-.32,1,.53,18),
  look('cleft',[0,incline(164)+.18,164],0,1,.5,20),
  look('vault',[0,incline(241)+.18,241],-.95,.35,.18,12),
  look('corridor',[-27,incline(244),246],-1,.18,.14,22),
  look('inside',[-69,incline(244),246],-1,-.47,.02,18),
  look('gate',[0,222,351],0,1,.23,18.15),
  look('lane',[81,222,290],.1,1,.23,12),
  look('houses',[-81,222,348],-.02,-1,.2,19.8),
  look('landward',[0,226,532],0,-1,.14,10),
  look('turrets',[-81,222,270],-.4,1,.38,18),
  look('throne',[-93,222.14,232],-2,-10,.03,18.1),
  look('opal',[-97,223.787,225.6],2,-3.6,.07,17.8),
  look('outlook',[-96,223.787,217],-.86,-1,-.31,23),
  look('steps',[-13,12.85,25],-1,.08,-.27,12),
  look('arch',[-68,bridge(-68),25],-1,.12,.31,17.8),
  look('spur',[-118,bridge(-118),25],.26,1,.53,18),
  look('return',[-227,bridge(-227),25],1,.72,.41,18.4),
  look('gallery',[-292,4.4,25],-1,.02,.02,14),
  look('watch',[-516,4.4,132],0,-1,-.74,17.9),
  look('tomorrow',[-516,4.4,132],0,-1,-.74,41.9),
  look('growth',[-507,4.4,132],-.24,-1,-.43,18.2),
  look('growth-next',[-507,4.4,132],-.24,-1,-.43,42.2),
  look('loop',[-585,4.4,88],0,-1,-.32,23.2),
  look('glass',[-517,4.4,176],.28,-1,-1.15,18),
  look('maze',[-455,-4,127],-1,.71,-.21,18,'free'),
  look('builders',[-524,-10,169],-1,.65,.02,18.1,'free'),
  look('worker',[-558,-10,101],-1,-.37,.02,18,'free'),
  look('work',[-516,-8,136],.19,-1,-.1,18.1,'free'),
  look('depths',[-569,-15,148],1,.45,.12,5*24+6,'free'),
  look('folds',[-527,-6,124],.76,-1,-.35,232*24+6,'free'),
]

export type View=typeof views[number]
export async function visit(view:View) {
  const {events,game,graph,draw,state,eye}=window.dreamlands
  const {sim,stream,chase,terrain}=game!
  let peak=0
  const tick=events.on('tick',({clock})=>clock.hours=view.hours)
  game!.reset()
  state.settings.travel.free=view.mode==='free'
  sim.mode=view.mode
  const ship=sim.vehicles.find(v=>v.home==='ilek-vad')!
  if(view.mode==='aboard') {
    ship.position.set(view.at[0],0,view.at[2])
    ship.yaw=view.yaw
    sim.vehicle=ship
  } else {
    ship.position.copy(ship.station)
    ship.yaw=ship.stationYaw
    sim.vehicle=undefined
  }
  sim.position.set(...view.at)
  sim.velocity.setScalar(0)
  sim.yaw=sim.facing=view.yaw
  sim.pitch=view.pitch
  for(let i=0;i<75;i++) chase.step(sim,true)
  // Drive the normal upload queue between distant stops without painting transit frames.
  const gl=graph.renderer.getContext() as WebGL2RenderingContext
  let frames=0
  do {
    if(++frames>110) throw Error(view.name+' still streaming')
    gl.enable(gl.RASTERIZER_DISCARD)
    peak=Math.max(peak,draw(0).uploaded)
    gl.disable(gl.RASTERIZER_DISCARD)
    await new Promise(done=>setTimeout(done,25))
  } while(stream.entries.some(e=>e.stream.pending)||!terrain.pages.supported('surface',view.at[0],view.at[2]))
  for(let i=0;i<24;i++) game!.advance(1/60)
  for(let i=0;i<65;i++) chase.step(sim,true)
  game!.reset()
  const {calls,triangles,memory,uploaded}=draw(0)
  tick()
  const maze=stream.entries.find(e=>e.site.id==='gnorri')!.stream.root
  const fronts=['rising','sinking'].map(k=>(maze.getObjectByName(k)!.children[0] as import('three').InstancedMesh).count)
  const floor=view.mode==='aboard'?ship.position.y+ship.seat:view.at[1]
  return {name:view.name,mode:sim.mode,drop:floor-sim.position.y,eye:eye.toArray(),calls,triangles,
    upload:Math.max(peak,uploaded),bytes:memory.geometry+memory.textures+memory.targets,fronts,gl:gl.getError()}
}
