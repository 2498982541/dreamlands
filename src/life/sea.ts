import { Group, MathUtils, Mesh, Vector3 } from 'three'
import type { SiteDef } from '../core/site.ts'
import { kindle } from '../render/extensions/fires.ts'
import { beforePlants } from '../render/extensions/flora.ts'
import type { SurfaceMaterial } from '../render/material.ts'
import type { Resources } from '../render/resources.ts'
import { release, Shapes, upload } from '../travel/shapes.ts'
import type { Simulation } from '../travel/simulation.ts'
import { boat } from '../vehicles/boats.ts'
import { galley } from '../vehicles/galley.ts'
import { paint, painted } from '../vehicles/paint.ts'
import { sailings } from './sailing.ts'

// Two curling bow waves and the broken tongue of white water between them.
// These follow the same long swell as the ocean. Leave the player's wake uniforms alone.
function wake(small:boolean) {
  const foam=new Shapes(), k=small?.34:1
  for(const s of [-1,1]) foam.grid(6,52,0xffffff,(u,v)=>{
    const x=.63+17*v+2*Math.sin(v*6)+(.96+4.8*v)*(u-.5)*2
    return [s*k*x,0,k*(87*v-16)]
  })
  foam.grid(5,24,0xffffff,(u,v)=>[k*(u-.5)*(4+v*13),0,k*(10+66*v)])
  return paint(foam.mesh('spindrift'),`
    uniform vec3 uWorldEye;
    uniform highp sampler2D uSwell,uChop;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t){
      vec2 w=(modelMatrix*vec4(p,1.)).xz+uWorldEye.xz;
      float d=length(w-uWorldEye.xz);
      vec2 swell=(w+vec2(11.,12.)*sin(mat2(.009,.012,.014,-.008)*w))/251.;
      float a=textureLod(uSwell,swell,0.).r*(1.-smoothstep(96.,340.,d));
      float b=textureLod(uChop,w/47.,0.).r*(1.-smoothstep(23.,72.,d));
      p.y=.102+a+b;
    }`,`
    uniform vec3 uAmbient,uDirect;
    uniform float uWaveTime;
    uniform highp sampler2D uNoise;
    float amount;
    vec3 surface(){
      vec2 q=vec2(vUv.x,vUv.y*7.-.97*uWaveTime);
      float a=texture(uNoise,q*.23).r+.4*texture(uNoise,q*.83).b;
      float edge=abs(2.*vUv.x-1.+.2*sin(17.*q.y));
      amount=smoothstep(.07,.84,a-.62*edge)*smoothstep(0.,.08,vUv.y)*(1.-smoothstep(.15,1.,vUv.y))*(1.-smoothstep(.61,1.,edge));
      return uAmbient*.92+uDirect*.64;
    }`,{},'amount')
}

function fisher() {
  const root=boat('fishing'), lamp=new Shapes()
  lamp.rod(0x54372a,[0,.84,4.2],[0,2.54,4.2],.054)
  lamp.rod(0x743817,[0,2.46,4.2],[0,2.55,4.2],.27,.15,8)
  lamp.rod(0xffc458,[0,2.55,4.2],[0,2.97,4.2],.145,.21,8)
  lamp.rod(0x683c2e,[0,2.97,4.2],[0,3.16,4.2],.28,.042,8)
  root.add(paint(lamp.mesh('lantern'),`
    in vec3 pigment;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t){vColour=pigment;}`,`
    uniform vec3 uAmbient,uDirect;
    vec3 surface(){return vColour*(vColour.r>.9?vec3(3.,2.,1.):uAmbient+.5*uDirect);}`))
  return {root}
}

