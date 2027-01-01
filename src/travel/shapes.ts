import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial,
  Vector3, type Object3D } from 'three'
import type { Vec3 } from '../core/frames.ts'
import type { MaterialFactory } from '../render/material.ts'
import type { Resources } from '../render/resources.ts'
import type { SiteDef } from '../core/site.ts'

export const tau = Math.PI*2

// Batch rigid parts sharing a pivot. Pigments interpolate in linear light.
export class Shapes {
  private positions: number[] = []
  private colours: number[] = []
  private uv: number[] = []
  private indices: number[] = []

  grid(cols: number, rows: number, colour: number | ((u: number,v: number) => number),
    point: (u: number, v: number) => Vec3) {
    const ink = new Color()
    for (let y=0; y<=rows; y++) for (let x=0; x<=cols; x++) {
      const u = x/cols, v = y/rows, i = this.positions.length/3
      this.positions.push(...point(u,v))
      this.uv.push(u,v)
      ink.setHex(typeof colour === 'number' ? colour : colour(u,v))
      this.colours.push(ink.r,ink.g,ink.b)
      if (x && y) this.indices.push(i-cols-2,i-cols-1,i, i-cols-2,i,i-1)
    }
  }

  oval(ink: number, [x,y,z]: Vec3, [w,h,d]: Vec3, n=10) {
    this.grid(n,Math.ceil(n/2),ink,(u,v) => {
      const r = Math.sin(v*Math.PI)
      return [x+w*r*Math.cos(u*tau),y+h*Math.cos(v*Math.PI),z+d*r*Math.sin(u*tau)]
    })
  }

  rod(ink: number, a: Vec3, b: Vec3, r: number, end=r, n=6) {
    const p = new Vector3(...a), q = new Vector3(...b)
    const axis = q.clone().sub(p).normalize()
    const x = new Vector3(0,1,0)
    if (Math.abs(axis.y)>.95) x.set(1,0,0)
    x.cross(axis).normalize()
    const z = new Vector3().crossVectors(axis,x)
    this.grid(n,1,ink,(u,v) => {
      const s = v ? end : r
      return p.clone().lerp(q,v).addScaledVector(x,s*Math.cos(tau*u)).addScaledVector(z,s*Math.sin(tau*u)).toArray()
    })
  }

  mesh(name: string) {
    const g = new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(this.positions,3))
    g.setAttribute('pigment',new Float32BufferAttribute(this.colours,3))
    g.setAttribute('uv',new Float32BufferAttribute(this.uv,2))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    const mesh = new Mesh(g,new MeshBasicMaterial())
    mesh.name = name
    return mesh
  }
}

export const pigment: MaterialFactory = () => ({
  side: DoubleSide,
  discard: 'bool clipped(){ return false; }',
  vertex: `in vec3 pigment;
    void deform(inout vec3 p, inout vec3 n, inout vec3 t){ vColour=pigment; }`,
  surface: `uniform mat4 viewMatrix;
    uniform vec3 uSun, uAmbient, uDirect, uHorizon;
    uniform float uHazeDistance;
    vec3 surface(){
      vec3 n=normalize(vNormal), eye=normalize(-vView);
      if(dot(n,eye)<0.) n=-n;
      float d=max(0.,dot(n,mat3(viewMatrix)*uSun));
      float edge=pow(1.-max(0.,dot(eye,n)),3.);
      vec3 light=.17+uAmbient*.55+uDirect*d+.32*edge;
      return mix(uHorizon,vColour*light,exp(-length(vView)/uHazeDistance));
    }`,
})

export async function upload(root: Object3D, gpu: Resources, site: SiteDef, factory=pigment) {
  const tasks: Promise<unknown>[] = []
  root.traverse(obj => {
    if (obj instanceof Mesh) tasks.push(gpu.mesh(obj,{ site,factory }))
  })
  await Promise.all(tasks)
}

export function release(root: Object3D) {
  root.removeFromParent()
  root.traverse(obj => {
    if (obj instanceof Mesh) {
      obj.geometry.dispose()
      obj.material.dispose()
    }
  })
}
