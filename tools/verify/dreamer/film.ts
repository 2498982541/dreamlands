import { Vector3 } from 'three'
import { dreamer } from '../../../src/travel/dreamer.ts'
import { gaits } from '../../../src/creatures/dreamer/gait.ts'
import { upload, release } from '../../../src/travel/shapes.ts'
import { setFrame } from '../../../src/render/uniforms.ts'

async function film(name:'run'|'stride') {
  const { scene, graph, camera, stream, viewpoint } = window.dreamlands
  stream.root.visible=false
  const hero=dreamer(), view=viewpoint(), {root}=hero
  const ready=upload(root,graph.gpu,view.site,hero.factory)
  while(graph.gpu.queue.pendingCount) graph.gpu.queue.drain()
  await ready
  scene.add(root)
  const canvas=document.createElement('canvas'), source=graph.renderer.domElement
  canvas.width=source.width*12
  canvas.height=source.height*3
  const ctx=canvas.getContext('2d')!
  const eye=new Vector3(0,1,3.65)
  root.position.copy(eye).negate()
  camera.position.setScalar(0)
  camera.rotation.set(0,0,0)
  camera.fov=33
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  setFrame(graph.uniforms,camera,eye.toArray(),12,view.site.light)
  graph.uniforms.uHorizon.value.setHex(0xdfe3ec)
  const {speed,seconds}=gaits[name]
  let time=0
  for(const [row,yaw] of [Math.PI/2,0,-Math.PI/4].entries()) {
    root.rotation.y=yaw
    for(let i=-12;i<12;i++) {
      time+=seconds/12
      hero.animate(name==='run'?'run':'walk',time,i===-12?0:speed*seconds/12,speed,0,0,()=>0)
      if(i<0) continue
      scene.updateMatrixWorld()
      graph.render(scene,camera,view)
      ctx.drawImage(source,i*source.width,row*source.height)
    }
    hero.animate(name==='run'?'run':'walk',time,speed*seconds/12,speed,0,0,()=>0)
  }
  release(root)
  return new Promise<Blob>(done=>canvas.toBlob(blob=>done(blob!)))
}
Object.assign(window,{film})
