import { stableId } from '../core/random.ts'
import { loadBinary } from '../stream/binary.ts'
import { DataArrayTexture, DoubleSide, Float32BufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicMaterial,
  RGIntegerFormat, UnsignedIntType } from 'three'
import type { SiteDef } from '../core/site.ts'
import type { MaterialFactory } from '../render/material.ts'
import { realmGLSL, tools } from '../render/realms/index.ts'
import type { Resources } from '../render/resources.ts'
import { pageHeight, pageSize, pageWidth, type Atlas, type Family } from './data.ts'

// Pull each variant's own triangle list. All eight costumes can share a draw
// without skinning, matrix uploads or a material switch per character.
// The pages of a family are one array: the people's ten and the light they stand in would pass the
// card's sixteen texture units.
export function factory(pages:DataArrayTexture,poses:Float32Array,family:Family):MaterialFactory {
  return ({uniforms})=>{
    uniforms.travelDelta={value:new Float32Array(poses.length/16*3)}
    uniforms.poses={value:poses}
    uniforms.carvedWeight={value:0}
    uniforms.tool={value:family==='people' ? tools.cloth : tools.fur}
    uniforms.pages={value:pages}
    return {
      objectId:family==='cat' ? `vInk==1 ? ${stableId('traveller/cats')}u : uId` : undefined,
      side:DoubleSide,discard:'bool clipped(){return false;}',
      vertex:`
      uniform vec3 travelDelta[${poses.length/16}];
      uniform vec4 poses[${poses.length/4}];
      uniform highp usampler2DArray pages;
      uvec2 readPage(int i){
        return texelFetch(pages,ivec3(i%${pageWidth},i%${pageSize}/${pageWidth},i/${pageSize}),0).xy;
      }
      vec2 pair(uint u){return vec2(int(u<<16)>>16,int(u)>>16)/8192.;}
      vec2 oct(uint u){return vec2(u&255u,(u>>8)&255u)/127.5-1.;}
      mat2 yaw(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
      void deform(inout vec3 p,inout vec3 n,inout vec3 t){
        #ifdef MOTION_PASS
          velocity=travelDelta[gl_InstanceID];
        #endif
        int i=gl_InstanceID*4;
        vec4 at=poses[i], clip=poses[i+1], style=poses[i+2], head=poses[i+3];
        int k=int(clip.w)+2*min(gl_VertexID,int(style.x)-1);
        uvec2 vert=readPage(k), stroke=readPage(k+1);
        uvec2 a=readPage(int(clip.x)+int(vert.x)), b=readPage(int(clip.y)+int(vert.x));
        p=mix(vec3(pair(a.x),pair(a.y).x),vec3(pair(b.x),pair(b.y).x),clip.z);
        n=normalize(mix(octDecode(oct(a.y>>16)),octDecode(oct(b.y>>16)),clip.z));
        t=octDecode(oct(stroke.y));
        vChart=pair(stroke.x);
        vec4 pigment=vec4(vert.y&255u,(vert.y>>8)&255u,(vert.y>>16)&255u,vert.y>>24)/255.;
        vColour=pigment.rgb;
        float dye=style.z;
        ${family==='cat' ? 'if(dye>=20.) { vInk=1; dye-=20.; }' : ''}
        ${family==='people' ? `// Old people: their dark hair has gone grey.
        if(dye>5.) {
          dye-=10.;
          if((stroke.y>>16)==2u) vColour=vec3(.36,.34,.31)+vColour*1.6;
        }
        // Country people wear undyed wool, a shade of their city cousins' colours.
        if(dye>1. && (stroke.y>>16)==1u) {
          dye-=2.;
          vColour=mix(vec3(dot(vColour,vec3(.32,.52,.16))),vColour,.34)*vec3(1.02,.86,.66);
        }` : ''}
        if((stroke.y>>16)==1u${family==='cat' ? ' && abs(dye)<1.' : ''}) vColour*=vec3(1.+dye,1.,1.-dye);
        ${family==='camel' ? `
        if((stroke.y>>16)==0u) vColour*=vec3(1.+dye*.52,1.+dye*.7,1.+dye*.91);
        else if(dye<-.11) vColour.rgb=vColour.bgr;` : ''}
        ${family==='cat' ? `// Coats laid over the white fur, with stripes.
        float coat=dye>8. ? dye-10. : dye;
        float band=float(stroke.y>>16);
        if(coat>1. && band>1.) {
          float stripe=.56+.56*smoothstep(85.,193.,band);
          vColour*=(coat<1.5 ? vec3(.86,.38,.10) : vec3(.36,.25,.16))*stripe;
        }` : ''}
        mat2 gaze=yaw(head.w*pigment.a);
        p.xz=head.yz+gaze*(p.xz-head.yz);
        n.xz=gaze*n.xz; t.xz=gaze*t.xz;
        ${family==='camel' || family==='zebra' || family==='cat' ? `mat2 tilt=yaw(-head.x);
        p.yz=tilt*p.yz; n.yz=tilt*n.yz; t.yz=tilt*t.yz;` : ''}
        mat2 bank=yaw(style.w);
        p.xy=bank*p.xy; n.xy=bank*n.xy; t.xy=bank*t.xy;
        mat2 turn=yaw(at.w);
        p.xz=turn*p.xz; n.xz=turn*n.xz; t.xz=turn*t.xz;
        t=normalize(t-dot(n,t)*n+.0001*cross(n,vec3(.3,.1,.7)));
        p=p*style.y+at.xyz;
      }`,
      surface:realmGLSL+`
        uniform float carvedWeight;
        vec3 surface(){
          vec3 n=normalize(vNormal), t=normalize(vFlow);
          settle();
          gloom=carvedWeight;
          Matter m=Matter(vColour,.5,vec3(0.,0.,1.),.8,1.);
          // A few long strokes down the folds, none on skin.
          brush=vColour.r>1.25*vColour.g && vColour.g>1.1*vColour.b && vColour.b>.12 ? 0. : .55;
          ridge=0.;
          vec3 colour=lightUp(m,n,n,t,vChart*vec2(.45,1.));
          ${family==='cat' ? `if(vInk==1){
            float rim=1.-abs(dot(normalize(vView),n));
            colour+=vec3(.53,.72,1.)*(.057+.51*rim*rim)+.21*vColour;
          }` : ''}
          return aired(colour);
        }
      `,
    }
  }
}

