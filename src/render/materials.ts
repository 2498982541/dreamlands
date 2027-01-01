import { ExternalTexture } from 'three'
import catalogue from '../../content/materials.json' with { type:'json' }
import { loadBinary } from '../stream/binary.ts'
import { arrayUnits, fallbackSide, materials, materialSide, names } from './material-layout.ts'
import type { Resources } from './resources.ts'

export { materials, lowMaterialMip, type MaterialName } from './material-layout.ts'

const anisotropy = 4

export async function openMaterials(gpu: Resources, firstMip=0): Promise<void> {
  const {renderer,queue,frame}=gpu
  const gl=renderer.getContext() as WebGL2RenderingContext
  const target=gl.TEXTURE_2D_ARRAY
  const bc=gl.getExtension('EXT_texture_compression_bptc')
  const filter=gl.getExtension('EXT_texture_filter_anisotropic')
  const formats=bc ? [bc.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT,bc.COMPRESSED_RGBA_BPTC_UNORM_EXT] :
    [gl.SRGB8_ALPHA8,gl.RGBA8]
  const side=(bc ? materialSide : fallbackSide)>>firstMip
  const units=names.flatMap(name=>{
    const {top,tail}=arrayUnits(name,!!bc)
    return (firstMip ? [tail] : [...top,tail]).map(unit=>({...unit,layer:materials[name].layer}))
  })
  const bytes=units.reduce((total,unit)=>total+unit.bytes,0)/formats.length
  const handles=formats.map((format,index)=>{
    const handle=gl.createTexture()
    const texture=new ExternalTexture(handle)
    const uniform=index ? frame.uMatRelief : frame.uMatColour
    uniform.value=texture
    // Three's layer updates upload every mip of a layer at once (>1 MB).
    // Own the storage so even the largest mip can be sent in two strips.
    void queue.schedule(0,()=>{
      renderer.state.bindTexture(target,handle)
      gl.texStorage3D(target,1+Math.log2(side),format,side,side,names.length)
      gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
      if (filter) gl.texParameterf(target,filter.TEXTURE_MAX_ANISOTROPY_EXT,anisotropy)
      renderer.state.unbindTexture()
      const release=queue.reserve('textures',bytes)
      texture.addEventListener('dispose',()=>{
        gl.deleteTexture(handle)
        release()
      })
    })
    return handle
  })
  await Promise.all(units.map(async ({layer,path,bytes,parts})=>{
    const data=await loadBinary('/materials/'+path)
    if (data.byteLength!==bytes) throw Error('Invalid material unit '+path)
    await queue.schedule(bytes,()=>{
      renderer.state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
      renderer.state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
      let offset=0
      for (const {map,level,y,width,rows,bytes} of parts) {
        renderer.state.bindTexture(target,handles[map])
        const slice=new Uint8Array(data,offset,bytes)
        if (bc) gl.compressedTexSubImage3D(target,level-firstMip,0,y,layer,width,rows,1,formats[map],slice)
        else gl.texSubImage3D(target,level-firstMip,0,y,layer,width,rows,1,gl.RGBA,gl.UNSIGNED_BYTE,slice)
        offset+=bytes
      }
      renderer.state.unbindTexture()
    })
  }))
}

// [0,0] permits rotation, [0,1] translation only, positive pairs are whole bond steps.
const shifts=names.map(name=>'vec2('+catalogue.materials[name].shift.join(',')+')')
const strata=materials.strata.layer

