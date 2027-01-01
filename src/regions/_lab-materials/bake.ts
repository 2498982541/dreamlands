import { BufferAttribute, Matrix4, PlaneGeometry, SphereGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Bake } from '../../core/site.ts'
import { centre, panel, radius, width } from './site.ts'

const parallels=48
function chart(g:BufferGeometry,w:number,h:number,shape:number) {
  const uv=g.attributes.uv
  const flow=new BufferAttribute(new Float32Array(uv.count*4),4)
  const ink=new BufferAttribute(new Float32Array(uv.count*2),2)
  const metres=new BufferAttribute(new Float32Array(uv.count*2),2)
  for (let i=0;i<uv.count;i++) {
    const u=uv.getX(i),v=uv.getY(i)
    const angle=shape===1 ? 2*Math.PI*(.5-u) : 0
    flow.setXYZW(i,Math.cos(angle),0,Math.sin(angle),0)
    ink.setXY(i,shape,1)
    metres.setXY(i,u*w,v*h)
  }
  return g.setAttribute('strokeUv',metres).setAttribute('flow',flow).setAttribute('inkTone',ink)
}

export const bake:Bake=async ctx=>{
  const ball=new SphereGeometry(radius,parallels*2,parallels).rotateY(-Math.PI/2).translate(...centre)
  const group=mergeGeometries([
    chart(new PlaneGeometry(width,4).translate(0,2,0),width,4,0),
    chart(new PlaneGeometry(width,5).rotateX(-Math.PI/2).translate(0,0,2.5),width,5,0),
    chart(ball,2*Math.PI*radius,Math.PI*radius,1),
  ])
  const board=chart(new PlaneGeometry(72,40,2,1),72,40,0)
  ctx.mesh({name:'sample',position:[0,0,0],geometry:group,ink:0,tone:1},{repeated:true,authored:true})
  ctx.place('sample',[-width,0,width].map(x=>new Matrix4().makeTranslation(x,0,0)))
  ctx.mesh({name:'board',position:[0,0,0],geometry:board,ink:0,tone:1},{repeated:true,authored:true})
  ctx.place('board',[new Matrix4().makeTranslation(...panel)])
  ctx.silhouette({name:'profile',geometry:new PlaneGeometry(3*width,4),position:[0,2,0],ink:0,tone:1})
}
