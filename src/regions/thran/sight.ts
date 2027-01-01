import type { Vector3 } from 'three'
import { gate, inner, outer } from './plan.ts'

interface Bounds {
  x:number
  z:number
  bottom:number
  top:number
  radius:number
}

// A ray reaching the streets from the plain must either clear the parapet
// or pass through both mouths of the same vault. Widen both for a walking step.
export function gates(eye:Vector3) {
  const r=Math.hypot(eye.x,eye.z)
  if(r<=inner+1||eye.y>=95) return
  const inside=r<outer
  const bearing=Math.round(Math.atan2(eye.x,eye.z)/gate)
  const cones:{s:number,c:number,left:number,right:number}[]=[]
  for(let i=0;i<(inside?1:100);i++) {
    const a=(bearing+i)*gate,s=Math.sin(a),c=Math.cos(a)
    const x=eye.x*c-eye.z*s,z=eye.x*s+eye.z*c
    if(z<=inner) continue
    const back=z-inner,front=inside?back:z-200
    if(front<=0) continue
    const left=Math.max((-5.3-x)/back,(-5.3-x)/front)
    const right=Math.min((5.3-x)/back,(5.3-x)/front)
    if(right>left) cones.push({s,c,left,right})
  }
  return ({x,z,bottom,top,radius}:Bounds)=>{
    const dx=x-eye.x,dz=z-eye.z
    if(top>=95) {
      const t=(95-eye.y)/(top-eye.y)
      if(Math.hypot(eye.x+dx*t,eye.z+dz*t)+radius*t>inner-1) return true
    }
    if(bottom>48&&eye.y>48) return false
    for(const {s,c,left,right} of cones) {
      const d=-s*dx-c*dz,u=c*dx-s*dz
      if(u>=left*d-radius*(1+Math.abs(left))&&u<=right*d+radius*(1+Math.abs(right))) return true
    }
    return false
  }
}

// Record only the solid core of the nearest shaft in each half degree.
// A single gap between buildings keeps the whole object behind it.
const steps=720, rate=steps/(2*Math.PI)
export function streets(shafts:Bounds[]) {
  const depth=new Float32Array(steps),horizon=new Float32Array(steps)
  const columns:Bounds[]=[]
  for(const b of shafts) {
    const last=columns.at(-1)
    if(last&&Math.hypot(b.x-last.x,b.z-last.z)<1) {
      last.radius=Math.min(last.radius,b.radius)
      last.top=b.top
    } else columns.push({...b})
  }
  return (eye:Vector3)=>{
    if(eye.y<20||eye.y>91) return
    depth.fill(Infinity)
    for(const {x,z,radius,top} of columns) {
      const dx=x-eye.x,dz=z-eye.z,d=Math.hypot(dx,dz)
      if(d<=radius||top<=eye.y) continue
      const a=steps+rate*Math.atan2(dx,dz),span=rate*Math.asin((radius-.9)/d)
      for(let j=Math.ceil(a-span);j<a+span-1;j++) {
        const i=j%steps
        if(d>=depth[i]) continue
        depth[i]=d
        horizon[i]=(top-1-eye.y)/d
      }
    }
    return ({x,z,radius,top}:Bounds)=>{
      const dx=x-eye.x,dz=z-eye.z,d=Math.hypot(dx,dz)
      if(d<=radius+17) return false
      const near=d-radius,slope=(top-eye.y)/near
      const a=steps+rate*Math.atan2(dx,dz),span=rate*Math.asin(radius/d)
      for(let j=Math.floor(a-span);j<a+span;j++) {
        const i=j%steps
        if(near<=depth[i]||slope>=horizon[i]) return false
      }
      return true
    }
  }
}
