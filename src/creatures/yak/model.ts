import { CylinderGeometry, DoubleSide, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { SiteRuntime } from '../../core/site.ts'
import { actor, type Actor } from '../../life/motion.ts'
import { life } from '../../render/extensions/life.ts'
import { dreamer } from '../../travel/dreamer.ts'
import { release, upload } from '../../travel/shapes.ts'
import { height, point } from '../../regions/onyx-path/track.ts'

export async function halter({root,gpu,site}:SiteRuntime) {
  const delta=new Vector3()
  const rope=new Mesh(new CylinderGeometry(.016,.016,1,6,18).translate(0,.5,0),new MeshBasicMaterial())
  rope.name='halter'
  rope.frustumCulled=false
  await gpu.mesh(rope,{site,factory:({uniforms})=>{
    uniforms.hand={value:delta}
    return {side:DoubleSide,discard:'bool clipped(){return false;}',
      vertex:`uniform vec3 hand;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
        float k=p.y;
        vec3 a=normalize(cross(hand,vec3(0,1,0)));
        vec3 b=normalize(cross(a,hand));
        p=hand*k+a*p.x+b*p.z;
        p.y-=k*(1.-k)*.96;
        n=a*n.x+b*n.z;
      }`,
      surface:'vec3 surface(){return vec3(.56,.34,.14)*(.47+.37*normalize(vNormal).y);}'}
  }})
  root.add(rope)
  rope.visible=false
  const next=new Vector3(), base=new Vector3(...site.origin)
  const up=new Vector3(0,1,0), right=new Vector3(1,0,0)
  function tie(b:Actor,hand:Vector3) {
    const clip=b.model.clips[b.action]
    const f=b.seconds%clip.seconds/clip.seconds*clip.length, j=Math.floor(f)
    const lead=rope.position.fromArray(clip.lead[j]).lerp(next.fromArray(clip.lead[(j+1)%clip.length]),f-j)
    lead.applyAxisAngle(right,b.pitch).applyAxisAngle(up,b.yaw).add(next.set(b.x,b.y,b.z)).sub(base)
    delta.subVectors(hand,lead)
  }
  return {rope,tie,dispose(){release(rope)}}
}

export async function tableau(rt:SiteRuntime,feet:Vec3,hooves:Vec3,pitch:number) {
  const hero=dreamer()
  hero.styles.set(1,0,0)
  await upload(hero.root,rt.gpu,rt.site,hero.factory)
  rt.root.add(hero.root)
  const yaw=Math.atan2(feet[0]-hooves[0],feet[2]-hooves[2])
  hero.root.position.set(...feet)
  hero.root.rotation.y=yaw-Math.PI
  hero.animate('walk',0,.62,1,.2,0)
  const line=await halter(rt)
  const remove=await life(rt.gpu).add(rt.site,'camel',models=>{
    const b=actor(models.yak,'camel')
    b.x=hooves[0]+rt.site.origin[0]
    b.y=hooves[1]+rt.site.origin[1]
    b.z=hooves[2]+rt.site.origin[2]
    b.yaw=yaw
    b.pitch=pitch
    b.action='walk'
    b.seconds=.21
    line.rope.visible=true
    line.tie(b,hero.root.position.clone().add(new Vector3(-.26,.99,.15)))
    return [{body:b,move(){}}]
  })
  return ()=>{release(hero.root);line.dispose();remove()}
}

export function procession(rt:SiteRuntime,z:number) {
  return tableau(rt,point(z),point(z+3.1,z>0?.36:0),Math.atan((height(z+4)-height(z+2))*.5))
}
