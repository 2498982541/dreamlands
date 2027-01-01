import { Mesh } from 'three'
import { streamPages } from '../../../src/terrain/pages.ts'

export async function queues() {
  const {world,graph}=window.relief
  const {queue}=graph.gpu
  const mesh=world.root.getObjectByName('surface')!.getObjectByName('clipmap/0') as Mesh
  const index=mesh.geometry.index!, range=mesh.geometry.drawRange
  world.update([2800,5350,-12943],'surface')
  while (queue.pendingCount) queue.drain()
  const previous=range.count, version=index.version
  for(let i=0;i<2;i++) void queue.schedule(1e6,()=>{})
  world.update([2800,5350,-12942],'surface')
  world.update([2800,5350,-12941],'surface')
  queue.drain()
  if (!previous || range.count!==previous || index.version!==version) throw Error('Changed range before upload')
  while(queue.pendingCount) queue.drain()
  if (range.count<=previous || index.version!==version+1) throw Error('Lost or duplicate ring upload')

  const job=streamPages(graph,{tiles:[{frame:'surface',i:8,j:11}],owners:[],kinds:[]})
  queue.drain()
  const pages=await job
  const delayed=Promise.withResolvers<Response>()
  const fetch=window.fetch
  const response=await fetch('/world/page-0.bin')
  window.fetch=()=>delayed.promise
  const move=pages.move('surface',1140,1538)
  if (!pages.supported('surface',1140,1540) || pages.supported('surface',1140,1537))
    throw Error('Entered a delayed page or blocked its neighbour')
  pages.dispose()
  window.fetch=fetch
  delayed.resolve(response)
  await new Promise(requestAnimationFrame)
  if (queue.pendingCount) throw Error('Page queued after disposal')
  await move
}
