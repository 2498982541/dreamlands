import { DoubleSide, Float32BufferAttribute, InstancedBufferGeometry, Mesh, Object3D, Vector3, Matrix4 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { materials } from '../render/material-layout.ts'
import { realmGLSL } from '../render/realms/index.ts'
import type { MaterialFactory } from '../render/material.ts'
import { Shapes, tau } from '../travel/shapes.ts'
import type { Actor } from './motion.ts'

export const finish:MaterialFactory=({uniforms,object})=>{
  uniforms.wheel=object.userData.wheel
  const packed=object.geometry instanceof InstancedBufferGeometry
  if(packed) uniforms.saddles=object.userData.saddles
  return {
    side:DoubleSide,discard:'bool clipped(){return false;}',
    vertex:`
      in vec3 pigment;
      in vec2 fabric;
      uniform float wheel;
      ${packed?'uniform mat4 saddles[6];':''}
      void deform(inout vec3 p,inout vec3 n,inout vec3 t){
        vInk=int(fabric.x);
        vColour=pigment;
        vChart=abs(n.x)>.53?p.zy:abs(n.y)>.64?p.xz:p.xy;
        ${packed?`
        mat4 saddle=saddles[gl_InstanceID];
        p=(saddle*vec4(p,1.)).xyz;
        n=mat3(saddle)*n;
        t=mat3(saddle)*t;`:`
        if(fabric.y>0.){
          float s=sin(wheel), c=cos(wheel);
          mat2 spin=mat2(c,s,-s,c);
          vec2 axle=vec2(.56,sign(p.z)*.93);
          p.yz=axle+spin*(p.yz-axle);
          n.yz=spin*n.yz;
          t.yz=spin*t.yz;
        }`}
      }`,
    surface:realmGLSL+`
      vec3 surface(){
        settle();
        vec3 n=normalize(vNormal);
        if(!gl_FrontFacing)n=-n;
        return wrought(n,normalize(vFlow),vChart,1.,vColour,vInk,1.,.92);
      }`,
  }
}
export function freight(name:string,parts:[Shapes,keyof typeof materials,boolean?][]) {
  const pieces=parts.map(([s,kind,wheel])=>{
    const g=s.mesh(name).geometry
    const layer=new Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2)
    for(let i=0;i<layer.count;i++) layer.setXY(i,materials[kind].layer,Number(!!wheel))
    return g.setAttribute('fabric',layer)
  })
  const m=new Mesh(mergeGeometries(pieces))
  let count=0
  m.userData.ends=pieces.map(g=>count+=g.index!.count)
  m.name='road-'+name
  m.userData.wheel={value:0}
  return m
}

// Leather panniers full of lava, their throats gathered up under a crosswise roll.
export function panniers() {
  const bags=new Shapes(),rope=new Shapes(),roll=new Shapes()
  for(const sign of [-1,1]) {
    const gathers=[[.12,-.46],[.83,-.44],[1,-.37],[.98,-.12],[.66,-.024],[.25,.018],[.49,.082],[.05,.069]]
    bags.grid(12,gathers.length-1,(_,v)=>v<.73?0x975836:0xd89f5e,(u,v)=>{
      const [r,y]=gathers[Math.round(v*(gathers.length-1))]
      const wrinkle=r*(1+.075*Math.cos(6*tau*u))
      return [sign*(.382-.07*y+.15*wrinkle*Math.cos(tau*u)),y,.27*wrinkle*Math.sin(tau*u)]
    })
    for(const z of [-.16,.16]) {
      rope.rod(0xd4ad72,[0,.065,z],[sign*.409,.009,z],.023)
      rope.rod(0x422323,[sign*.409,.009,z],[sign*.55,-.17,z],.023)
      rope.rod(0x422323,[sign*.55,-.17,z],[sign*.52,-.398,z],.023)
    }
    for(const h of [-.16,-.12]) roll.rod(0xe5bf7c,[sign*.28,.113,h],[sign*.324,.113,h],.116,.116,10)
  }
  roll.grid(12,8,(_,v)=>v<.07||v>.93?0xb15c2d:v===.25||v===.75?0xf6d48a:0x31777b,(u,v)=>{
    const r=.111*Math.min(1,12*v+.018,12*(1-v)+.018)
    return [v*.85-.425,.113+r*Math.cos(tau*u),-.14+r*Math.sin(tau*u)]
  })
  const mesh=freight('saddlebags',[[bags,'leather'],[rope,'leather'],[roll,'wool']])
  const geometry=new InstancedBufferGeometry()
  geometry.index=mesh.geometry.index
  geometry.attributes=mesh.geometry.attributes
  geometry.instanceCount=6
  mesh.geometry=geometry
  mesh.frustumCulled=false
  const pack=new Object3D(), saddles=Array.from({length:6},()=>new Matrix4())
  mesh.userData.saddles={value:saddles}
  const seat=new Vector3(),next=new Vector3()
  function follow(i:number,b:Actor,eye:readonly number[]) {
    const clip=b.model.clips.walk, f=b.seconds%clip.seconds/clip.seconds*clip.length,j=Math.floor(f)
    seat.fromArray(clip.seat[j]).lerp(next.fromArray(clip.seat[(j+1)%clip.length]),f-j)
    pack.rotation.set(b.pitch,b.yaw,-b.bank,'YXZ')
    pack.scale.setScalar(b.size)
    pack.position.copy(seat).multiplyScalar(b.size).applyQuaternion(pack.quaternion)
      .add(next.set(b.x-eye[0],b.y-eye[1],b.z-eye[2]))
    pack.updateMatrix()
    saddles[i].copy(pack.matrix)
  }
  return {root:mesh,follow}
}