// Invoke in uniform control flow, with continuous metre coordinates. The colour
// sampler linearises sRGB before filtering. Cavity is one on an exposed face.
export const matterGLSL = `
#ifndef DREAM_MATTER
#define DREAM_MATTER
struct Matter { vec3 colour; float height; vec3 normal; float rough; float cavity; };
uniform highp sampler2DArray uMatColour, uMatRelief;
uniform float uMatMetres[${names.length}];
const vec2 matShift[${names.length}]=vec2[](${shifts.join(',')});

vec3 matSeed(vec2 cell) {
  uvec3 h=uvec3(ivec3(cell.xyx))*uvec3(1597334677u,3812015801u,2798796415u);
  h=(h^h.yzx)*uvec3(2246822519u,3266489917u,2654435761u);
  return vec3((h^h.zxy)>>8u)*(1./16777216.);
}

// Weathering stays legible after the individual stones fall below a pixel.
float matWeather(vec2 p) {
  vec2 i=floor(p),d=fract(p),f=smoothstep(vec2(0.),vec2(1.),d);
  vec2 x=vec2(1,0),y=vec2(0,1);
  return 2.*mix(mix(dot(matSeed(i).xy-.5,d),dot(matSeed(i+x).xy-.5,d-x),f.x),
                mix(dot(matSeed(i+y).xy-.5,d-y),dot(matSeed(i+1.).xy-.5,d-1.),f.x),f.y);
}

Matter matRead(int layer,vec2 uv,vec2 dx,vec2 dy) {
  vec3 p=vec3(uv,float(layer));
  vec4 c=textureGrad(uMatColour,p,dx,dy);
  vec4 r=textureGrad(uMatRelief,p,dx,dy);
  vec2 n=r.xy*2.-1.;
  return Matter(c.rgb,c.a,vec3(n,sqrt(max(.001,1.-dot(n,n)))),r.b,r.a);
}

Matter matStamp(int layer,vec2 uv,vec2 dx,vec2 dy,vec3 seed,vec2 steps) {
  mat2 turn=mat2(1.);
  vec2 shift=seed.xy;
  if(steps.x>0.) {
    // A single marble course also advances the origin by half a block.
    bool marble=layer==${materials.marble.layer} || layer==${materials.lichenMarble.layer};
    shift=(floor(steps*shift)+(marble && seed.z>.5 ? .5 : 0.))/steps;
  } else if(steps.y==0.) {
    // Rock ledges keep their bedding plane.
    vec2 axis=layer!=${strata} && seed.z<.5 ? vec2(0,1) : vec2(1,0);
    axis*=fract(seed.z*2.)<.5 ? 1. : -1.;
    turn=mat2(axis,vec2(-axis.y,axis.x));
  }
  Matter m=matRead(layer,turn*uv+shift,turn*dx,turn*dy);
  m.normal.xy=m.normal.xy*turn;
  return m;
}

// Chart coordinates and their derivatives apart: world metres are too coarse to difference.
Matter matterAt(int layer,vec2 metres,vec2 across,vec2 down) {
  float size=uMatMetres[layer];
  vec2 dx=across/size,dy=down/size,uv=metres/size;
  float footprint=max(length(dx),length(dy));
  vec2 steps=matShift[layer];
  // A simplex has three contributing stamps. Raise their barycentric weights
  // so gravel keeps a silhouette instead of dissolving into a double image.
  vec2 p=mat2(1.,0.,-.57735027,1.15470054)*uv*1.37;
  vec2 base=floor(p), f=p-base;
  float flip=step(1.,f.x+f.y);
  vec2 a=base+flip,b=base+vec2(1,0),c=base+vec2(0,1);
  vec2 v=mix(f,1.-f.yx,flip);
  vec3 w=vec3(1.-v.x-v.y,v);
  float fade=1.-smoothstep(.05,.23,footprint);
  // A stamp that hardly shows is not read. Its weight reaches zero before that.
  w=max(vec3(0.),w-.22);
  w/=dot(w,vec3(1.));
  vec3 A=matSeed(a), B=matSeed(b), C=matSeed(c);
  Matter x=Matter(vec3(0.),0.,vec3(0.),0.,0.),y=x,z=x;
  if(w.x>0.) x=matStamp(layer,uv,dx,dy,A,steps);
  if(w.y>0.) y=matStamp(layer,uv,dx,dy,B,steps);
  if(w.z>0.) z=matStamp(layer,uv,dx,dy,C,steps);
  vec3 t=w*mix(vec3(1.),w*w,fade)*(.35+vec3(x.height,y.height,z.height));
  t/=dot(t,vec3(1));
  Matter m;
  m.colour=mat3(x.colour,y.colour,z.colour)*t;
  m.normal=mat3(x.normal,y.normal,z.normal)*t;
  m.height=dot(vec3(x.height,y.height,z.height),t);
  m.rough=dot(vec3(x.rough,y.rough,z.rough),t);
  m.cavity=dot(vec3(x.cavity,y.cavity,z.cavity),t);
  float tone=dot(w,vec3(A.x,B.x,C.x))-.5;
  float broad=1.-smoothstep(.65,2.6,footprint*size);
  if(broad>0.) broad*=matWeather(mat2(.128,.061,-.061,.128)*metres+float(layer)*13.);
  m.colour*=1.+.28*tone*fade+.21*broad;
  // Keep the fine grain isotropic even on dressed or brushed surfaces.
  float close=1.-smoothstep(.002,.012,footprint*size);
  if(close>0.) {
    const float rate=3.71;
    Matter grain=matRead(${materials.terracotta.layer},metres*rate,dx*(rate*size),dy*(rate*size));
    close*=smoothstep(.14,.58,m.rough);
    m.colour*=1.+close*1.1*(grain.colour.g-.14);
    m.normal.xy+=grain.normal.xy*(close*.42);
    m.rough+=close*.25*(grain.rough-.66);
  }
  m.colour=clamp(m.colour,.02,.85);
  m.normal=normalize(m.normal);
  m.rough=clamp(m.rough,.12,1.);
  return m;
}

Matter matter(int layer,vec2 metres) { return matterAt(layer,metres,dFdx(metres),dFdy(metres)); }

Matter blend(Matter a,Matter b,float share) {
  float t=smoothstep(-.17,.17,share*2.-1.+.82*(b.height-a.height));
  return Matter(mix(a.colour,b.colour,t),mix(a.height,b.height,t),
    normalize(mix(a.normal,b.normal,t)),mix(a.rough,b.rough,t),mix(a.cavity,b.cavity,t));
}
#endif
`
