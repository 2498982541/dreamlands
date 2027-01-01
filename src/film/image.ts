import { CanvasTexture, FloatType, CustomBlending, GLSL3, HalfFloatType, OneFactor, RawShaderMaterial, Vector3, WebGLRenderTarget, type WebGLRenderer } from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { screenVertex } from '../render/shaders.ts'
import type { Frame } from '../render/graph.ts'
import type { Grade } from './shots.ts'

const precision = 'precision highp float; precision highp int; in vec2 vUv; out vec4 frag;'
// The game paints in display range and has no tone curve; only what would clip is rounded off.
const gradeGLSL = `
  uniform sampler2D source,overlay,halo;
  uniform vec3 balance;
  uniform float exposure,saturation,contrast,fade,grain,seed;
  vec3 rgb(ivec2 p) {
    vec3 c=texelFetch(source,p,0).rgb+textureLod(halo,(vec2(p)+.5)/vec2(textureSize(source,0)),0.).rgb*.07;
    c=max(vec3(0),c*balance*exposure);
    c=max(vec3(0),mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,saturation));
    c=pow(c,vec3(contrast));
    c=mix(c,.8+.2*tanh((c-.8)/.2),step(.8,c));
    c=mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
    vec4 o=texelFetch(overlay,p,0);
    c=mix(c,o.rgb,o.a)*fade;
    float n=fract(sin(dot(vec3(p,seed),vec3(12.9898,78.233,37.719)))*43758.5453)-.5;
    return clamp(c+n*grain,0.,1.);
  }
`
export interface Look { exposure: number; fade: number; frame: number }

