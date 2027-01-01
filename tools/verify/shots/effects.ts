import { DataTexture, Mesh, SphereGeometry } from 'three'
import { groundCover } from '../../../src/flora/cover.ts'
import { release, Shapes, upload } from '../../../src/travel/shapes.ts'
import { paint, painted, still } from '../../../src/vehicles/paint.ts'
import { measured } from './diagnostics.ts'

export async function effects() {
  const {graph,scene,camera,draw,viewpoint}=window.dreamlands
  const {gpu,renderer,buffers}=graph
  const gl=renderer.getContext() as WebGL2RenderingContext
  graph.passes.push({stage:'shadow',setSize(){},dispose(){},render(){
    const start=performance.now()
    while(performance.now()-start<150) {}
  }})
  const delayed=measured(()=>draw(0))
  graph.passes.pop()

  const view=viewpoint()
  for(const child of scene.children) child.visible=false
  camera.position.setScalar(0)
  camera.quaternion.identity()
  camera.updateMatrixWorld()
  const cloud=paint(new Mesh(new SphereGeometry(2,12,8)),still,'float opacity=.5; vec3 surface(){ return vec3(.8); }',{},'opacity')
  cloud.position.z=-9
  const shape=new Shapes()
  shape.grid(1,1,0x556677,(u,v)=>[80*u-40,80*v-40,-20])
  const wall=shape.mesh('behind')
  for (const object of [wall,cloud]) {
    const ready=upload(object,gpu,view.site,painted())
    while(gpu.queue.pendingCount) gpu.queue.drain()
    await ready
    scene.add(object)
  }
  const {width,height}=buffers.visibility
  const ids=new Uint32Array(width*height*4)
  for (const visible of [false,true,true]) {
    cloud.visible=visible
    graph.render(scene,camera,view)
    renderer.setRenderTarget(buffers.visibility)
    gl.readBuffer(gl.COLOR_ATTACHMENT0)
    gl.readPixels(0,0,width,height,gl.RGBA_INTEGER,gl.UNSIGNED_INT,ids)
    renderer.setRenderTarget(null)
    if (!ids[0]) throw Error('Missing wall')
    for(let i=0;i<ids.length;i+=4) if(ids[i]!==ids[0]) throw Error('Cloud occluded sight')
  }
  release(wall)
  release(cloud)

  const field=groundCover(gpu,scene,view.site,{
    sample:()=>({ground:'forest',wetness:.5,hasGround:true,normal:[0,1,0],height:0,nightfall:0,excluded:false}),
    water:()=>null,realm:()=>({palette:0,carved:0,sublime:0,impasto:1}),
  },[],[0,0,0],'threshold')
  while (gpu.queue.pendingCount) graph.render(scene,camera,view)
  const remove=await field
  const render=(y:number)=>graph.render(scene,camera,{...view,frame:'surface',eye:[0,y,0]})
  for(let i=0;i<16;i++) render(800)
  const images=[0,1].map(()=>new DataTexture(new Uint8Array(998000),499,500))
  const jobs=images.map(image=>gpu.texture(image,998000))
  const transfers={buffers:0,textures:0}
  window.transfers.push(transfers)
  render(1.73)
  if (!scene.children.some(o=>o.name.startsWith('cover-')&&o.visible)) throw Error('Missing forest')
  const total=transfers.buffers+transfers.textures
  render(1.73)
  await Promise.all(jobs)
  remove()
  for(const image of images) image.dispose()
  return {delayed,total,error:gl.getError()}
}
