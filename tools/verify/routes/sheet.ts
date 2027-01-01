import { Vector3 } from 'three'
import { dreamer, type Gesture } from '../../../src/travel/dreamer.ts'
import { upload, release } from '../../../src/travel/shapes.ts'
import { setFrame } from '../../../src/render/uniforms.ts'

export async function sheet() {
  const { scene, graph, camera, stream, viewpoint } = window.dreamlands
  stream.root.visible = false
  const subject = dreamer()
  const view = viewpoint()
  const { root } = subject
  const job = upload(root,graph.gpu,view.site,subject.factory)
  graph.gpu.queue.drain()
  await job
  scene.add(root)
  const angles: [Gesture,number,number,number][] = [
    ['idle',Math.PI,0,0],['idle',Math.PI*.5,0,0],['idle',0,0,0],['walk',2.35,1.15,3.2],
    ['run',.92,2,6.5],['climb',1.88,1.2,3],['ride',2.6,0,9],['rail',-1.77,0,3],
    ['wake',2.36,0,0],['idle',2.31,0,0],['walk',-.61,4.3,3.2],['fall',-.67,2,12],
  ]
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 1080
  const ctx = canvas.getContext('2d')!
  const eye = new Vector3(0,1.06,4.78)
  camera.position.setScalar(0)
  camera.lookAt(0,-.15,-eye.z)
  camera.updateMatrixWorld()
  camera.fov = 29
  camera.updateProjectionMatrix()
  setFrame(graph.uniforms,camera,eye.toArray(),12,view.site.light)
  graph.uniforms.uHorizon.value.setHex(0xdfe3ec)
  let triangles = 0
  for (const [i,[gesture,yaw,stride,speed]] of angles.entries()) {
    root.position.copy(eye).negate()
    if (gesture==='fall') root.position.x += .49
    root.rotation.y = yaw
    subject.animate(gesture,1+i*.25,stride,speed,.048,.68)
    scene.updateMatrixWorld()
    graph.renderer.info.reset()
    triangles = graph.render(scene,camera,view).passes.colour.triangles
    ctx.drawImage(graph.renderer.domElement,i%4*300,Math.floor(i/4)*360)
  }
  release(root)
  return { triangles, png: canvas.toDataURL().split(',')[1] }
}
