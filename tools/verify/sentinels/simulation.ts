import { crossings } from './edges.ts'
import assert from 'node:assert/strict'
import { solid } from '../world/solid.ts'
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Frustum, Matrix4, PerspectiveCamera, Ray, Sphere, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { readBinary } from '../../bake/binary.ts'
import type { AssetManifest } from '../../../src/core/assets.ts'
import { geometryOf, step } from '../../../src/core/mesh.ts'
import { EventBus } from '../../../src/core/events.ts'
import { newGame } from '../../../src/core/save.ts'
import { Watch } from '../../../src/regions/sentinels/omen.ts'
import { arc, forms, origin } from '../../../src/regions/sentinels/range.ts'
import { configureCamera } from '../../../src/render/depth.ts'
import { site as north } from '../../../src/regions/sentinels/site.ts'
import { site as desert } from '../../../src/regions/rock-desert/site.ts'
import { find, terrain } from '../world/fields.ts'
import { Contact } from '../../../src/travel/collision.ts'
import { Controls, Simulation, dt } from '../../../src/travel/simulation.ts'

function turns() {
  const camera=new PerspectiveCamera(51,16/9)
  const eye=new Vector3(-900,12,2200), frustum=new Frustum(), matrix=new Matrix4()
  const from=new Sphere(), to=new Sphere()
  let changes=0, walks=0
  for (const reversed of [true,false]) for (const hour of [1,4.99,5,12,18.99,19,23]) {
    const w=new Watch()
    configureCamera(camera,reversed,eye.y)
    function advance(yaw:number,air:boolean,speed:number) {
      camera.rotation.y=yaw
      camera.updateMatrixWorld()
      const before=Array.from(w.offset), raised=new Set(w.risen)
      const id=w.update(camera,eye,hour,air,speed,dt)
      const changed=before.flatMap((value,i)=>value!==w.offset[i]||raised.has(i)!==w.risen.has(i) ? [i] : [])
      assert.deepEqual(changed,id===-1 ? [] : [id])
      if (id===-1) return
      const s=arc[id]
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,reversed)
      from.center.set(s.x+before[id],s.y+456*s.scale,s.z).sub(eye)
      from.radius=730*s.scale
      to.copy(from)
      to.center.x+=w.offset[id]-before[id]
      if (w.risen.has(id)) {
        assert.ok(air && speed>0 && (hour>=19 || hour<5))
        walks++
        to.center.set(s.x,860,s.z+480).sub(eye)
        to.radius=1360
      }
      assert.ok(!frustum.intersectsSphere(from) && !frustum.intersectsSphere(to),'Watched displacement')
      changes++
    }
    for (const [x,z] of [[-900,2200],[-160,960],[-100,680],[0,12]]) {
      eye.set(x,3,z)
      for (let turn=0;turn<4;turn++) {
        const n=changes
        for(let i=0;i<240;i++) advance(Math.PI*Math.min(1,i/86,(240-i)/86),false,0)
        assert.equal(changes-n,1,'Exactly one change per look back')
      }
    }
    const flight=changes
    for(let i=0;i<2000;i++) {
      eye.set(-900,520,200-i*55*dt)
      advance(0,true,55)
    }
    assert.equal(changes-flight,w.risen.size,'Straight flight must not count as a turn')
    assert.equal(w.risen.size,hour>=19||hour<5 ? 2 : 0,'Night crossing')
    for(let i=0;i<120;i++) advance(Math.PI,true,0)
    w.pace(hour,1)
    assert.equal(w.step>0,hour>=19||hour<5)
    const before=w.step, count=w.risen.size
    for(let i=0;i<300;i++) {
      w.update(camera,eye,5,true,0,dt)
      w.pace(5,dt)
    }
    assert.equal(w.step,before,'Motion at dawn')
    assert.equal(w.moving,false)
    assert.equal(w.risen.size,count,'Changed pose in sight at dawn')
  }
  console.log('Camera turns, northbound flight and clock boundaries',{changes,walks})
}

