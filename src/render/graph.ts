import {
  GLSL3, RawShaderMaterial, Mesh, SkinnedMesh, type PerspectiveCamera, type Scene, type Texture, type WebGLRenderer,
} from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import type { FrameId, Vec3 } from '../core/frames.ts'
import type { RealmId, SiteDef } from '../core/site.ts'
import { hdrSamples, quality, type Quality } from '../core/quality.ts'
import { depthGLSL } from './depth.ts'
import { SurfaceMaterial, type MaterialFactory } from './material.ts'
import { resources, type Resources } from './resources.ts'
import { temporal } from './temporal.ts'
import { present, screenVertex } from './shaders.ts'
import { clearVisibility, sampleCounts, targetBytes, targets, type Targets } from './targets.ts'
import { frameUniforms, type FrameUniforms } from './uniforms.ts'

const stages = ['shadow','visibility','cascades','occlusion','reflection','sky','colour','water','clouds','post','temporal','present'] as const
type Stage = typeof stages[number]
type ExtensionStage = Exclude<Stage, 'visibility' | 'colour' | 'temporal' | 'present'>

export interface Viewpoint {
  frame: FrameId
  zone: string
  eye: Vec3
  site: SiteDef
}

export interface Frame extends Viewpoint {
  dome: boolean
  sky?: Mesh
  gpu: Resources
  renderer: WebGLRenderer
  scene: Scene
  camera: PerspectiveCamera
  targets: Targets
  uniforms: FrameUniforms
  depth: string
  input: Texture // resolved HDR, replaced by each pass that returns a texture
}

export interface RenderPass {
  stage: ExtensionStage
  render(frame: Frame): Texture | void
  setSize(width: number, height: number): void
  screens?(): RawShaderMaterial[] // full-screen programs, linked together at the start
  dispose(): void
}

export interface RenderExtension {
  materials?: Partial<Record<RealmId, MaterialFactory>>
  passes?: RenderPass[]
}

const extensions = import.meta.glob<(gpu: Resources) => RenderExtension>('./extensions/*.ts', { eager: true, import: 'default' })

