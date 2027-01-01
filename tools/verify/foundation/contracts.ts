import {
  Bone, BufferAttribute, Color, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, Scene, Skeleton, SkinnedMesh,
} from 'three'
import { frameGraph } from '../../../src/render/graph.ts'
import { plain, type SurfaceMaterial } from '../../../src/render/material.ts'
import { runtimes } from '../../../src/stream/registry.ts'
import { coverage, overdraw } from '../shots/diagnostics.ts'

async function pump(job: Promise<unknown>) {
  const { queue } = window.dreamlands.graph.gpu
  let done = false
  const result = job.then(() => { done = true })
  while (!done) {
    await new Promise(requestAnimationFrame)
    window.transfers.push({ buffers: 0, textures: 0 })
    queue.drain()
  }
  await result
}

export async function test() {
  const { graph, stream, scene, eye, draw, camera, viewpoint } = window.dreamlands
  const { renderer, gpu, buffers } = graph
  const { site } = viewpoint()
  const eyes: (string|number)[][] = []
  graph.passes.push({
    stage: 'sky', setSize() {}, dispose() {},
    render({ frame, zone, eye }) { eyes.push([frame,zone,eye[1]]) },
  })
  let updates = 0
  const update = scene.updateMatrixWorld.bind(scene)
  scene.updateMatrixWorld = () => { updates++; update() }
  draw(0)
  eye.y += 1024
  graph.render(scene,camera,viewpoint())
  eye.y = 3.4
  graph.passes.pop()
  const origin = stream.manifest.origin
  stream.manifest.origin = [origin[0]+1,origin[1],origin[2]]
  stream.rebase(eye.toArray(),1)
  const shift = coverage()[0].error
  stream.manifest.origin = origin
  renderer.setClearColor(0x987654,.25)
  overdraw()
  const clear = renderer.getClearColor(new Color()).getHex() === 0x987654 && renderer.getClearAlpha() === .25

  stream.unload()
  let modules = 0, attached = 0
  const runtime = runtimes[site.id]
  runtimes[site.id] = async () => {
    modules++
    const attach = await runtime()
    return rt => {
      if (rt.gpu !== gpu) throw new Error('Attachment has a separate queue')
      attached++
      return attach(rt)
    }
  }
  graph.materials[site.realm.id] = ctx => {
    ctx.uniforms.uTile = { value: ctx.textures.get('patina/0/0') }
    return plain(ctx)
  }
  const moon = () => stream.root.getObjectByName('moon')!.children[0] as Mesh
  const tile = () => (moon().material as SurfaceMaterial).uniforms.uTile.value
  await pump(Promise.all([stream.request(2),stream.request(1)]))
  const first = tile()
  const level = stream.lod
  await pump(stream.request(0))
  const bound = !!first && first === tile()
  const loads = [modules,attached,stream.colliders.length,level]

  // A previous LOD can otherwise retire halfway through measuring the four copies.
  gpu.queue.collect()
  const before = gpu.queue.memory.geometry
  const copies = Array.from({ length: 4 }, () => new Mesh(moon().geometry.clone(),new MeshBasicMaterial()))
  copies[0].frustumCulled = false
  copies[0].geometry.setDrawRange(3,6)
  renderer.setRenderTarget(buffers.colour)
  const start = window.transfers.length
  const chunk = stream.manifest.meshes.find(m => m.name === 'moon')!.lods[0][0]
  await pump(Promise.all(copies.map(m => gpu.mesh(m,{ site, factory: plain, chunk }))))
  const { start: offset, count } = copies[0].geometry.drawRange
  const state = [copies[0].frustumCulled,offset,count,renderer.getRenderTarget() === buffers.colour]
  const allocated = gpu.queue.memory.geometry-before
  const bytes = window.transfers.slice(start).map(t => t.buffers+t.textures)
  const transferred = bytes.reduce((a,b) => a+b,0)
  const maxUpload = Math.max(...bytes)
  for (const m of copies) { m.geometry.dispose(); m.material.dispose() }
  renderer.setRenderTarget(null)
  stream.dispose()
  let release: () => void
  graph.passes.push({
    stage: 'post', render() {},
    setSize(w,h) { release = gpu.queue.reserve('targets',8*w*h*8) },
    dispose() { release() },
  })
  graph.setSize(2560,1440)
  const targets = gpu.queue.peakTargets
  graph.dispose()
  const leaks = Object.values(gpu.queue.memory).reduce((a,b) => a+b,0)
  const check = await paired()
  renderer.dispose()
  return { eyes, updates, clear, shift, state, loads, bound, allocated, transferred, maxUpload, targets, leaks, ...check }
}

async function paired() {
  const { graph: { renderer }, camera, viewpoint } = window.dreamlands
  const w = 160, h = 90
  const graph = frameGraph(renderer,w,h,0)
  const scene = new Scene()
  camera.rotation.set(0,0,0)
  const geometry = new PlaneGeometry(12000,12000).rotateY(Math.PI)
  geometry.setAttribute('skinIndex',new BufferAttribute(new Uint16Array(16),4))
  geometry.setAttribute('skinWeight',new BufferAttribute(new Float32Array(16).map((_,i) => +(i%4===0)),4))
  const actor = new SkinnedMesh(geometry,new MeshBasicMaterial())
  const bone = new Bone()
  actor.add(bone)
  actor.bind(new Skeleton([bone]))
  actor.position.z = -10000
  bone.position.x = 500
  graph.uniforms.uHazeDistance.value = viewpoint().site.light.hazeDistance
  graph.uniforms.uAmbient.value.setHex(viewpoint().site.light.ambient)
  graph.uniforms.uSun.value.set(0,1,0)
  graph.uniforms.uHorizon.value.setRGB(.8,.8,.8)
  const job = graph.gpu.mesh(actor,{ site: viewpoint().site, factory: ctx => ({
    ...plain(ctx), side: DoubleSide,
    vertex: 'void deform(inout vec3 p, inout vec3 n, inout vec3 t) { p.x += 4000.; }',
    discard: 'bool clipped() { return vUv.y < .5; }',
  }) })
  graph.gpu.queue.drain()
  await Promise.resolve()
  graph.gpu.queue.drain()
  await job
  const ordinary = new Mesh(new PlaneGeometry(.5,.5),new MeshBasicMaterial())
  ordinary.position.set(-1,-.5,-5)
  scene.add(actor,ordinary)
  scene.updateMatrixWorld()
  graph.render(scene,camera,viewpoint())
  const gl = renderer.getContext() as WebGL2RenderingContext
  const ids = new Uint32Array(w*h*4), hdr = new Float32Array(w*h*4)
  renderer.setRenderTarget(graph.buffers.visibility)
  gl.readBuffer(gl.COLOR_ATTACHMENT0)
  gl.readPixels(0,0,w,h,gl.RGBA_INTEGER,gl.UNSIGNED_INT,ids)
  renderer.setRenderTarget(graph.buffers.colour)
  gl.readPixels(0,0,w,h,gl.RGBA,gl.FLOAT,hdr)
  let mismatch = 0, covered = 0
  for (let i=0; i<ids.length; i+=4) {
    if (ids[i]) covered++
    if (!!ids[i] !== (Math.abs(hdr[i]-.8) > .01)) mismatch++
  }
  const contrast = Math.abs(hdr[(135+70*w)*4]-.8)
  renderer.setRenderTarget(null)
  for (const m of [actor,ordinary]) { m.geometry.dispose(); m.material.dispose() }
  actor.skeleton.dispose()
  graph.dispose()
  return { mismatch, covered, contrast, error: gl.getError() }
}
