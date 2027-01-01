import { Color, CylinderGeometry, Group, MathUtils, Mesh, Vector2, Vector3, type InstancedMesh, type Object3D, type RawShaderMaterial } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { stableId } from '../../core/random.ts'
import type { Attach } from '../../core/site.ts'
import { MeshBVH } from 'three-mesh-bvh'
import { kindle } from '../../render/extensions/fires.ts'
import { fire, light, together, type Puff } from '../pnath/flames.ts'
import { Audience } from './audience.ts'
import { fine, giant, rockScale } from './scale.ts'
import { cliff } from './cliff.ts'
import { herald } from './sound.ts'
import { painter } from './paint.ts'
import { brow, court, gate, hall, lane as files, outer, porch, round, seatAt, stair } from './plan.ts'
import { beforePlants } from '../../render/extensions/flora.ts'

const indoors=['hall-chamber','hall-dark','floor-dais','web-thrones','pane-within','throne-0','throne-1','throne-2']
const torch=[2.5,1.02,.26] as const, passages=['kadath-herald','kadath-arch-dreamer'] as const
const size=(i:number)=>.97+.05*((i*5)%3)/2
export const attach:Attach=async rt=>{
  const {root,site,events}=rt
  const paint=painter(rt)
  const inside=new Group(), below=new Group(), lane=new Group()
  // A true mirror: the halls once more, upside down under the polish.
  below.scale.y=lane.scale.y=-1
  below.position.y=2*round
  lane.position.y=2*hall
  await Promise.all([...indoors.map(async name=>{
    const plane=name==='hall-dark' ? hall : round
    const [real,seen]=await Promise.all([rt.use(name,paint.factory()),rt.use(name,paint.factory(plane))])
    const places=name.startsWith('throne') ? Array.from({length:12},(_,i)=>i).filter(i=>i%3===Number(name.at(-1))).map(seatAt) : [undefined]
    for(const at of places) for(const [group,source] of [[inside,real],[plane===hall ? lane : below,seen]] as const) {
      const copy=source.clone()
      copy.name=name
      if(at) copy.applyMatrix4(at)
      group.add(copy)
    }
  }),rt.use('floor-polish',paint.factory()).then(floor=>{ floor.name='floor-polish'; inside.add(floor) })])
  root.add(inside,below,lane)
  const furniture=inside.children.filter(o=>/^(throne|web)/.test(o.name))
  const cast=await Promise.all(['herald','herald-far','bearer','bearer-far'].map(async name=>{
    const pair=await Promise.all([rt.use(name,paint.factory()),rt.use(name,paint.factory(round))])
    return pair.map(source=>{ source.traverse(o=>{ if(o!==source) o.name=name }); return source })
  }))
  // Everyone appears twice, on the floor and in it.
  const troupe=[inside,below].map((side,k)=>{
    const [body,slight,near,far]=cast.map(pair=>pair[k])
    const he=new Group()
    for(const b of [body,slight]) b.scale.setScalar(1/fine)
    he.add(body,slight)
    const giants=files.map(([x,y,z],i)=>{
      const g=new Group(), close=near.clone(), rough=far.clone()
      g.position.set(x,y,z)
      g.rotation.y=x>0 ? -Math.PI/2 : Math.PI/2
      g.scale.setScalar(size(i))
      g.add(close,rough)
      side.add(g)
      return {g,close,rough}
    })
    side.add(he)
    return {he,body,slight,giants}
  })
  // The narrator hears him only once he has come to speak.
  const heard:RawShaderMaterial[]=[]
  for(const {body,slight} of troupe.slice(0,1)) for(const part of [body,slight]) part.traverse(o=>{ if(o instanceof Mesh) heard.push((o.material as RawShaderMaterial & {visibility:RawShaderMaterial}).visibility) })
  const speaker=stableId(site.id+'/herald')
  // Bowls of fire, and the same upside down in the polish.
  const bowls=files.map(([x,,z],i)=>[x-Math.sign(x)*.36*giant*size(i),round+2.30*giant*size(i),z] as const)
  const burn=await Promise.all([1,-1].map(async s=>{
    const flames=await light(rt,together(...bowls.map(([x,y,z],i)=>{
      const set=fire(x,y,z,1.9,torch,'kadath'+i)
      // The tongues rise from one bowl, and its glow leaves the hoods empty.
      set.flame=set.flame.map(p=>({...p,at:[x+(p.at[0]-x)*.42,p.at[1],z+(p.at[2]-z)*.42] as Puff['at'],h:1.12*p.h}))
      set.halo=set.halo.map(p=>({...p,w:.8*p.w,h:.8*p.h,ink:[.55,.24,.075] as const}))
      const turned=(list:readonly Puff[])=>list.map(p=>({...p,at:[p.at[0],s>0 ? p.at[1] : 2*round-p.at[1],p.at[2]] as Puff['at'],w:s*p.w,h:s*p.h}))
      return {flame:turned(set.flame),halo:turned(set.halo),...s>0 ? {spark:set.spark} : {}}
    })))
    const kinds=(flames.children as InstancedMesh[]).map(mesh=>{
      if(s<0) mesh.renderOrder-=40
      return {mesh,full:Float32Array.from(mesh.instanceMatrix.array),each:mesh.count/files.length}
    })
    return {flames,kinds}
  }))
  const lamps=kindle(rt.gpu,site,[
    // Twelve fires at most light a place. The last pairs of the files share theirs.
    ...bowls.slice(0,4).map(([x,y,z])=>({at:[x,y+.9,z] as Vec3,ink:0xffb066,power:0,reach:46,flicker:.7})),
    ...bowls.slice(4).filter((_,i)=>i%2===0).map(([,y,z])=>({at:[0,y+.9,z] as Vec3,ink:0xffb066,power:0,reach:46,flicker:.5})),
    {at:[0,round+3,-58],ink:0xffcd84,power:0,reach:12,flicker:.05},
    // What the window sends down upon whoever crosses the round.
    {at:[-34,round+62,48],ink:0xe6e6d2,power:2.3,reach:170},
  ])
  const aura=lamps.hearths[9], shone=files.map(()=>-1)
  // What falls out through portal and gate leads the way in.
  const way=kindle(rt.gpu,site,[
    {at:[0,court+19,porch+14],ink:0xe9ecd2,power:4.2,reach:110},
    {at:[4,court+26,stair.foot-6],ink:0xe4e8d8,power:1.5,reach:62},
    {at:[0,court+17,gate.near-9],ink:0xc9d3ea,power:2.0,reach:58},
    {at:[0,court+16,gate.far+10],ink:0xc9d3ea,power:4.4,reach:150},
    // The great moon over the sill, and over the prow where one lands.
    {at:[-13,hall+17,-172],ink:0xd6dae6,power:9,reach:84},
    {at:[-52,court+46,600],ink:0xc3cbe0,power:3.4,reach:150},
    // It lies low along the paving, so that every slab shows its rim.
    {at:[9,court+7,545],ink:0xc6d2f0,power:1.7,reach:52},
    {at:[-9,court+7,488],ink:0xc6d2f0,power:2.1,reach:52},
    {at:[-12,court+6,388],ink:0xdfe4dc,power:1.9,reach:48},
    {at:[-2,court+19,272],ink:0xe4e8d8,power:1.0,reach:34},
  ])
  const crags=await Promise.all(['crag','crag-1','crag-2'].map(async name=>{
    const rock=await rt.use(name,cliff)
    rock.name=name
    rock.scale.setScalar(rockScale)
    root.add(rock)
    return rock
  }))
  const base=new Vector3(...site.origin), eye=new Vector3()
  const pieces=root.children.filter(p=>/^(tower|rampart|donjon)/.test(p.name))
  const tiered=pieces.filter(p=>p.name.startsWith('tower')).map(p=>({pivot:p,level:Number(p.name.match(/-([12])$/)?.[1] ?? 0)}))
  const audience=new Audience(), feet=new Vector3()
  const view=site.views[Number(new URLSearchParams(location.search).get('view') ?? 0)].name
  const still=new URLSearchParams(location.search).has('shot')
  if(still && (view==='files' || view==='herald')) {
    audience.time=34
    if(view==='herald') { audience.spoken=9; audience.at.x=0; audience.at.z=-2.6 }
    else audience.at.z=-13
    feet.set(0,round,1.2)
  }
  const body=new MeshBVH(mergeGeometries(files.map(([x,,z])=>new CylinderGeometry(1.4,1.7,9,8).translate(x,round+4.5,z))))
  const crowd={frame:site.frame,origin:site.origin,yaw:0,radius:70,colliders:[] as MeshBVH[]}
  root.userData.audience=audience
  const silence=herald(events)
  let known=false, seconds=0, odd=1, able=true
  const forward=new Vector3(), toShade=new Vector3(), fall=new Vector2()
  function scene(dt:number) {
    const app=window.dreamlands, sim=app?.game?.sim
    seconds+=dt
    if(sim) {
      if(!known) {
        known=true
        sim.world.contact.solids.push(crowd)
        sim.world.contact.cameraSolids.push(crowd)
      }
      feet.copy(sim.position).sub(base)
      const free=sim.frame==='surface' && !sim.vehicle && !sim.journey && sim.mode!=='free'
      const {state,ui}=app, {narration}=state.settings, current=ui?.audio.narration.current?.id
      if(audience.spoken<0) able=!passages.every(id=>state.heard.has(id))
      const words={speaking:passages.some(id=>id===current),said:passages.every(id=>state.heard.has(id)),
        able:!!ui && able && narration.automatic && (narration.voice || narration.text)}
      if(audience.time>=0 || !state.visited.has('outer-void'))
        audience.step(dt,feet,free,name=>events.emit('event',{site:site.id,name}),(name,gain)=>events.emit('sound',{site:site.id,name,gain}),words)
    }
    const {at,spoken,head,eyes,gone}=audience
    paint.blast.value=audience.blast
    paint.gait.set(audience.stride,audience.pace,seconds)
    paint.pose.set(head.yaw+.02*Math.sin(seconds*.31),head.pitch+.012*Math.sin(seconds*.23),audience.arm,Math.sin(seconds*1.45))
    // The eyes stray a little, as eyes do, and now and then a lid of thought passes.
    const stray=Math.sin(Math.floor(seconds*.6)*7.3)
    paint.gaze.set(eyes.yaw+.05*stray,eyes.pitch+.03*Math.cos(Math.floor(seconds*.6)*4.1),0,0)
    audience.dawn(paint.dawn)
    // In the film the giants stand in the dark from the first, and nobody comes to them.
    const filmed=!!app && 'filmed' in app, there=audience.time>17 && gone<1 && !filmed
    for(const m of heard) m.uniforms.uId.value=still || spoken>1.2 ? speaker : 1
    aura.power=there ? 2.4*(1-gone) : 0
    aura.at=[site.origin[0]+at.x+.95*Math.sin(audience.yaw),site.origin[1]+round+brow+.34,site.origin[2]+at.z+.95*Math.cos(audience.yaw)]
    // The torches throw his shadow before him. Whoever looks at it sees a man's.
    fall.set(at.x*.25,at.z+36).normalize()
    paint.shade.set(at.x,at.z,fall.x,fall.y)
    if(app) app.camera.getWorldDirection(forward)
    toShade.set(at.x+fall.x*2.6,round,at.z+fall.y*2.6).sub(eye).normalize()
    const look=app ? MathUtils.smoothstep(forward.dot(toShade),.80,.92) : 0
    odd+=(1-look-odd)*Math.min(1,dt*(look>.5 ? 9 : 1.1))
    paint.odd.set(app ? odd : 1,there ? (1-gone)*MathUtils.smoothstep(at.z,-44,-26) : 0)
    let burning=0
    for(let i=0;i<files.length;i++) {
      const lit=audience.lit(i)
      burning+=lit
      if(i<4) lamps.hearths[i].power=2.3*lit
      else if(i%2) lamps.hearths[4+(i-5)/2].power=3.4*lit
      if(shone[i]!==lit) {
        shone[i]=lit
        for(const {kinds} of burn) for(const {mesh,full,each} of kinds) {
          const to=mesh.instanceMatrix, from=16*i*each
          for(let k=from;k<from+16*each;k++) to.array[k]=k%16<12 ? full[k]*Math.max(.001,lit) : full[k]
          to.needsUpdate=true
        }
      }
      for(const [k,{giants}] of troupe.entries()) {
        const {g,close,rough}=giants[i], fineOne=!k && eye.distanceTo(g.position)<17
        g.visible=filmed || lit>0
        close.visible=fineOne
        rough.visible=!fineOne
      }
    }
    burn[0].flames.visible=burning>0
    burn[1].flames.visible=burning>0 && below.visible
    crowd.colliders.length=burning>0 ? 1 : 0
    if(burning) crowd.colliders[0]=body
    for(const [k,{he,body,slight}] of troupe.entries()) {
      he.visible=there
      body.visible=!k && eye.distanceTo(at)<16
      slight.visible=!body.visible
      he.position.copy(at)
      he.position.y+=.016*Math.cos(audience.stride*7.854)*audience.pace
      he.rotation.y=audience.yaw
    }
  }
  // Five kilometres up nothing of the sea and the meadows is seen through the night.
  const calm=new Color()
  const drowned=['ocean','quays','rivers'], sunk:Object3D[]=[]
  const stop=beforePlants(rt.gpu,({frame,scene,uniforms:u})=>{
    for(const o of sunk) o.visible=true
    sunk.length=0
    // Onyx is black and the moon is white. Only the night between them has a colour.
    if(frame==='surface' && eye.length()<1500) {
      const c=u.uAmbient.value, g=.24*c.r+.67*c.g+.09*c.b
      c.lerp(calm.setRGB(1.10*g,1.16*g,1.42*g),.86)
    }
    if(frame!=='surface' || eye.y<-1800 || Math.hypot(eye.x,eye.z)>2600 || !window.dreamlands?.game) return
    // From the court and the halls not even the mountain's own foot.
    const {x,y,z}=eye, walled=y>0 && y<110 && (Math.hypot(x,z)<outer-20 || Math.abs(x)<27 && z>90 && z<porch || Math.abs(x)<56 && z>=porch && z<gate.near && y<40)
    scene.traverseVisible(o=>{ if(drowned.includes(o.name) && o.parent?.name==='surface' || o.name.startsWith('cover-turf') || walled && o.name.startsWith('clipmap/')) sunk.push(o) })
    for(const o of sunk) o.visible=false
  })
  const id=stableId(site.id+'/crag')
  for(const rock of crags) for(const mesh of rock.children as Mesh[])
    (mesh.material as RawShaderMaterial & {visibility:RawShaderMaterial}).visibility.uniforms.uId.value=id
  let far:Object3D|undefined
  const off=events.on('tick',({seconds:dt})=>{
    const at=window.dreamlands
    far??=at?.scene.getObjectsByProperty('name','kadath').find(o=>o instanceof Mesh)
    if(far) far.visible=!root.visible
    if(at) eye.copy(at.eye).sub(base)
    else eye.copy(rt.gpu.frame.uWorldEye.value).sub(base)
    const {x,y,z}=eye, r=Math.hypot(x,z)
    const chamber=r<outer && y>0 && y<470, hallway=Math.abs(x)<27 && z>90 && z<porch+4 && y>0 && y<112
    const within=chamber || hallway
    // From outside one looks in through either arch, or not at all.
    const aisle=Math.abs(x)<46 && y>-20 && y<110, south=aisle && z>0 && z<560, north=aisle && z<0 && z>-420
    inside.visible=within || south || north
    below.visible=within
    lane.visible=within
    for(const o of furniture) o.visible=within || north && z>-150
    if(inside.visible) scene(dt)
    lamps.level=inside.visible ? 1 : 0
    way.level=y>-200 ? 1-MathUtils.smoothstep(r,750,1250) : 0
    if(!inside.visible) for(const {flames} of burn) flames.visible=false
    for(const p of pieces) p.visible=!within
    const near=within ? -1 : r<1300 && y>-2600 ? 0 : r<5200 ? 1 : 2
    crags.forEach((rock,i)=>{ rock.visible=i===near })
    root.getObjectByName('wall-ward')!.visible=!chamber || z>60
    if(within) return
    for(const {pivot,level} of tiered) for(const cell of pivot.children as InstancedMesh[]) {
      const s=cell.boundingSphere!, d=Math.max(0,eye.distanceTo(s.center)-s.radius*.6)
      cell.visible=(d<170 ? 0 : d<640 ? 1 : 2)===level
    }
  })
  return ()=>{
    off()
    silence()
    lamps.put()
    way.put()
    stop()
    for(const o of sunk) o.visible=true
    for(const rock of crags) rock.removeFromParent()
    for(const {flames} of burn) flames.put()
    if(far) far.visible=true
    const contact=known && window.dreamlands.game!.sim.world.contact
    if(contact) for(const list of [contact.solids,contact.cameraSolids]) list.splice(list.indexOf(crowd),1)
    for(const g of [inside,below,lane]) g.removeFromParent()
  }
}
