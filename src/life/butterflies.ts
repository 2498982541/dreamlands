import { DoubleSide, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three'
import type { Vec3 } from '../core/frames.ts'
import type { SiteRuntime } from '../core/site.ts'
import { Brush, v } from '../flora/brush.ts'
import { realmGLSL } from '../render/realms/index.ts'

export async function butterflies(rt:SiteRuntime,flowers:readonly Vec3[]) {
  const b=new Brush('painted ladies')
  for (const s of [-1,1]) {
    const tips=[[.008,.007],[.032,.035],[.053,.044],[.059,.031],[.044,.005],[.036,-.003],
      [.042,-.019],[.034,-.037],[.021,-.043],[.008,-.023]]
    const base=v(s*.003,0,-.004)
    for(let j=1;j<tips.length;j++) {
      const point=(i:number)=>v(s*tips[i][0],.003,tips[i][1])
      const l=point(j-1), r=point(j), m=l.clone().multiplyScalar(.79), q=r.clone().multiplyScalar(.79)
      b.cut(base,m,q,j%3 ? 0xffae18 : 0xffe689)
      b.cut(m,l,r,0x281c3b)
      b.cut(m,r,q,j%2 ? 0xfff6d2 : 0x42303a)
    }
  }
  b.branch([v(0,0,-.027),v(0,0,.019)],[.002,.004],0x30212b,5)
  const mesh=new InstancedMesh(b.geometry(),new MeshBasicMaterial(),flowers.length)
  mesh.name='butterflies'
  flowers.forEach(([x,y,z],i)=>mesh.setMatrixAt(i,new Matrix4().makeRotationY(i*2.4).setPosition(x,y,z)))
  mesh.computeBoundingSphere()
  mesh.boundingSphere!.radius+=1.2
  await rt.gpu.mesh(mesh,{site:rt.site,factory:()=>({
    side:DoubleSide,discard:'bool clipped(){return false;}',
    vertex:`
      in vec3 color;
      in vec2 strokeUv;
      uniform float uTime;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t){
        float a=uTime/30.+float(gl_InstanceID)*3.72;
        float f=sign(p.x)*(.45+.82*sin(48.*a));
        mat2 beat=mat2(cos(f),sin(f),-sin(f),cos(f));
        p.xy=beat*p.xy; n.xy=beat*n.xy; t.xy=beat*t.xy;
        float s=sin(2.2*a);
        p+=vec3(.42*s,.18*cos(3.*a)+.055*sin(8.*a),.34*sin(4.4*a));
        vChart=strokeUv; vColour=color;
      }`,
    surface:realmGLSL+`
      vec3 surface(){return impasto(normalize(vNormal),normalize(vFlow),vChart,1.,vColour,1.);}
    `,
  })})
  rt.root.add(mesh)
  return ()=>{ mesh.removeFromParent(); mesh.dispose(); mesh.geometry.dispose(); mesh.material.dispose() }
}
