import { DoubleSide, FrontSide, InstancedMesh, Matrix4, type IUniform, type Mesh } from 'three'
import type { MaterialFactory } from '../render/material.ts'
import { pigment } from '../travel/shapes.ts'
import type { Vec3 } from '../core/frames.ts'

export const still = 'void deform(inout vec3 p,inout vec3 n,inout vec3 t) {}'

const finishes=new WeakMap<Mesh,MaterialFactory>()

export function painted(base:MaterialFactory=pigment):MaterialFactory {
  return ctx=>(finishes.get(ctx.object) ?? base)(ctx)
}

export function paint(mesh: Mesh, vertex: string, surface: string, uniforms: Record<string,IUniform> = {},
  alpha?:string) {
  const side=mesh instanceof InstancedMesh ? FrontSide : DoubleSide
  finishes.set(mesh,ctx=>{
    Object.assign(ctx.uniforms,uniforms)
    return { vertex,surface,side,alpha,discard:'bool clipped(){return false;}' }
  })
  // Actor teardown releases geometry but doesn't own the instance matrices.
  if (mesh instanceof InstancedMesh) mesh.geometry.addEventListener('dispose',() => mesh.dispose())
  return mesh
}

export function batch(source: Mesh, transforms: Matrix4[]) {
  const obj = new InstancedMesh(source.geometry,source.material,transforms.length)
  obj.name = source.name
  transforms.forEach((m,i) => obj.setMatrixAt(i,m))
  return obj
}

export function matrix([x,y,z]: Vec3, scale: Vec3, yaw=0) {
  const m = new Matrix4().makeRotationY(yaw)
  for (let i=0;i<3;i++) for (let j=0;j<3;j++) m.elements[4*i+j] *= scale[i]
  return m.setPosition(x,y,z)
}

// A knife laid obliquely across each band of colour.
export const brush = `
float seed(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
float grain(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  float width=max(length(dFdx(p)),length(dFdy(p)));
  float v=mix(mix(seed(i),seed(i+vec2(1,0)),f.x),
             mix(seed(i+vec2(0,1)),seed(i+1.),f.x),f.y);
  return mix(v,.5,smoothstep(.18,.49,width));
}
float knife(vec2 p){
  vec2 q=vec2(p.x,p.y*3.-p.x*1.9);
  q.y+=1.3*grain(p*.47);
  return grain(q)*.65+grain(q*vec2(2.,4.))*.35-.5;
}`