export function frameGraph(renderer: WebGLRenderer, width: number, height: number, samples: number, initial:Quality=quality.high, film=false) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const support = sampleCounts(gl)
  samples = hdrSamples(samples,support)
  const uniforms = frameUniforms()
  const depth = depthGLSL(renderer.capabilities.reversedDepthBuffer)
  const buffers = targets(width, height, samples)
  // All post passes read linear metres from visibility. Keep D32F for sample
  // coverage. Only water asks for the opaque depth beneath it to be resolved.
  buffers.colour.resolveDepthBuffer=false
  uniforms.uSeen.value=buffers.distance
  const materials: Partial<Record<RealmId, MaterialFactory>> = {}
  const output = { value: buffers.colour.texture }
  const gpu = resources(renderer,buffers,uniforms,depth,materials,initial,film)
  const history = temporal(gpu,buffers)
  // Keep the stationary four-sample target. Allocate the second surface
  // during warm-up so starting a turn never reallocates a framebuffer.
  const two=hdrSamples(2,support)
  let moving:typeof buffers.colour | undefined, colour=buffers.colour
  buffers.colour.addEventListener('dispose',()=>{
    moving?.dispose()
    moving=undefined
  })
  const paper = { value:buffers.colour.texture }
  const screen = new FullScreenQuad(new RawShaderMaterial({
    glslVersion: GLSL3, uniforms: { uColour: output, uPaper:paper, trust:history.trust, uResolution:uniforms.uResolution }, vertexShader: screenVertex,
    fragmentShader: present, depthTest: false, depthWrite: false,
  }))
  // Wait for the picture before the last one. Waiting for the last one itself left the card
  // idle while the processor wrote the next frame, four to five milliseconds of every sixteen.
  const pixel = new Uint8Array(4)
  const packs = [gl.createBuffer(),gl.createBuffer()]
  const releasePack = gpu.queue.reserve('geometry',2*pixel.byteLength)
  for (const pack of packs) {
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pack)
    // Only the wait matters. READ makes Chromium shadow each overwritten pixel.
    gl.bufferData(gl.PIXEL_PACK_BUFFER,pixel.byteLength,gl.STREAM_COPY)
  }
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)
  let drawn = 0
  const passes: RenderPass[] = []
  const releaseScreen = gpu.queue.reserve('geometry',3*5*4)
  let releaseTargets: () => void
  for (const install of Object.values(extensions)) {
    const extension = install(gpu)
    Object.assign(materials, extension.materials)
    if (extension.passes) passes.push(...extension.passes)
  }

  const ready=gpu.link([screen.material as RawShaderMaterial,history.material,...passes.flatMap(p=>p.screens?.() ?? [])])

  function setSize(width: number, height: number, level?:Quality) {
    if (level) {
      gpu.quality=level
      samples=hdrSamples(level.samples,support)
      if (buffers.colour.samples!==samples) buffers.colour.dispose()
      else if (level.moving!==2 && moving) {
        moving.dispose()
        moving=undefined
      }
      buffers.colour.samples=samples
    }
    const scale=Math.min(gpu.quality.scale,Math.sqrt(gpu.quality.pixels/(width*height)))
    const w=Math.round(width*scale), h=Math.round(height*scale)
    releaseTargets?.()
    const bytes = targetBytes(w*h,samples)
    releaseTargets = gpu.queue.reserve('targets',bytes.visibility + bytes.colour)
    if (width!==renderer.domElement.width || height!==renderer.domElement.height) renderer.setSize(width, height, false)
    uniforms.uRenderScale.value=h/height
    uniforms.uResolution.value.set(w, h)
    buffers.visibility.setSize(w, h)
    buffers.colour.setSize(w, h)
    if (!film) history.resize(w,h)
    for (const pass of passes) pass.setSize(w,h)
  }
  setSize(width, height)

  // tools/node/price.ts sets its timer queries at these boundaries.
  const probe:{mark?(stage:string):void; linear?(frame:Frame):void}={}
  const objects:Mesh[]=[], colours:SurfaceMaterial[]=[]
  function render(scene: Scene, camera: PerspectiveCamera, view: Viewpoint, includeVisibility = true) {
    uniforms.uCityDepth.value=null
    uniforms.uDim.value.copy(uniforms.uAmbient.value).multiplyScalar(.35)
    const frame: Frame = { ...view, renderer, scene, camera, gpu, uniforms, depth, targets: buffers, input: buffers.colour.texture, dome:false }
    const pack = packs[drawn%2]
    if (drawn>1 && gpu.queue.controlled) {
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pack)
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,pixel)
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)
      gpu.queue.begin()
    }
    const start=performance.now()
    if (!film && !probe.linear) history.begin(frame)
    if(two && gpu.quality.moving===2 && samples===4 && !moving) {
      moving=buffers.colour.clone()
      moving.samples=2
      const bytes=targetBytes(moving.width*moving.height,2)
      moving.addEventListener('dispose',gpu.queue.reserve('targets',bytes.colour))
      renderer.initRenderTarget(moving)
    }
    colour=history.trust.value && moving ? moving : buffers.colour
    frame.targets={...buffers,colour}
    const {counts,uploaded}=draw(frame,includeVisibility)
    if (probe.linear) renderer.setRenderTarget(null)
    drawn++
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pack)
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,0)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)
    const { calls, triangles } = renderer.info.render
    return { passes: counts, calls, triangles, memory: gpu.queue.memory, uploaded, renderMs:performance.now()-start }
  }

  function draw(frame: Frame, includeVisibility: boolean) {
    const { scene, camera } = frame
    frame.input = colour.texture
    const counts: Record<string, { calls: number; triangles: number }> = {}
    const stats = renderer.info.render
    let uploaded=0
    for (const stage of stages) {
      probe.mark?.(stage)
      let { calls, triangles } = stats
      if (stage === 'visibility') {
        scene.traverseVisible(obj => {
          if (!(obj instanceof Mesh) || !obj.material.visible) return
          if (obj.name==='firmament') frame.dome = true
          if (!(obj.material instanceof SurfaceMaterial)) void gpu.mesh(obj,frame)
          else if (obj instanceof SkinnedMesh) gpu.pose(obj,obj.material.uniforms.uBones.value)
        })
        uploaded=gpu.queue.drain()
        counts.upload={calls:stats.calls-calls,triangles:stats.triangles-triangles}
        if (!includeVisibility) continue
        calls=stats.calls
        triangles=stats.triangles
        // A queued ring or material can become visible during the drain.
        objects.length=colours.length=0
        scene.traverseVisible(obj=>{
          if (!(obj instanceof Mesh) || !obj.material.visible) return
          const colour=obj.material
          objects.push(obj)
          colours.push(colour)
          colour.visibility.side=colour.side
          obj.material=colour.visibility
        })
        renderer.setRenderTarget(buffers.visibility)
        clearVisibility(renderer)
        renderer.render(scene, camera)
        for (let i=0;i<objects.length;i++) {
          const m=colours[i]
          objects[i].material=m
          m.previous?.copy(objects[i].matrixWorld)
          if(m.uniforms.previousBones) m.uniforms.previousBones.value.set(m.uniforms.bones.value)
        }
      } else if (stage === 'colour') {
        renderer.setRenderTarget(colour)
        if (frame.sky) scene.add(frame.sky)
        // Only here. Passes that draw a town for its depth or mirror have another picture.
        uniforms.uCover.value=buffers.distance
        renderer.render(scene, camera)
        uniforms.uCover.value=null
        frame.sky?.removeFromParent()
      } else if (stage === 'temporal') {
        if (probe.linear) { probe.linear(frame); break }
        paper.value=frame.input
        if (!film) history.render(frame)
      } else if (stage === 'present') {
        renderer.setRenderTarget(null)
        output.value = frame.input
        screen.render(renderer)
      } else {
        if (stage === 'sky') {
          renderer.setRenderTarget(colour)
          renderer.setClearColor(uniforms.uHorizon.value)
          renderer.clear()
        }
        for (const pass of passes) if (pass.stage === stage) frame.input = pass.render(frame) ?? frame.input
      }
      if (stats.calls > calls) counts[stage] = { calls: stats.calls - calls, triangles: stats.triangles - triangles }
    }
    return {counts,uploaded}
  }

  // Interactive play submits several frames before control. Exercise the
  // same draw lists in still viewers without painting four unused pictures.
  function prime(draw:()=>void) {
    gl.enable(gl.RASTERIZER_DISCARD)
    for(let i=0;i<4;i++) draw()
    gl.disable(gl.RASTERIZER_DISCARD)
  }

  function dispose() {
    history.dispose()
    gpu.dispose()
    for (const pack of packs) gl.deleteBuffer(pack)
    releasePack()
    for (const pass of passes) pass.dispose()
    releaseScreen()
    releaseTargets()
    screen.material.dispose()
    screen.dispose()
    buffers.visibility.dispose()
    buffers.colour.dispose()
  }
  return { buffers, probe, ready, get colour(){return colour}, projection:history.projection, gpu, materials, passes, render, prime, uniforms, dispose, setSize, renderer }
}

export type FrameGraph = ReturnType<typeof frameGraph>
