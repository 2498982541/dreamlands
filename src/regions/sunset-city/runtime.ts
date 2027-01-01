import { Group, InstancedMesh, Vector3 } from 'three'
import { localToFrame } from '../../core/coordinates.ts'
import type { Attach } from '../../core/site.ts'
import type { Group as Life } from '../../life/data.ts'
import { attachLife } from '../../life/index.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { ranges } from '../../stream/cells.ts'
import { floats } from '../_kit-ulthar/open.ts'
import { murmur } from '../../audio/scene.ts'
import { smoke, spray, stream, veils } from './air.ts'
import { evening } from './paint.ts'
import { close, endless, half, land as ground, rise, square, stairY, stride, tread, wide, type P } from './plan.ts'

const far:Record<string,number>={'urn-flower':150,garland:80,'fence-picket':62,tub:300,fountain:700,'foliage-grass':34,'foliage-meadow':32,'foliage-iris':38,'foliage-lavender':42,'foliage-rose':46}
// Clip the extra tread and balusters at the landings.
const stairMaterial:MaterialFactory=ctx=>{
  const base=evening(ctx,plain(ctx))
  return {...base,
    vertex:'uniform vec3 uHere; out float vAlong; void deform(inout vec3 p,inout vec3 n,inout vec3 t){ vAlong=(modelMatrix*vec4(p,1.)).z+uHere.z; }',
    discard:`in float vAlong; bool clipped(){ return vAlong>${(endless.from+.02).toFixed(2)} || vAlong<${(endless.to-.02).toFixed(2)}; }`}
}
const hearths=[[196,38],[232,-96],[262,64],[284,-140],[318,30],[340,140],[226,214],[300,250],[205,-250],[246,-300],[176,-420],[372,-70],[-196,-90],[-236,30],[-262,-160],[-300,-60],[-330,-240],[-214,-330],[122,20],[134,64]]
const gulls=(x:number,y:number,z:number,r:number,count:number,phase:number):Life=>({kind:'gull',action:'glide',count,phase,
  path:Array.from({length:12},(_,i)=>[x+r*Math.cos(i*Math.PI/6),y+6*Math.sin(i*1.7),z+r*.7*Math.sin(i*Math.PI/6)] as P)})

export const attach:Attach=async rt=>{
  attachGarden(rt)
  for(const pivot of rt.root.children) {
    const reach=far[pivot.name]
    if(reach) for(const mesh of pivot.children) if(mesh instanceof InstancedMesh) {
      const end=reach+mesh.boundingSphere!.radius,before=ranges.get(mesh)
      ranges.set(mesh,d=>{ mesh.visible=d<end; before?.(d) })
    }
  }
  const [steps,rail,posts,one,river,land,streets,squares,hill]=await Promise.all([
    ...['slip-steps','slip-rail','slip-posts','slip-ivory'].map(name=>rt.use(name,stairMaterial)),rt.use('river',stream),...['far-ground','streets','floor-squares','ground-hill'].map(name=>rt.use(name,ctx=>evening(ctx,plain(ctx))))])
  river.scale.setScalar(wide)
  land.scale.setScalar(wide)
  streets.scale.setScalar(wide)
  hill.scale.setScalar(close)
  const row=new Group()
  row.name='slip-row'
  let k=0
  for(let z=endless.from+stride/2;z>endless.to;z-=stride,k++) for(const s of [-1,1]) {
    const y=z>endless.from ? endless.top+(z-endless.from)*rise/tread : stairY(z), body=one.clone()
    body.position.set(s*(half+.95),y+1.6,z)
    body.rotation.y=-s*Math.PI/2+.12*Math.sin(k*2.3+s)
    row.add(body)
  }
  rt.root.add(steps,rail,posts,row,river,land,streets,squares,hill)
  const foot=new Vector3(...localToFrame(rt.site,[0,endless.top,endless.from]))
  const jets=floats(rt,'jets'),bowls:P[]=[]
  for(let i=0;i+3<jets.length&&jets[i+3];i+=4) bowls.push([jets[i],jets[i+1],jets[i+2]])
  const off=await Promise.all([
    spray(rt,bowls),
    veils(rt,[
      {at:[-70,34,40],size:120},{at:[-150,40,150],size:150},{at:[-40,42,-140],size:120},{at:[-210,46,-260],size:190},{at:[-30,64,-330],size:170},
      {at:[-330,60,-460],size:240},{at:[-90,96,-560],size:230},{at:[180,150,-420],size:170},{at:[-560,70,-760],size:320},{at:[-300,110,-860],size:330},
      {at:[-820,90,-1150],size:420},{at:[60,170,-900],size:330},{at:[-330,50,60],size:190},{at:[-480,70,-120],size:240},
      // Gold in the hollows between the quarters.
      {at:[205,ground(205,-20)+16,-20],size:110},{at:[262,ground(262,90)+15,90],size:120},{at:[345,ground(345,-10)+18,-10],size:140},{at:[250,ground(250,-190)+18,-190],size:140},
      {at:[330,ground(330,210)+16,210],size:120},{at:[170,ground(170,-330)+20,-330],size:150},{at:[-205,ground(-205,-70)+14,-70],size:120},{at:[-260,ground(-260,-210)+16,-210],size:140},
    ]),
    smoke(rt,hearths.map(([x,z]):P=>[x,ground(x,z)+9,z])),
    attachLife(rt,[
      gulls(-60,118,70,64,7,0),gulls(-150,96,-60,90,8,.3),gulls(10,240,330,46,4,.5),gulls(96,188,20,40,4,.1),
      {kind:'cat-grey',action:'sit',path:[[91.6,square.y+7.35,95.6]],yaw:-2.3},
      {kind:'cat-black',action:'sit',path:[[109.1,square.y+13.0,18]],yaw:-1.6},
    ]),
    murmur(rt,'river',(x,z)=>{ let d=Infinity; for(const b of bowls) d=Math.min(d,Math.hypot(b[0]-x,b[2]-z)); return .26*Math.max(0,1-d/26)**1.5 }),
  ])
  const tick=rt.events.on('tick',()=>{
    const dream=window.dreamlands
    // Its figures and balusters are far below a pixel from the height of the leap.
    if(dream) rail.visible=row.visible=dream.eye.distanceTo(foot)<620
  })
  return ()=>{
    tick()
    off.forEach(stop=>stop())
    for(const g of [steps,rail,posts,row,river,land,streets,squares,hill]) g.removeFromParent()
  }
}