// The finest carving of one watcher where it sits, in the frame of the world.
function drawn(manifest:AssetManifest,seat:number) {
  const s=arc[seat], mesh=manifest.meshes.find(m=>m.name===forms[s.form] && m.authored)!
  const place=new Matrix4().makeRotationY(s.yaw).scale(new Vector3().setScalar(10*s.scale))
    .setPosition(origin[0]+s.x,origin[1]+s.y,origin[2]+s.z)
  const xyz:number[]=[], v=new Vector3()
  for(const chunk of mesh.lods[0]) {
    const bytes=readBinary('build/assets/sites/sentinels/'+chunk.path)
    const g=geometryOf(chunk,bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer)
    const p=g.attributes.position.array
    for(const i of g.index!.array) {
      v.fromArray([0,1,2].map(k=>p[3*i+k]*step+chunk.offset[k]+mesh.position[k])).applyMatrix4(place)
      xyz.push(v.x,v.y,v.z)
    }
  }
  return new MeshBVH(new BufferGeometry().setAttribute('position',new Float32BufferAttribute(xyz,3)))
}

function embark() {
  const site=solid(north)
  const {manifest}=site
  for (const level of [0,1,2,3]) {
    const models=forms.map(form=>manifest.meshes.find(m=>m.name===(level ? form+'-'+level : form))!)
    assert.equal(arc.length,11)
    for (const {form} of arc) assert.ok(models[form].authored && models[form].lods[0].length)
    if (level===3) for (const model of models) {
      const chunks=model.lods[0]
      assert.ok(chunks.reduce((n,c)=>n+c.triangles,0)<=1500)
      assert.ok(Math.max(...chunks.map(c=>c.bounds.max[1]))>96)
    }
  }
  const residence={pin:()=>()=>{},collisionReady:()=>true}
  const contact=new Contact(terrain,[site,solid(desert)])
  crossings(contact)
  const foot=new Vector3(origin[0]-3,0,origin[2]+north.terrain!.bounds[3]+1)
  const velocity=new Vector3()
  foot.y=contact.ground('surface',foot).height
  contact.grounded=true
  for(let i=0;i<15000 && foot.z>origin[2];i++) {
    contact.move('surface',foot,velocity.set(0,-.18,-3.2),dt,false,true)
    assert.ok(contact.grounded,'Lost footing on the spur')
  }
  assert.ok(foot.z<=origin[2] && Math.abs(foot.y-origin[1])<.0625,'Cairn unreachable')
  const state=newGame('surface',{position:origin,forward:[0,0,-1],up:[0,1,0]})
  const sim=new Simulation({find,events:new EventBus(),contact,residence,routes:[]},
    state.settings,'surface',foot.toArray())
  const controls=new Controls()
  controls.act=true
  for(let i=0;i<60;i++) sim.step(controls)
  assert.equal(sim.vehicle?.kind,'shantak')
  assert.equal(sim.mode,'flying')
  controls.rise=1
  for(let i=0;i<120;i++) sim.step(controls)
  assert.ok(sim.position.y>origin[1]+32)
  console.log('Lift from the cairn',sim.position.toArray())
  // Northward sits the middle watcher. The bird must stop at what is drawn, not somewhere inside it.
  for(let i=0;i<300;i++) sim.step(controls)
  controls.rise=0
  controls.forward=1
  const carved=drawn(manifest,7), way=new Vector3(.013,1,.007).normalize()
  for(let i=0;i<900;i++) {
    sim.step(controls)
    const hits=carved.raycast(new Ray(sim.position,way),DoubleSide)
    assert.ok(hits.reduce((n,h)=>n+Math.sign(h.face!.normal.dot(way)),0)<=0,'Flew into a watcher at '+sim.position.toArray())
  }
  console.log('Stopped before the watcher',sim.position.toArray())
  sim.dispose()
}

export function simulate() { turns(); embark() }
