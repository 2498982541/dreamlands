import { PerspectiveCamera, Scene, Vector3 } from 'three'
import type { FrameId, Vec3 } from '../core/frames.ts'
import { configureCamera } from '../render/depth.ts'
import { openMaterials } from '../render/materials.ts'
import { frameGraph } from '../render/graph.ts'
import { createRenderer } from '../render/targets.ts'
import { setFrame } from '../render/uniforms.ts'
import { createWorld } from './index.ts'

const params = new URLSearchParams(location.search)
const size = (name: string, n: number) => Number(params.get(name) ?? n)
function vector(key: string, value: string): Vec3 {
  const [x, y, z] = (params.get(key) ?? value).split(',').map(Number)
  return [x, y, z]
}
const frame = (params.get('frame') ?? 'surface') as FrameId
const position = vector('position', '-400,92,1530')
const direction = vector('direction', '1,.17,-.17')
const width = size('w', innerWidth), height = size('h', innerHeight)
const canvas = document.querySelector('canvas')!
const renderer = createRenderer(canvas)
// A still has no animation loop to prime before control.
const graph = frameGraph(renderer, width, height, size('samples', 4) as 0 | 4)
const scene = new Scene()
scene.matrixWorldAutoUpdate = false
const camera = new PerspectiveCamera(size('fov', 58), width / height)
const eye = new Vector3()
let starting = true
function pump() {
  if (!starting) return
  graph.gpu.queue.drain()
  requestAnimationFrame(pump)
}
pump()
const [world] = await Promise.all([createWorld(graph, scene, position, frame),openMaterials(graph.gpu)])
starting = false
function draw(pos: Vec3, forward: Vec3, id: FrameId, fov: number, hour = 15) {
  const before = performance.now()
  eye.set(...pos)
  camera.fov = fov
  camera.lookAt(...forward)
  configureCamera(camera, renderer.capabilities.reversedDepthBuffer, eye.y)
  const site = world.update(pos, id)
  setFrame(graph.uniforms, camera, pos, hour, site.light)
  scene.updateMatrixWorld()
  camera.updateMatrixWorld()
  renderer.info.reset()
  const prepare = performance.now() - before
  const budget = graph.render(scene, camera, { frame: id, eye: pos, zone: site.zone, site })
  return { ...budget, cpu: { simulation: 0, prepare } }
}
const render = () => draw(position, direction, frame, camera.fov, size('hour', 15))
render()
Object.assign(window, { dreamlands: { graph, draw: render } })
graph.gpu.queue.controlled = true
const ready = { scene, camera, graph, world, draw, eye }
declare global { interface Window { relief: typeof ready } }
window.relief = ready
window.__READY__ = true
