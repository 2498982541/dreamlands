import {
  AdditiveBlending, Color, GLSL3, HalfFloatType, InstancedMesh, Mesh, RawShaderMaterial, Vector3, WebGLRenderTarget,
} from 'three'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { stableId } from '../../../src/core/random.ts'
import { SurfaceMaterial } from '../../../src/render/material.ts'
import { runtimes, sites } from '../../../src/stream/registry.ts'
import { probe, timings } from './probe.ts'

export function coverage() {
  const { graph, stream, eye } = window.dreamlands
  const { renderer, buffers } = graph
  const gl = renderer.getContext() as WebGL2RenderingContext
  const { width, height } = buffers.visibility
  const target = renderer.getRenderTarget()
  renderer.setRenderTarget(buffers.visibility)
  gl.readBuffer(gl.COLOR_ATTACHMENT0)
  const ids = new Uint32Array(width*height*4)
  gl.readPixels(0,0,width,height,gl.RGBA_INTEGER,gl.UNSIGNED_INT,ids)
  const counts = new Map<number, number>()
  for (let i=0; i<ids.length; i+=4) counts.set(ids[i], (counts.get(ids[i]) ?? 0)+1)
  renderer.setRenderTarget(target)
  const { manifest, root } = stream
  const { site } = window.dreamlands.viewpoint()
  return Object.entries(site.anchors).flatMap(([name,anchor]) => {
    if (!anchor.landmark) return []
    const node = root.getObjectByName(anchor.landmark)!
    const position = node.getWorldPosition(new Vector3()).add(eye)
    const expected = new Vector3(...localToFrame(site,anchor.position))
    const id = stableId(site.id + '/' + anchor.landmark)
    return [{ name, frame: manifest.frame, position: position.toArray(), error: position.distanceTo(expected),
      share: (counts.get(id) ?? 0)/(width*height) }]
  })
}

// Count all front-facing layers without depth rejection. The two geometry passes
// share coverage, so this measures fragments per screen pixel per geometry pass.
export function overdraw() {
  const { scene, camera, graph } = window.dreamlands
  const { renderer, buffers } = graph
  const { width, height } = buffers.visibility
  const target = renderer.getRenderTarget()
  const clear = renderer.getClearColor(new Color()), alpha = renderer.getClearAlpha()
  const count = new WebGLRenderTarget(width,height,{ type: HalfFloatType, depthBuffer: false })
  const restore: (() => void)[] = []
  scene.traverseVisible(mesh => {
    if (!(mesh instanceof Mesh)) return
    const material = mesh.material
    // A second paint for a part of a mesh covers nothing that the mesh does not cover already.
    if (material instanceof SurfaceMaterial && !material.seen && !material.transparent) {
      mesh.visible = false
      restore.push(() => { mesh.visible = true })
      return
    }
    const diagnostic = new RawShaderMaterial({
      glslVersion: GLSL3, vertexShader: material.vertexShader, defines: material.defines, uniforms: material.uniforms, side: material.side,
      blending: AdditiveBlending, transparent: true, depthTest: false, depthWrite: false,
      fragmentShader: material.coverage + `out vec4 layers;
        void main() { if (clipped()) discard; layers=vec4(${material.transparent ? '0.,1.' : '1.,0.'},0.,1.); }`,
    })
    mesh.material = diagnostic
    restore.push(() => { mesh.material = material; diagnostic.dispose() })
  })
  renderer.setRenderTarget(count)
  renderer.setClearColor(0)
  renderer.clear()
  renderer.render(scene,camera)
  const pixels = new Float32Array(width*height*4)
  const gl = renderer.getContext()
  gl.readPixels(0,0,width,height,gl.RGBA,gl.FLOAT,pixels)
  let opaque = 0, transparent = 0
  for (let i=0; i<pixels.length; i+=4) {
    opaque += pixels[i]
    transparent += pixels[i+1]
  }
  renderer.setRenderTarget(target)
  renderer.setClearColor(clear,alpha)
  count.dispose()
  restore.forEach(fn => fn())
  return { opaque: opaque/(width*height), transparent: transparent/(width*height) }
}

export function measured(draw:()=>ReturnType<typeof window.dreamlands.draw>) {
  performance.mark('draw-start')
  const frame=draw()
  performance.mark('draw-end')
  return {...frame,cpuMs:NaN}
}

// One frame on this shared server varies by several milliseconds. trace() takes the median.
export function steady(draw:()=>ReturnType<typeof window.dreamlands.draw>) {
  draw()
  for (let i=0; i<9; i++) measured(draw)
}

export async function inspect(runProbe: boolean, benchmark: boolean) {
  const { graph, stream, startupUploads, draw } = window.dreamlands
  const { queue } = graph.gpu
  const gl = graph.renderer.getContext()
  const hero = Math.max(...stream.manifest.meshes.map(m => m.lods[0].reduce((sum,c) => sum+c.triangles,0)))
  const anchors = coverage()
  const times = runProbe && benchmark ? timings() : undefined
  // Keep the fenced comparison at the screenshot resolution. Run the entire
  // controlled stream and final draw at the client's resolution.
  if (benchmark) graph.setSize(2560,1440)

  // Reload under control, including cold geometry, indices, instances and texture tiles.
  const level = stream.lod!
  if (!stream.unload()) throw new Error('Site failed to unload')
  const load = stream.request(level)
  const streaming = []
  while (stream.state !== 'active') {
    await new Promise(requestAnimationFrame)
    if (!queue.pendingCount) continue
    window.transfers.push({ buffers: 0, textures: 0 })
    graph.renderer.info.reset()
    streaming.push(measured(()=>draw(0)))
  }
  await load
  window.transfers.push({ buffers: 0, textures: 0 })
  const instances: Record<string,number> = {}
  const start = performance.now()
  const budget = measured(()=>draw(0))
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
  const elapsed = performance.now()-start
  // Read the submitted list before the diagnostic pass reuses it. Installing
  // one render callback per cell changes the cost of the measured draw.
  for(const {object} of graph.renderer.renderLists.get(window.dreamlands.scene,0).opaque) {
    if (!(object instanceof InstancedMesh)) continue
    const name=object.parent!.name
    instances[name]=(instances[name] ?? 0)+object.count
  }
  const layers = overdraw()
  return {
    sites: Object.keys(sites).sort(), runtimes: Object.keys(runtimes).sort(),
    size: [gl.drawingBufferWidth,gl.drawingBufferHeight],
    state: stream.state, colliders: stream.colliders.length, budget, hero,
    instances, elapsed, startupUploads, startup: window.startup, streaming, transfers: window.transfers,
    peak: queue.peak, peakTargets: queue.peakTargets,
    anchors, overdraw: layers, probe: runProbe ? probe() : undefined, timings: times, error: gl.getError(),
  }
}
