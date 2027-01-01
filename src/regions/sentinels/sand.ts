import { Mesh, MeshBasicMaterial, PlaneGeometry, Vector4, type DataTexture } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { SiteRuntime } from '../../core/site.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { release } from '../../travel/shapes.ts'
import { plainGrid } from './range.ts'

// Only the standalone viewer needs a ground mesh. In the game the clipmap
// supplies both the surface and the contact normals under the tracks.
export async function sand({root,gpu,site,textures}:SiteRuntime) {
  const params=new URLSearchParams(location.search)
  const fields:Mesh[]=[]
  if (params.has('shot') || params.has('fly')) {
    const {x,z,cols,rows}=plainGrid(site.id)
    const relief=textures.get('relief/0/0') as DataTexture
    const heights=new Float32Array(relief.image.data!.buffer)
    const buried=(textures.get('buried/0/0') as DataTexture | undefined)?.image.data
    for(let start=0;start<rows-1;start+=64) {
      const count=Math.min(64,rows-1-start)
      const g=new PlaneGeometry(1,1,cols-1,count)
      const p=g.attributes.position
      for(let i=0;i<p.count;i++) p.setXYZ(i,x[i%cols],heights[start*cols+i],z[start+Math.floor(i/cols)])
      g.computeVertexNormals()
      if(buried) {
        const a=g.index!.array
        const hidden=(i:number)=>buried[4*(start*cols+i)]
        let end=0
        for(let i=0;i<a.length;i+=3) {
          if(hidden(a[i]) && hidden(a[i+1]) && hidden(a[i+2])) continue
          a[end++]=a[i]
          a[end++]=a[i+1]
          a[end++]=a[i+2]
        }
        g.setDrawRange(0,end)
      }
      const field=new Mesh(g,new MeshBasicMaterial())
      field.name='black-sand'
      await gpu.mesh(field,{site,factory:ctx=>({...plain(ctx),
        vertex:'out vec2 ground; void deform(inout vec3 p,inout vec3 n,inout vec3 t){ ground=p.xz; }',
        surface:`${realmGLSL}
          in vec2 ground;
          vec3 surface(){
            vec2 q=ground*vec2(.92,2.9);
            float sand=fleck(q*.32)+.63*fleck(q*1.65)+.34*fleck(q*8.);
            float h=ground.y+.23*sin(.9*q.x+q.y*.16)+sand*.18;
            float dust=family(h,.09,3.43);
            float l=pow(smoothstep(.72,1.79,sand),2.);
            float edge=1.-abs(dot(normalize(vNormal),viewMatrix[1].xyz));
            float vein=fleck(ground*vec2(.1,.4));
            float top=max(0.,dot(normalize(vNormal),mat3(viewMatrix)*normalize(vec3(-.53,.86,.24))));
            vec2 qRock=vec2(ground.x,ground.y+.37*ground.x);
            float strata=fleck(qRock*vec2(.013,.027));
            float crack=fleck(qRock*vec2(.037,.069)+strata);
            qRock+=vec2(17.*crack,28.*strata+9.*crack+2.*vein);
            float shelf=smoothstep(.35,.78,.43*strata+.37*crack+.2*vein);
            float face=.006+.73*pow(top,3.)*(.16+vein)*shelf;
            vec3 rock=vec3(.003)+uInks[1]*incision(qRock,face,vec3(3.7,.51,.93));
            vec3 dark=vec3(.004)+vec3(.56,.51,.46)*l*(.46*dust+.087);
            return mix(dark,rock,smoothstep(.06,.32,edge));
          }`,
      })})
      root.add(field)
      fields.push(field)
    }
  }
  return ()=>fields.forEach(release)
}

export async function tracks({site,gpu,root}:SiteRuntime) {
  const prints=Array.from({length:14},()=>new Vector4(0,0,0,0))
  const axes=prints.map(()=>new Vector4())
  const g=mergeGeometries(prints.map(()=>new PlaneGeometry(.16,.36).rotateX(-Math.PI/2)))
  const trail=new Mesh(g,new MeshBasicMaterial())
  trail.name='footprints'
  trail.frustumCulled=false
  await gpu.mesh(trail,{site,factory:ctx=>{
    ctx.uniforms.tracks={value:prints}
    ctx.uniforms.heading={value:axes}
    return {...plain(ctx),
      vertex:`uniform vec4 tracks[14],heading[14];
        out float fade;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
          int k=gl_VertexID/4;
          vec4 a=heading[k];
          p.xz=mat2(a.y,-a.x,a.x,a.y)*p.xz;
          p.y=dot(a.zw,p.xz);
          p+=tracks[k].xyz;
          fade=tracks[k].w;
        }`,
      discard:`in float fade;
        bool clipped(){ return distance(vUv,vec2(.5))>.5*fade; }`,
      surface:`vec3 surface(){
        float lip=smoothstep(.37,.48,length(vUv-.5)/fade);
        return vec3(.002)+vec3(.12,.10,.077)*max(0.,vUv.x-.5)*lip;
      }`,
    }
  }})
  root.add(trail)
  let next=0, foot=0
  function step(seconds:number,x:number,z:number,dx:number,dz:number,stride:number) {
    for(const p of prints) p.w=Math.max(0,p.w-seconds*.32)
    const k=Math.floor(stride/Math.PI)
    if(k===foot || !stride) return
    foot=k
    const speed=Math.hypot(dx,dz), side=k%2 ? .14 : -.14
    x+=dz*side/speed
    z-=dx*side/speed
    const {height,normal:n}=window.dreamlands.game!.terrain.sample('surface',x+site.origin[0],z+site.origin[2])
    prints[next].set(x,height-site.origin[1]+.018,z,1)
    axes[next].set(dx/speed,dz/speed,-n[0]/n[1],-n[2]/n[1])
    next=(next+1)%prints.length
  }
  return {step,dispose(){release(trail)}}
}
