import { GLSL3, HalfFloatType, RawShaderMaterial, WebGLRenderTarget } from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import type { RenderPass } from '../../render/graph.ts'
import { screenVertex } from '../../render/shaders.ts'

// Oil, crew and traveller keep their shared materials. The far side has two
// spot colours, the red of its fires and the blue of the earth.
export function print() {
  const paper=new WebGLRenderTarget(1,1,{type:HalfFloatType,depthBuffer:false})
  const shader=new RawShaderMaterial({
    glslVersion:GLSL3,depthTest:false,depthWrite:false,vertexShader:screenVertex,
    uniforms:{image:{value:null}},
    fragmentShader:`
      precision highp float;
      uniform highp sampler2D image;
      in vec2 vUv;
      out vec4 frag;
      void main() {
        vec4 c=texture(image,vUv);
        float fire=max(0.,c.r-max(c.g,c.b)*1.26-.013);
        float cold=max(0.,c.b-max(c.r,c.g)*1.18-.02);
        float light=dot(c.rgb-vec3(fire,0.,cold),vec3(.24,.64,.12));
        vec3 paper=mix(vec3(1.),vec3(1.1,.66,.30),min(1.,fire));
        frag=vec4(light*paper+fire*vec3(1.,.025+.10*smoothstep(.6,2.6,fire),.01)+cold*vec3(.06,.38,1.),c.a);
      }`,
  })
  const quad=new FullScreenQuad(shader)
  let release:(()=>void)|undefined
  const pass:RenderPass={
    stage:'post',
    setSize(){release?.();release=undefined},
    render({gpu,frame,input,renderer,targets}) {
      if(frame!=='moon') return
      const {width,height}=targets.colour
      if(!release) {
        paper.setSize(width,height)
        release=gpu.queue.reserve('targets',width*height*8)
      }
      shader.uniforms.image.value=input
      renderer.setRenderTarget(paper)
      quad.render(renderer)
      return paper.texture
    },
    dispose(){release?.();paper.dispose();shader.dispose();quad.dispose()},
  }
  const {passes}=window.dreamlands.graph
  passes.push(pass)
  return ()=>{passes.splice(passes.indexOf(pass),1);pass.dispose()}
}
