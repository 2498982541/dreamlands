import type { Texture } from 'three'
import { estuary, grids, type Land } from './field.ts'
import { pageHeight, type PageCache } from './pages.ts'
import type { MaterialContext } from '../render/material.ts'

export interface Fields {
  frame: Land
  base: Texture
  area: Texture
  dusk: Texture
  pages: PageCache
}

export function cityClip(frame: Land) {
  return frame==='surface' ? `
    uniform highp sampler2D uCityDepth;
    uniform vec2 uResolution;
    uniform vec3 cityEye;
    bool cityHidden(){
      float wall=texture(uCityDepth,gl_FragCoord.xy/uResolution).r;
      return wall>0. && -vView.z>wall*1.004+.09;
    }` : ''
}

export function bind({ frame, base, area, dusk, pages }: Fields, { uniforms }: MaterialContext) {
  const { minX, minZ, step, width, height } = grids[frame]
  const patched = pages.data.length > 0
  uniforms.cityEye=uniforms.uWorldEye
  uniforms.edgeMin = { value: [minX,minZ] }
  uniforms.extent = { value: [width*step,height*step] }
  uniforms.uField = { value: base }
  uniforms.uDusk = { value: dusk }
  uniforms.uAreas = { value: area }
  if (patched) {
    uniforms.pageFocus={value:pages.focus}
    uniforms.uPages = { value: pages.texture }
    uniforms.uTags = { value: pages.tags }
    uniforms.uVisible = { value: pages.visible }
  }
  return `
    uniform highp sampler2D uField, uAreas, uDusk;
    float nightfall(vec2 p) {
      return ${frame === 'surface' ? 'texture(uDusk,(p+vec2(20480.,14336.))/(32.*vec2(textureSize(uDusk,0)))).r' : '0.'};
    }
    uniform vec2 edgeMin, extent;
    const float unit=${step}.;
    vec4 texel(ivec2 k){
      return round(texelFetch(uField,clamp(k,ivec2(0),textureSize(uField,0)-1),0)*255.);
    }
    float y(vec4 b){ return dot(b.xy,vec2(.125,32.))-3000.; }
    vec4 groundAt(vec2 pos){ return texel(ivec2(floor((pos-edgeMin)/unit))); }
    bool missing(vec2 pos,vec4 value){
      vec2 p=pos-edgeMin;
      return value.z>=128. || any(lessThan(p,vec2(0))) || any(greaterThanEqual(p,extent));
    }
    ${patched ? `
      uniform highp sampler2DArray uPages;
      uniform vec2 pageFocus;
      uniform int uTags[9];
      uniform uint uVisible[8];
      uniform highp sampler2D uEstuary;
      vec4 patchAt(vec2 pos,bool coarse){
        vec2 p=floor(pos+.5);
        ivec2 q=ivec2(floor(p/128.));
        ivec2 slot=ivec2(mod(vec2(q),3.));
        int s=slot.x+3*slot.y;
        if(coarse || uTags[s]!=(q.y+256)*512+q.x+256) {
          ${frame==='surface' ? `
          ivec2 k=ivec2(floor((pos-vec2(${estuary.x}.,${estuary.z}.))/${estuary.step}.+.5));
          if(textureSize(uEstuary,0).x>1 && all(greaterThanEqual(k,ivec2(0))) && all(lessThan(k,ivec2(${estuary.size}))))
            return round(texelFetch(uEstuary,k,0)*255.);` : ''}
          return vec4(-1.);
        }
        return round(texelFetch(uPages,ivec3(ivec2(p)-128*q,s),0)*255.);
      }
      vec4 patchAt(vec2 pos){ return patchAt(pos,false); }
      bool opened(vec4 page,vec4 base){
        if(page.z<0.) {
          if(mod(base.z,16.)!=15.) return false;
          uint owner=uint(base.w);
          return (uVisible[owner>>5u]&(1u<<(owner&31u)))!=0u;
        }
        uint owner=uint(page.w);
        return page.z>=128. && (uVisible[owner>>5u]&(1u<<(owner&31u)))!=0u;
      }` : `
      vec4 patchAt(vec2 pos){ return vec4(-1.); }
      bool opened(vec4 page,vec4 base){ return false; }`}
    // The share of cut samples round a point. Its half contour leaves straight
    // edges where they were and runs aslant where whole metres made stairs.
    float cutAt(vec2 pos,vec4 base){
      vec2 k=floor(pos), f=pos-k;
      vec4 gone=vec4(opened(patchAt(k),base),opened(patchAt(k+vec2(1.,0.)),base),
                     opened(patchAt(k+vec2(0.,1.)),base),opened(patchAt(k+1.),base));
      return mix(mix(gone.x,gone.y,f.x),mix(gone.z,gone.w,f.x),f.y);
    }
    float bank(ivec2 k,vec2 f) {
      vec3 a=vec3(.5*(1.-f.x)*(1.-f.x),.5+f.x-f.x*f.x,.5*f.x*f.x);
      vec3 b=vec3(.5*(1.-f.y)*(1.-f.y),.5+f.y-f.y*f.y,.5*f.y*f.y);
      float h=0.;
      for(int j=0;j<3;j++){
        ivec2 r=k+ivec2(0,j-1);
        h+=b[j]*dot(a,vec3(y(texel(r-ivec2(1,0))),y(texel(r)),y(texel(r+ivec2(1,0)))));
      }
      return h;
    }
    float baseHeight(vec2 pos){
      vec2 q=(pos-edgeMin)/unit;
      ivec2 k=ivec2(floor(q-.5));
      vec2 f=fract(q-.5);
      float a=y(texel(k));
      if(f.x+f.y>0.){
        float b=y(texel(k+ivec2(1,0))),c=y(texel(k+ivec2(0,1)));
        if(f.x+f.y<=1.) a+=dot(f,vec2(b-a,c-a));
        else{
          float d=y(texel(k+1));
          a=d+dot(1.-f,vec2(c-d,b-d));
        }
      }
      if(a<=-24.) return a;
      float wet=mod(floor(groundAt(pos).z/16.),8.)/7.;
      float weight=max(1.-smoothstep(12.,24.,a),smoothstep(.5,5./6.,wet));
      if(weight==0.) return a;
      return mix(a,bank(ivec2(floor(q)),fract(q)),smoothstep(-24.,-12.,a)*weight);
    }
    float heightAt(vec2 pos) {
      ${patched ? pageHeight : 'return baseHeight(pos);'}
    }`
}
