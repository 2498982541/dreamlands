import {
  DoubleSide, GLSL3, HalfFloatType, LinearMipmapLinearFilter, RawShaderMaterial, RepeatWrapping,
  Mesh, Scene, WebGLRenderTarget, type Texture,
} from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { bands, modes, phase, samples as size } from '../../../content/world/waves.ts'
import coast from '../../../content/world/coast.json' with { type: 'json' }
import { bind, cityClip, type Fields } from '../../terrain/shader.ts'
import { hold, keel, mist, trail } from '../../vehicles/water.ts'
import type { Frame, RenderExtension } from '../graph.ts'
import type { MaterialFactory } from '../material.ts'
import { fall, surface } from '../realms/water.ts'
import type { Resources } from '../resources.ts'
import { screenVertex } from '../shaders.ts'

const b = coast.brink
export const edge = `
  float brink(float z) {
    float d=z-${b.z}.;
    return ${b.x}.+d*d/${b.radius * 2}.;
  }
`

// Height, its two spatial derivatives, and the sum of the steepnesses
// at a crest. Average all four before constructing a distant normal.
function spectrum(gpu:Resources) {
  const layers=bands.map(({span,waves})=>{
    const target=new WebGLRenderTarget(size,size,{
      type:HalfFloatType, depthBuffer:false, wrapS:RepeatWrapping, wrapT:RepeatWrapping,
      generateMipmaps:true, minFilter:LinearMipmapLinearFilter,
    })
    const terms=new Float32Array(modes*4)
    waves.forEach(({x,z,amplitude},i)=>terms.set([x,z,amplitude],4*i))
    return {target,terms,span,waves}
  })
  const free=gpu.queue.reserve('targets',layers.length*8*(4*size*size-1)/3)
  const frequency={value:0}, spectrum={value:layers[0].terms}
  const shader=new RawShaderMaterial({
    glslVersion:GLSL3, uniforms:{frequency,spectrum}, vertexShader:screenVertex,
    depthTest:false,depthWrite:false,fragmentShader:`
      precision highp float;
      in vec2 vUv;
      uniform float frequency;
      uniform vec4 spectrum[${modes}];
      out vec4 frag;
      void main(){
        vec4 sum=vec4(0.);
        for(int i=0;i<${modes};i++){
          vec4 w=spectrum[i];
          vec2 k=w.xy*frequency;
          float a=dot(w.xy,vUv)*6.2831853+w.w;
          float h=w.z*sin(a);
          sum+=vec4(h,k*(w.z*cos(a)),h*length(k));
        }
        frag=sum;
      }`,
  })
  const quad=new FullScreenQuad(shader)
  const clock={value:0}
  Object.assign(gpu.frame,{uTide:clock,uSwell:{value:layers[0].target.texture},
    uChop:{value:layers[1].target.texture},uRipple:{value:layers[2].target.texture},
    uCapillary:{value:layers[3].target.texture}})
  return {
    shader,
    render({frame,renderer,uniforms,site}:Frame) {
      const t=phase(site.id==='_ships' ? uniforms.uTime.value/30 : uniforms.uWaveTime.value,frame==='moon')
      clock.value=t
      for(const {target,terms,span,waves} of layers){
        for(let i=0;i<modes;i++) terms[4*i+3]=(waves[i].phase-t*waves[i].omega)%(2*Math.PI)
        frequency.value=2*Math.PI/span
        spectrum.value=terms
        renderer.setRenderTarget(target)
        quad.render(renderer)
      }
    },
    dispose(){
      for(const {target} of layers) target.dispose()
      shader.dispose()
      quad.dispose()
      free()
    },
  }
}

const sheets=new WeakMap<object,Set<Mesh>>()

