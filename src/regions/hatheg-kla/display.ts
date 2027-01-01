import { Color, InstancedMesh, Mesh, MeshBasicMaterial, PlaneGeometry, type DataTexture } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { ranges } from '../../stream/cells.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { release } from '../../travel/shapes.ts'

export function reach({root}:SiteRuntime,limits:Record<string,number>) {
  for(const pivot of root.children) {
    const limit=Object.entries(limits).find(([name])=>pivot.name.startsWith(name))?.[1]
    if(!limit) continue
    for(const m of pivot.children as InstancedMesh[]) {
      const end=limit+m.boundingSphere!.radius
      ranges.set(m,d=>{m.visible=d<end})
    }
  }
}

export async function backdrop({site,root,textures,gpu}:SiteRuntime,span:number,hex:number) {
  const fields:Mesh[]=[]
  const params=new URLSearchParams(location.search)
  if(params.has('shot')||params.has('fly')) {
    const relief=textures.get('relief/0/0') as DataTexture
    const heights=new Float32Array(relief.image.data!.buffer),n=relief.image.width
    for(let start=0;start<n-1;start+=48) {
      const rows=Math.min(48,n-1-start)
      const g=new PlaneGeometry(2*span,rows*2*span/(n-1),n-1,rows).rotateX(-Math.PI/2)
      const p=g.attributes.position
      for(let i=0;i<p.count;i++) p.setXYZ(i,p.getX(i),heights[start*n+i],span*(2*(start+Math.floor(i/n))/(n-1)-1))
      g.computeVertexNormals()
      const m=new Mesh(g,new MeshBasicMaterial({color:new Color(hex)}))
      await gpu.mesh(m,{site,factory:ctx=>({...plain(ctx),
        vertex:'void deform(inout vec3 p,inout vec3 n,inout vec3 t){vChart=p.xz; vUv.y=p.y;}',
        discard:site.id==='hatheg-kla'?'bool clipped(){return length(vChart)<15.5;}':plain(ctx).discard,
        surface:realmGLSL+`
          vec3 surface(){
            vec3 c=mix(vColour,vec3(.77,.87,.99),smoothstep(600.,925.,vUv.y));
            c*=.77+.36*fleck(vChart*.1);
            return ${site.realm.id}(normalize(vNormal),normalize(vFlow),vChart,1.,c,1.);
          }`,
      })})
      root.add(m)
      fields.push(m)
    }
  }
  return ()=>fields.forEach(release)
}
