import { FloatType, GLSL3, RawShaderMaterial, WebGLRenderTarget } from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { strokePeriod } from '../../../src/core/mesh.ts'
import { cuts } from '../../../src/render/realms/engraving.ts'
import { screenVertex } from '../../../src/render/shaders.ts'

// Integrate the production pulse pair over constant-tone squares. Columns
// straddle three octave boundaries, rows rotate both families simultaneously.
export function toneError() {
  const { renderer, gpu } = window.dreamlands.graph
  const side = 128, width = 9*side, height = 5*side
  const target = new WebGLRenderTarget(width,height,{ type: FloatType, depthBuffer: false })
  const release = gpu.queue.reserve('targets',width*height*16)
  const material = new RawShaderMaterial({
    glslVersion: GLSL3, depthTest: false, depthWrite: false, vertexShader: screenVertex,
    fragmentShader: `
      precision highp float;
      const float period = ${strokePeriod};
      ${cuts}
      out vec4 result;
      void main() {
        vec2 tile = floor(gl_FragCoord.xy/${side}.);
        float angle = tile.y*.39;
        float s = sin(angle), c = cos(angle);
        float k = floor(tile.x/3.)-1.+(mod(tile.x,3.)-1.)*.16;
        vec2 q = mat2(c,-s,s,c)*gl_FragCoord.xy*(period/(3.36*exp2(k)));
        result = vec4(hatch(q,.07,3.36),hatch(q,.34,3.36),hatch(q,.55,3.36),hatch(q,.83,3.36));
      }`,
  })
  const quad = new FullScreenQuad(material)
  renderer.setRenderTarget(target)
  quad.render(renderer)
  const pixels = new Float32Array(width*height*4)
  renderer.readRenderTargetPixels(target,0,0,width,height,pixels)
  renderer.setRenderTarget(null)
  target.dispose()
  release()
  material.dispose()
  quad.dispose()
  let worst = 0
  for (let y=0; y<height; y+=side) for (let x=0; x<width; x+=side) {
    for (const [channel,duty] of [.07,.34,.55,.83].entries()) {
      let sum = 0
      for (let j=y; j<y+side; j++) for (let i=x; i<x+side; i++) sum += pixels[(j*width+i)*4+channel]
      worst = Math.max(worst,Math.abs(sum/(side*side)-duty)*100)
    }
  }
  return worst
}
