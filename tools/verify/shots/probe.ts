import { FloatType, GLSL3, RawShaderMaterial, WebGLRenderTarget } from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { depthGLSL } from '../../../src/render/depth.ts'
import { screenVertex } from '../../../src/render/shaders.ts'
import { clearVisibility, sampleCounts, targets } from '../../../src/render/targets.ts'

// Use production targets, resolve, and depth include. Sample both D32F textures in
// a shader because WebGL cannot read back DEPTH_COMPONENT with readPixels.
export function probe() {
  const { graph, camera } = window.dreamlands
  const { renderer, uniforms } = graph
  const gl = renderer.getContext() as WebGL2RenderingContext
  const extension = gl.getExtension('WEBGL_debug_renderer_info')!
  const gpu = gl.getParameter(extension.UNMASKED_RENDERER_WEBGL)
  const reversed = renderer.capabilities.reversedDepthBuffer
  const { visibility, colour, id, distance, surface } = targets(8,8,4)
  const read = new WebGLRenderTarget(4,1,{ type: FloatType, depthBuffer: false })
  const metres = { value: 1 }
  const draw = (fragmentShader: string) => new RawShaderMaterial({
    glslVersion: GLSL3, uniforms: { metres, projection: { value: camera.projectionMatrix } },
    vertexShader: `
      in vec3 position;
      uniform float metres;
      uniform mat4 projection;
      void main() {
        vec4 p = projection * vec4(0.,0.,-metres,1.);
        gl_Position = vec4(position.xy*p.w, p.zw);
      }`,
    fragmentShader: 'precision highp float; precision highp int; uniform float metres;\n' + fragmentShader,
  })
  const vis = draw(`
    layout(location=0) out uint id;
    layout(location=1) out float d;
    layout(location=2) out vec4 surface;
    layout(location=3) out vec4 motion;
    void main() { motion=vec4(0.); id=0xfedcba98u; d=metres; surface=vec4(-.5,.25,.75,-1.); }`)
  const lit = draw('out vec4 hdr; void main() { hdr=vec4(2.5,.125,.75,1.); }')
  const inspect = new RawShaderMaterial({
    glslVersion: GLSL3, vertexShader: screenVertex, depthTest: false, depthWrite: false,
    uniforms: {
      ...uniforms, ids: { value: id }, distances: { value: distance }, vectors: { value: surface },
      hdr: { value: colour.texture }, da: { value: visibility.depthTexture }, db: { value: colour.depthTexture },
    },
    fragmentShader: `
      precision highp float;
      precision highp int;
      uniform highp usampler2D ids;
      uniform highp sampler2D distances, vectors, hdr, da, db;
      out vec4 result;
      ${depthGLSL(reversed)}
      void main() {
        ivec2 p = ivec2(4);
        float z = texelFetch(da,p,0).r;
        float w = texelFetch(db,p,0).r;
        uint id = texelFetch(ids,p,0).r;
        int x = int(gl_FragCoord.x);
        if (x==0) result = vec4(float(id>>16), float(id&65535u), texelFetch(distances,p,0).r, viewDistance(z));
        if (x==1) result = texelFetch(vectors,p,0);
        if (x==2) result = texelFetch(hdr,p,0);
        if (x==3) result = vec4(z,w,viewDistance(w),-fromDepth(vec2(.5),z).z);
      }`,
  })
  const quad = new FullScreenQuad(vis)
  const results = []
  for (const d of [1,1000,16000,60000]) {
    metres.value = d
    for (const target of [visibility, colour]) {
      renderer.setRenderTarget(target)
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
        throw new Error('Incomplete framebuffer')
      const depth = (param: number) => gl.getFramebufferAttachmentParameter(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, param)
      if (depth(gl.FRAMEBUFFER_ATTACHMENT_COMPONENT_TYPE) !== gl.FLOAT ||
          depth(gl.FRAMEBUFFER_ATTACHMENT_DEPTH_SIZE) !== 32 || gl.getParameter(gl.SAMPLES) !== target.samples)
        throw new Error('Wrong depth or sample count')
      if (target === visibility) clearVisibility(renderer)
      else renderer.clear()
      quad.material = target === visibility ? vis : lit
      quad.render(renderer)
    }
    quad.material = inspect
    renderer.setRenderTarget(read)
    quad.render(renderer)
    const pixels = new Float32Array(16)
    renderer.readRenderTargetPixels(read,0,0,4,1,pixels)
    results.push({ d, pixels: Array.from(pixels) })
  }
  renderer.setRenderTarget(null)
  for (const resource of [vis,lit,inspect,visibility,colour,read,quad]) resource.dispose()
  return { gpu, reversed, samples: sampleCounts(gl), results, error: gl.getError() }
}

export function timings() {
  const { graph, scene, camera } = window.dreamlands
  const { renderer } = graph
  const gl = renderer.getContext()
  const pixel = new Uint8Array(4)
  function measure(both: boolean) {
    window.transfers.push({ buffers: 0, textures: 0 })
    renderer.info.reset()
    const start = performance.now()
    graph.render(scene,camera,window.dreamlands.viewpoint(),both)
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    return performance.now()-start
  }
  measure(false)
  measure(true)
  const colour = [], both = []
  for (let i=0; i<8; i++) {
    if (i%2) colour.push(measure(false))
    both.push(measure(true))
    if (!(i%2)) colour.push(measure(false))
  }
  return { colour, both }
}
