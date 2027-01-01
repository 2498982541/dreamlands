import { live } from '../_kit-west/live.ts'
import { Mesh, MeshBasicMaterial, PlaneGeometry, Vector4 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { release } from '../../travel/shapes.ts'
import { plain } from '../../render/material.ts'

export const attach=live([],async rt=>{
  const feet=Array.from({length:12},()=>new Vector4(0,0,0,0)), axes=feet.map(()=>new Vector4())
  const plane=()=>new PlaneGeometry(.41,.53).rotateX(-Math.PI/2)
  const trail=new Mesh(mergeGeometries(feet.map(plane)),new MeshBasicMaterial())
  trail.name='pads'
  trail.frustumCulled=false
  await rt.gpu.mesh(trail,{site:rt.site,factory:ctx=>{
    ctx.uniforms.pads={value:feet}
    ctx.uniforms.along={value:axes}
    return {...plain(ctx),vertex:`
      uniform vec4 pads[12],along[12];
      void deform(inout vec3 p,inout vec3 n,inout vec3 t){
        int i=gl_VertexID/4;
        vec4 a=along[i];
        p.xz=mat2(a.y,-a.x,a.x,a.y)*p.xz*pads[i].w;
        p.y=dot(p.xz,a.zw);
        p+=pads[i].xyz;
      }`,
      discard:`bool clipped(){vec2 q=vUv-.5;q.x=abs(q.x)-.17;return length(q*vec2(1.5,1.))>.41;}`,
      surface:'vec3 surface(){return vec3(.104,.031,.022)*(.47+vUv.y);}'}
  }})
  rt.root.add(trail)
  let last=0
  const [ox,oy,oz]=rt.site.origin
  const off=rt.events.on('tick',({clock,seconds})=>{
    const game=window.dreamlands?.game
    trail.visible=clock.hour>17 && clock.hour<19
    if(!trail.visible || !game) return
    const {position:p,velocity:v}=game.sim
    for(const f of feet) f.w=Math.max(0,f.w-seconds*.24)
    const speed=Math.hypot(v.x,v.z)
    if(speed<.3 || Math.hypot(p.x-ox,p.z-oz)>99 || !game.sim.world.contact.grounded) return
    const foot=Math.floor(game.sim.stride/Math.PI)
    if(foot===last) return
    last=foot
    const u=v.x/speed,w=v.z/speed,side=1.18+(foot%2?.21:-.21)
    const x=p.x+u*6+w*side,z=p.z+w*6-u*side
    const {normal:n,height}=game.terrain.sample('surface',x,z)
    const k=foot%feet.length
    feet[k].set(x-ox,height-oy+.035,z-oz,1)
    axes[k].set(u,w,-n[0]/n[1],-n[2]/n[1])
  })
  return ()=>{off();release(trail)}
})