// Keep the water in visibility for depth, flow and reprojection. Take one
// reduced copy of the opaque scene before writing the displaced colour depth.
export default function install(gpu:Resources):RenderExtension {
  const meshes=new Set<Mesh>()
  sheets.set(gpu.frame.uTime,meshes)
  const waves=spectrum(gpu)
  const scene=new Scene()
  scene.matrixWorldAutoUpdate=false
  const behind=new WebGLRenderTarget(1,1,{type:HalfFloatType,depthBuffer:false})
  Object.assign(gpu.frame,{uBehind:{value:behind.texture}})
  const quad=new FullScreenQuad()
  const release=gpu.queue.reserve('geometry',60)
  let free:(()=>void)|undefined
  const colour={value:null as Texture|null}, opaque={value:null as Texture|null}
  const copy=new RawShaderMaterial({
    glslVersion:GLSL3,depthTest:false,depthWrite:false,vertexShader:screenVertex,uniforms:{...gpu.frame,colour,opaque},
    fragmentShader:`
      precision highp float;
      uniform highp sampler2D colour,opaque;
      in vec2 vUv;
      out vec4 frag;
      ${gpu.depth}
      void main(){frag=vec4(texture(colour,vUv).rgb,viewDistance(texture(opaque,vUv).r));}`,
  })
  quad.material=copy
  return {passes:[{
    stage:'shadow', setSize(){}, dispose:waves.dispose, screens:()=>[waves.shader,copy],
    render(f){
      if(f.site.id==='_ships' || meshes.size && (f.frame==='moon' || f.frame==='surface' || f.frame==='underworld')) waves.render(f)
    },
  },{
    stage:'reflection', setSize(){}, dispose(){},
    render({scene:world,targets}){
      for(const m of meshes) if(m.visible && m.parent!.visible) {
        m.visible=false
        scene.children.push(m)
      }
      // Transparent clouds test against the finished water depth. Three
      // draws them after the opaque sheets in this same scene.
      targets.colour.resolveDepthBuffer=!!scene.children.length
      if(scene.children.length) world.traverseVisible(m=>{
        if(m instanceof Mesh && m.material.transparent){
          m.visible=false
          scene.children.push(m)
        }
      })
    },
  },{
    stage:'water',
    setSize(w,h){
      free?.()
      free=undefined
      const scale=gpu.quality.water
      behind.setSize(Math.ceil(w*scale),Math.ceil(h*scale))
    },
    render({renderer,targets,camera}){
      if(!scene.children.length) return
      free??=gpu.queue.reserve('targets',behind.width*behind.height*8)
      colour.value=targets.colour.texture
      opaque.value=targets.colour.depthTexture
      renderer.setRenderTarget(behind)
      quad.render(renderer)
      targets.colour.resolveDepthBuffer=false
      for(const m of scene.children) m.visible=true
      renderer.setRenderTarget(targets.colour)
      renderer.render(scene,camera)
      scene.children.length=0
    },
    dispose(){
      sheets.delete(gpu.frame.uTime)
      free?.()
      release()
      behind.dispose()
      copy.dispose()
      quad.dispose()
    },
  }]}
}

const factors=`
  vec2 swellAt(vec2 p) {
    return (p+vec2(11.,12.)*sin(mat2(.009,.012,.014,-.008)*p))/${bands[0].span}.;
  }
  vec2 fetchAt(vec2 p,float depth) {
    #ifdef OIL
      float reach=.57, weight=1.;
    #else
      vec2 at=(p-edgeMin)/extent;
      vec2 scale=vec2(255.,65280.);
      float coast=32768.-dot(textureLod(uAreas,at,0.).rg,scale);
      float upwind=32768.-dot(textureLod(uAreas,at+vec2(-49.,102.)/extent,0.).rg,scale);
      float reach=smoothstep(18.,408.,coast)*smoothstep(-45.,105.,upwind);
      float weight=smoothstep(114.,324.,distance(p,vec2(1488.,6433.)))*smoothstep(0.,80.,p.x-brink(p.y));
    #endif
    return weight*vec2((.18+.82*reach)*smoothstep(0.,11.,depth),(.58+.42*reach)*smoothstep(0.,1.8,depth));
  }
`