export async function sea(gpu:Resources,site:SiteDef,sim:Simulation) {
  // The two golden courses are over two kilometres apart.
  const rigs={gold:galley(false),fishing:fisher(),black:galley(true)}
  const root=new Group()
  root.name='road-sea'
  const lamps=kindle(gpu,site,[{at:[0,0,0],ink:0xff9c3a,power:1.15,reach:8,flicker:.5}])
  const wakes={gold:wake(false),black:wake(false),fishing:wake(true)}
  for(const rig of Object.values(rigs)) root.add(rig.root)
  root.add(...Object.values(wakes))
  await upload(root,gpu,site,painted())
  for(const rig of [rigs.gold,rigs.black]) {
    for(const mesh of rig.ship.children as Mesh[]) {
      const mat=mesh.material as SurfaceMaterial
      // Only spars and the spread of silk can shadow the exposed deck.
      mat.caster.visible=mat.uniforms.part?.value>=3
    }
  }
  const courses=Object.values(sailings).map(course=>({course,side:0}))
  const offset=new Vector3()
  let flight=0,veer=0,last=0
  const off=beforePlants(gpu,f=>{
    if(!root.parent) f.scene.add(root)
    if(!root.visible) return
    const t=f.uniforms.uTime.value/30,dt=MathUtils.clamp(t-last,0,.1)
    last=t
    for(const child of root.children) child.visible=false
    lamps.level=0
    if(f.frame!=='surface') return
    for(const track of courses) {
      const route=track.course
      const {kind,speed,hour}=route, black=kind==='black', fish=kind==='fishing'
      const m=(t-120*hour)*speed
      const {p,tangent}=route.pose(m)
      const {x,z}=sim.position
      const reach=black?1960:fish?740:1200
      const d=Math.hypot(x-p.x,z-p.z)
      if(d>reach) {
        if(black) flight=veer=0
        continue
      }
      // The whole bank of oars turns together long before a pursuer draws abreast.
      if(black) {
        const aft=(x-p.x)*tangent.x+(z-p.z-flight)*tangent.z
        const pursuit=sim.mode==='aboard' && aft<0 && sim.velocity.dot(tangent)>3
        const goal=pursuit?245:0
        veer=MathUtils.damp(veer,MathUtils.clamp((goal-flight)*.19,-5,10),.91,dt)
        flight+=veer*dt
        p.z+=flight
        tangent.z+=veer/speed
        tangent.normalize()
      }
      const dx=x-p.x,dz=z-p.z
      const fore=dx*tangent.x+dz*tangent.z, across=dx*tangent.z-dz*tangent.x
      const space=sim.mode==='aboard'?39:16
      if(Math.abs(fore)>158 || Math.abs(across)>space || !track.side) track.side=Math.sign(across)||1
      const push=track.side*MathUtils.clamp(space-track.side*across,0,space)
      const shift=push*(1-MathUtils.smoothstep(Math.abs(fore),32,158))
      p.x-=shift*tangent.z
      p.z+=shift*tangent.x
      const yaw=Math.atan2(-tangent.x,-tangent.z)
      const rig=rigs[kind], hull=rig.root, foam=wakes[kind]
      const level=sim.world.contact.terrain.water('surface',p.x,p.z)!.level
      hull.visible=true
      foam.visible=d<430
      offset.set(p.x-f.eye[0],-f.eye[1],p.z-f.eye[2])
      hull.position.copy(offset).y+=level*(1-MathUtils.smoothstep(d,100,340))
      hull.position.y-=(fish?9:19)*MathUtils.smoothstep(d,.73*reach,reach)
      hull.rotation.set(.017*Math.sin(1.43*t),yaw,(fish?.082:.037)*Math.sin(t*.91),'YXZ')
      hull.updateMatrixWorld()
      foam.position.copy(offset)
      foam.rotation.y=yaw
      foam.updateMatrixWorld()
      if('animate' in rig) {
        rig.animate(t*(black?3.18:1),1)
        for(const mesh of rig.ship.children as Mesh[]) {
          const part=(mesh.material as SurfaceMaterial).uniforms.part?.value
          mesh.visible=d<320 || (!mesh.name.startsWith('crew-') && part!==1 && part!==2)
        }
      }
      else {
        lamps.level=1
        offset.set(0,2.78,4.2).applyQuaternion(hull.quaternion).add(p)
        offset.y+=level
        offset.toArray(lamps.hearths[0].at)
      }
    }
  })
  return ()=>{off();lamps.put();release(root)}
}