export function image(renderer: WebGLRenderer, width: number, height: number, grade: Grade, grain: number, text: HTMLCanvasElement) {
  const sums = [0,1].map(()=>new WebGLRenderTarget(width,height,{type:FloatType,depthBuffer:false}))
  const packed = new WebGLRenderTarget(width,height,{depthBuffer:false})
  const overlay = new CanvasTexture(text)
  overlay.generateMipmaps = false
  const quad = (fragmentShader: string, uniforms: RawShaderMaterial['uniforms']) => {
    const material = new RawShaderMaterial({ glslVersion:GLSL3, vertexShader:screenVertex,
      fragmentShader:precision+fragmentShader, uniforms, depthTest:false, depthWrite:false })
    return new FullScreenQuad(material)
  }
  const mean = { source:{value:sums[0].texture}, previous:{value:sums[1].texture}, count:{value:0} }
  const add = quad(`
    uniform sampler2D source,previous;
    uniform float count;
    void main() {
      ivec2 p=ivec2(gl_FragCoord.xy);
      vec4 c=texelFetch(source,p,0);
      frag=count==0. ? c : (c+count*texelFetch(previous,p,0))/(count+1.);
    }
  `, mean)
  // Lamps and lit windows spill a little light into the lens, wide and faint.
  const levels = Array.from({length:7},(_,i)=>new WebGLRenderTarget(Math.max(2,width>>(i+1)),Math.max(2,height>>(i+1)),{type:HalfFloatType,depthBuffer:false}))
  const bright = quad(`
    uniform sampler2D source;
    void main() {
      ivec2 p=2*ivec2(gl_FragCoord.xy);
      vec3 sum=vec3(0);
      for (int i=0;i<4;i++) {
        vec3 c=min(max(texelFetch(source,p+ivec2(i&1,i>>1),0).rgb,0.),vec3(3.));
        sum+=c*smoothstep(.8,1.5,max(c.r,max(c.g,c.b)));
      }
      frag=vec4(sum*.25,1.);
    }
  `, { source:{value:null} })
  const spread = quad(`
    uniform sampler2D source;
    void main() {
      vec2 px=1./vec2(textureSize(source,0));
      vec3 c=4.*texture(source,vUv).rgb;
      for (int i=0;i<8;i++) {
        float a=float(i)*.7853982;
        c+=texture(source,vUv+px*vec2(cos(a),sin(a))*(1.+.41*float(i&1))).rgb*(2.-float(i&1));
      }
      frag=vec4(c/16.,1.);
    }
  `, { source:{value:null} })
  const additive = quad(`uniform sampler2D source; void main() { frag=vec4(texture(source,vUv).rgb,1.); }`, { source:{value:null} })
  Object.assign(additive.material,{ blending:CustomBlending, blendSrc:OneFactor, blendDst:OneFactor })
  function glow(from: WebGLRenderTarget) {
    const pass = (q: FullScreenQuad, source: WebGLRenderTarget, to: WebGLRenderTarget) => {
      (q.material as RawShaderMaterial).uniforms.source.value = source.texture
      renderer.setRenderTarget(to)
      q.render(renderer)
    }
    pass(bright,from,levels[0])
    for (let i=1;i<levels.length;i++) pass(spread,levels[i-1],levels[i])
    const clear = renderer.autoClear
    renderer.autoClear = false
    for (let i=levels.length-1;i>0;i--) pass(additive,levels[i],levels[i-1])
    renderer.autoClear = clear
  }
  const options = {
    halo:{value:levels[0].texture}, source:{value:sums[0].texture}, overlay:{value:overlay}, balance:{value:new Vector3(...grade.balance??[1,1,1])},
    exposure:{value:1}, saturation:{value:grade.saturation??1}, contrast:{value:grade.contrast??1},
    fade:{value:1}, grain:{value:grain}, seed:{value:0},
  }
  const display = quad(gradeGLSL+'void main() { frag=vec4(rgb(ivec2(gl_FragCoord.xy)),1.); }', options)
  // Ten bit 4:2:0, BT.709, video range: luma in the first two bytes, the chroma sample of a
  // 2×2 block in the other two (Cb in even columns, Cr in odd ones, even rows only).
  const pack = quad(gradeGLSL+`
    const vec3 luma=vec3(.2126,.7152,.0722);
    vec2 bytes(float n) { n=floor(n+.5); return vec2(mod(n,256.),floor(n/256.))/255.; }
    void main() {
      ivec2 p=ivec2(gl_FragCoord.xy);
      float y=dot(luma,rgb(p));
      vec2 uv=vec2(0.);
      if ((p.y & 1)==1) {
        ivec2 a=ivec2(p.x & ~1,p.y);
        vec3 avg=(rgb(a)+rgb(a+ivec2(1,0))+rgb(a-ivec2(0,1))+rgb(a+ivec2(1,-1)))*.25;
        float ly=dot(avg,luma);
        float c=(p.x & 1)==0 ? (avg.b-ly)/1.8556 : (avg.r-ly)/1.5748;
        uv=bytes(512.+896.*c);
      }
      frag=vec4(bytes(64.+876.*y),uv);
    }
  `, options)
  let count = 0
  function accumulate(frame: Frame) {
    const next = count%2
    mean.source.value = frame.input
    mean.previous.value = sums[1-next].texture
    mean.count.value = count++
    renderer.setRenderTarget(sums[next])
    add.render(renderer)
    options.source.value = sums[next].texture
  }
  const look = ({exposure,fade,frame}: Look) => {
    glow(sums[(count+1)%2])
    options.exposure.value = 2**exposure
    options.fade.value = fade
    options.seed.value = frame%997
  }
  function show(state: Look) {
    look(state)
    renderer.setRenderTarget(null)
    display.render(renderer)
  }
  const read = new Uint8Array(width*height*4), planes = new Uint16Array(width*height*3/2)
  /** yuv420p10le, rows from the top. */
  function planar(state: Look) {
    look(state)
    renderer.setRenderTarget(packed)
    pack.render(renderer)
    renderer.readRenderTargetPixels(packed,0,0,width,height,read)
    renderer.setRenderTarget(null)
    const size = width*height
    for (let y=0;y<height;y++) {
      // GL counts rows from the bottom; with an even height the chroma rows are its odd ones.
      const row = (height-1-y)*width
      for (let x=0;x<width;x++) {
        const a = 4*(row+x)
        planes[y*width+x] = read[a]|read[a+1]<<8
      }
      if (y&1) continue
      for (let x=0;x<width;x+=2) {
        const a = 4*(row+x), b = size+(y/2*width+x)/2
        planes[b] = read[a+2]|read[a+3]<<8
        planes[b+size/4] = read[a+6]|read[a+7]<<8
      }
    }
    return planes
  }
  return { reset() { count = 0 }, accumulate, show, planar, text() { overlay.needsUpdate = true },
    bytes: width*height*40 }
}
