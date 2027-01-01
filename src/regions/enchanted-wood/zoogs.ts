import { MathUtils, Matrix4, Quaternion, Vector3, type DataTexture, type Group, type InstancedBufferAttribute } from 'three'
import { respond } from '../../audio/scene.ts'
import { random } from '../../core/random.ts'
import type { SiteRuntime } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import type { Frame } from '../../render/graph.ts'
import type { SurfaceMaterial } from '../../render/material.ts'
import { foliageOf, levelsOf } from './grove.ts'

const up=new Vector3(0,1,0)

// First only eyes, in pairs. Come near and something small and brown is gone.
export async function zoogs(rt: SiteRuntime,parent: Group) {
  const data=(rt.textures.get('watchers/0/0') as DataTexture).image.data as Uint8Array
  const view=new DataView(data.buffer,data.byteOffset), count=view.getUint32(0,true), rng=random('watchers')
  const folk=Array.from({length:count},(_,i)=> {
    const [x,y,z,yaw,high,hx,hy,hz]=Array.from({length:8},(_,k)=>view.getInt16(4+i*16+2*k,true)/64)
    return { home:new Vector3(x,y+(high ? 3.4+2*rng() : 0),z),hole:new Vector3(hx,hy-.2,hz),yaw,high:!!high,
      size:.82+.5*rng(),period:2.6+5*rng(),phase:rng()*9,fled:-1,back:0,seed:rng(),shy:5.5+4*rng() }
  })
  const room=[14,40,count], levels=await levelsOf(rt,'zoog',3,room,await foliageOf(rt))
  for (const mesh of levels) parent.add(mesh)
  const [east,level,south]=rt.site.origin
  const at=new Vector3(), scale=new Vector3(), turn=new Quaternion(), m=new Matrix4(), feet=new Vector3()
  function step({frame,eye,uniforms}: Frame) {
    if (frame!==rt.site.frame) return
    const t=uniforms.uTime.value/30, u=uniforms.uDreamer.value
    const ex=eye[0]-east, ey=eye[1]-level, ez=eye[2]-south
    feet.set(ex,ey,ez)
    if (u.w>0) feet.add(at.set(u.x,u.y,u.z))
    for (const mesh of levels) mesh.count=0
    for (const z of folk) {
      const d=Math.hypot(z.home.x-ex,z.home.y-ey,z.home.z-ez)
      if (d>75) { z.fled=-1; continue }
      const near=Math.hypot(z.home.x-feet.x,z.home.z-feet.z)
      if (z.fled<0 && near<z.shy && t>z.back) {
        z.fled=t
        rt.events.emit('sound',{site:rt.site.id,name:'flutter'})
      }
      at.copy(z.home)
      let yaw=z.yaw, open=1
      if (z.fled>=0) {
        const long=z.home.distanceTo(z.hole), k=(t-z.fled)*5.4/long
        if (k>=1 || k<0) {
          // It comes back when nobody stands there, and looks again.
          if (near<17 || t<z.fled+19 && t>z.fled) continue
          z.fled=-1
          z.back=t+4
        } else {
          at.lerp(z.hole,k)
          at.y+=.16*Math.abs(Math.sin(k*long*3.1))
          yaw=Math.atan2(z.hole.x-z.home.x,z.hole.z-z.home.z)
        }
      } else {
        const blink=(t+z.phase)%z.period
        open=blink<.13 ? 0 : t<z.back ? MathUtils.smoothstep(t,z.back-2,z.back-1.6) : 1
        // The head follows whoever passes.
        yaw=Math.atan2(feet.x-z.home.x,feet.z-z.home.z)
        at.y+=.006*Math.sin(t*2.2+z.phase)
      }
      const l=d<6 ? 0 : d<16 ? 1 : 2, mesh=levels[l]
      if (mesh.count>=room[l]) continue
      m.compose(at,turn.setFromAxisAngle(up,yaw),scale.setScalar(z.size)).toArray(mesh.instanceMatrix.array,mesh.count*16)
      ;(mesh.geometry.attributes.sprout.array as Float32Array).set([z.high ? 3 : 0,z.seed,open,75],mesh.count*4)
      mesh.count++
    }
    for (const mesh of levels) {
      mesh.visible=mesh.count>0
      mesh.instanceMatrix.needsUpdate=true
      ;(mesh.geometry.attributes.sprout as InstancedBufferAttribute).needsUpdate=true
    }
  }
  const pats=respond(rt.events,{flutter:.7})
  const stop=beforePlants(rt.gpu,step)
  return ()=> {
    pats()
    stop()
    for (const mesh of levels) {
      mesh.removeFromParent()
      ;(mesh.material as SurfaceMaterial).dispose()
      mesh.dispose()
    }
  }
}