export function water(kind:'sea'|'river'|'fall'|'oil'|'lake',fields:Fields):MaterialFactory {
  return ctx=>{
    const shared=bind(fields,ctx)
    const {object,uniforms}=ctx
    const grid=kind==='sea'||kind==='fall'||kind==='oil'
    const ocean=kind==='sea'||kind==='oil'
    if(grid) object.frustumCulled=false
    if(kind!=='fall') {
      const list=sheets.get(uniforms.uTime)!
      list.add(object)
      object.geometry.addEventListener('dispose',()=>list.delete(object))
    }
    Object.assign(uniforms,{trail,mist,keel,hold})
    const header=`
      #define ${kind.toUpperCase()}
      ${edge}
      ${shared}
      uniform highp sampler2D uSwell,uChop,uRipple,uCapillary;
      uniform vec3 uOrigin,uWorldEye;
      ${factors}
    `
    return {
      side:DoubleSide,
      vertex:`
        ${header}
        out float vLevel;
        out vec2 vFetch;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
          vFetch=vec2(0.);
          #if defined(SEA) || defined(FALL)
            p.z=clamp(uWorldEye.z+uv.y,-14336.,14336.);
            #ifdef FALL
              p.x=brink(p.z)-uv.x;
              t=vec3(0,-1,0);
            #else
              p.x=clamp(uWorldEye.x+uv.x,brink(p.z),20480.);
              t=vec3(-1,0,0);
            #endif
          #elif defined(OIL)
            p.xz=clamp(uWorldEye.xz+uv,edgeMin,edgeMin+extent);
          #elif defined(RIVER)
            t=vec3(uv.x,0.,uv.y);
            if(dot(uv,uv)==0.) t=vec3(0.,1.,0.);
          #endif
          vUv=p.xz;
          vChart=p.xz-uOrigin.xz;
          vLevel=p.y;
          ${ocean ? `
          float d=distance(uWorldEye.xz,p.xz);
          float bed=d<450.?heightAt(p.xz):y(groundAt(p.xz));
          vFetch=fetchAt(p.xz,-bed);
          if(d<340.){
            vec4 a=textureLod(uSwell,swellAt(p.xz),0.);
            vec4 b=textureLod(uChop,p.xz/${bands[1].span}.,0.);
            a*=vFetch.x*(1.-smoothstep(96.,340.,d));
            b*=vFetch.y*(1.-smoothstep(23.,72.,d));
            vec4 wave=a+b;
            float sheltered=1.-smoothstep(.18,.42,vFetch.x);
            float limited=tanh(wave.x/.135);
            float rate=1.-sheltered*limited*limited;
            p.y+=mix(wave.x,.135*limited,sheltered);
            // The visibility tangent carries the vertical rate per metre
            // of horizontal flow for water reprojection.
            t.y=-rate*dot(vec2(.44,-.9),a.yz*7.+b.yz*2.7);
            #ifdef OIL
              t.y*=.37;
            #endif
            n=normalize(vec3(-wave.y*rate,1.,-wave.z*rate));
          }` : ''}
        }`,
      discard:`
        ${header}
        ${cityClip(fields.frame) || 'uniform vec2 uResolution;'}
        in float vLevel;
        in vec2 vFetch;
        uniform vec4 keel;
        uniform vec2 hold;
        float depth;
        bool clipped(){
          ${kind==='sea'?`vec2 aboard=vUv-keel.xy;
          float along=abs(dot(aboard,keel.zw))/max(hold.x,1.);
          if(along<1. && abs(dot(aboard,vec2(-keel.w,keel.z)))<hold.y*(1.-along*along*along)) return true;`:''}
          ${fields.frame==='surface'?'if(cityHidden()) return true;':''}
          vec4 cell=groundAt(vUv);
          if(missing(vUv,cell) || nightfall(vUv)>=1.) return true;
          #ifdef FALL
            return false;
          #else
            vec4 local=patchAt(vUv);
            if(opened(local,cell)) return true;
            depth=vLevel-y(local.x<0.||local.x+local.y==510.?cell:local);
            if(local.x>=0. && local.x+local.y<510.) {
              // Follow the same metre triangles as contact on the bank.
              if(depth> -2. && depth<12.) {
                vec2 f=fract(vUv);
                bool se=f.x+f.y>1.;
                vec2 corner=floor(vUv)+(se ? 1. : 0.);
                float stepSize=se ? -1. : 1.;
                float a=heightAt(corner);
                vec2 b=vec2(heightAt(corner+vec2(stepSize,0.)),heightAt(corner+vec2(0.,stepSize)));
                depth=vLevel-a-dot(se ? 1.-f : f,b-a);
              }
            } else if(abs(depth)<24. || length(vView)<96.) depth=vLevel-heightAt(vUv);
            return depth<0.;
          #endif
        }`,
      surface:kind==='fall'?fall:surface,
    }
  }
}