async function sheets(gpu:Resources,family:Family) {
  const url='/life/'+family
  const atlas:Atlas=await (await fetch(url+'.json')).json()
  const data=new Uint32Array(2*pageSize*atlas.pages)
  const pages=new DataArrayTexture(data,pageWidth,pageHeight,atlas.pages)
  pages.format=RGIntegerFormat
  pages.type=UnsignedIntType
  pages.addEventListener('dispose',gpu.queue.reserve('textures',data.byteLength))
  // One page is one upload.
  await Promise.all(Array.from({length:atlas.pages},async (_,i)=>{
    const bytes=await loadBinary(url+i+'.bin')
    data.set(new Uint32Array(bytes),2*pageSize*i)
    await gpu.queue.schedule(bytes.byteLength,()=>{
      pages.addLayerUpdate(i)
      pages.needsUpdate=true
      gpu.renderer.initTexture(pages)
    })
  }))
  return {atlas,pages}
}

// Street and road batches have different sight distances, but use the same poses.
const libraries=new WeakMap<Resources,Map<Family,{users:number; pages:ReturnType<typeof sheets>}>>()
export async function load(gpu:Resources,site:SiteDef,family:Family,capacity:number) {
  if(!libraries.has(gpu)) libraries.set(gpu,new Map())
  const library=libraries.get(gpu)!
  if(!library.has(family)) library.set(family,{users:0,pages:sheets(gpu,family)})
  const book=library.get(family)!
  book.users++
  const {atlas,pages}=await book.pages
  const levels=await Promise.all([0,1,2,3].map(async level=>{
    const limit=Math.max(...Object.values(atlas.models).map(m=>m.levels[level].count))
    const geometry=new InstancedBufferGeometry()
    geometry.setAttribute('position',new Float32BufferAttribute(new Float32Array(limit*3),3))
    geometry.instanceCount=0
    const mesh=new Mesh(geometry,new MeshBasicMaterial())
    mesh.name='life-'+family+'-'+level
    mesh.frustumCulled=false
    const poses=new Float32Array(capacity*16)
    const material=await gpu.mesh(mesh,{site,factory:factory(pages,poses,family)})
    return {mesh,poses,geometry,limit,material}
  }))
  return {levels,models:atlas.models,dispose(){
    for(const {mesh,geometry,material} of levels) {
      mesh.removeFromParent()
      geometry.dispose()
      material.dispose()
    }
    if(!--book.users) {
      library.delete(family)
      pages.dispose()
    }
  }}
}
