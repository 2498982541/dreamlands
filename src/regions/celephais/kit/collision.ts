import { BoxGeometry, CylinderGeometry, type BufferGeometry } from 'three'
import { sizes, type PartName } from './parts.ts'

export function solids(name: PartName) {
  const [w,d,h] = sizes[name]
  const shapes: BufferGeometry[] = []
  function box(x: number,y: number,z: number,width: number,height: number,depth: number) {
    shapes.push(new BoxGeometry(width,height,depth).translate(x,y+height/2,z))
  }
  function ramp(x: number, z: number, width: number, depth: number, rise: number, yaw = 0, y = 0) {
    const g = new BoxGeometry(width,rise,depth)
    const p = g.attributes.position
    for (let i=0;i<p.count;i++) p.setY(i,p.getY(i)>0 ? rise*(.5-p.getZ(i)/depth) : -.1)
    shapes.push(g.rotateY(yaw).translate(x,y,z))
  }
  function drum(r: number, height: number) {
    shapes.push(new CylinderGeometry(r,r,height,18).translate(0,height/2,0))
  }
  if (name==='steps-12') ramp(0,0,w,d,h)
  else if (name==='bridge-approach') ramp(0,0,d,w,h-1.2,-Math.PI/2)
  else if (name.startsWith('bridge-arch')) {
    box(0,h-5,0,w,3.8,d)
    for (const s of [-1,1]) {
      box((w/2-1.2)*s,0,0,2.4,h-5,d)
      box(0,h-1.2,7.6*s,w,1.2,.36)
    }
  } else if (name==='wharf-stair') {
    ramp(0,1.38,8,9.24,4.58)
    box(0,0,-4.62,12,4.58,2.76)
    for (const s of [-1,1]) box(5*s,0,1.38,2,4.58,9.24)
  } else if (name==='wall-stair') {
    box(0,0,2,12,13.94,1)
    ramp(0,-1.35,1.98,10.36,6.2,Math.PI/2)
    ramp(0,.73,1.98,10.36,6.2,-Math.PI/2,6.2)
    box(-5.59,0,-.31,.82,6.2,4.2)
    box(5.59,0,.75,.82,12.4,2.04)
  } else if (name==='street-arch' || name==='bronze-gate') {
    const r = name==='street-arch' ? 5.26 : 7.46
    const width = w/2-r
    for (const s of [-1,1]) box(s*(r+width/2),0,0,width,h,d)
    box(0,h-5,0,r*2,5,d)
    if (name==='bronze-gate') box(0,0,0,r*2,h-5,10.2)
  } else if (name==='colonnade-6') {
    for (const z of [-1.91,1.91]) box(0,0,z,2.25,13,2.25)
    box(0,13,0,w,2,d)
  } else if (name==='rose-crystal-palace') {
    drum(27,3.72)
    ramp(0,28,13,10,3.72)
    for (let i=0;i<18;i++) {
      const a = (i+.5)*Math.PI/9
      box(22*Math.sin(a),3.72,22*Math.cos(a),1.44,10.8,1.44)
    }
    for (const s of [-1,1]) {
      box(s*26,0,0,15,20,16)
      for (const t of [-1,1]) box(s*16,0,t*22,12,17,12)
    }
    drum(2.1,17)
  } else if (name==='wall-tower') drum(4.89,19.44)
  else if (name==='wall-24' || name==='wall-corner') {
    box(0,0,0,w,12.46,d)
    for (const s of [-1,1]) box(0,12.46,s*(d/2-.4),w,1.49,.41)
  } else if (name==='fountain') drum(w/2,1)
  else if (name.startsWith('minaret-') || name==='lighthouse') drum(w*.33,h*.63)
  else if (name==='crane') shapes.push(new CylinderGeometry(1.73,1.73,1,12).translate(0,.5,-1.97))
  else if (name==='exedra') {
    for (let i=-4;i<=4;i++) {
      const a=i*Math.PI/9
      shapes.push(new BoxGeometry(3.12,5,1.57).translate(0,2.5,-8).rotateY(a).translate(0,0,4))
    }
  } else if (name.startsWith('house-') || name==='villa-dome') {
    const tall = name==='house-4'||name==='villa-dome'
    const apron = tall ? 3.38 : ['house-2','house-6','house-7'].includes(name) ? 2.47 : 1.3
    box(0,0,-apron/2,w-.45,h,d-apron)
    ramp(0,(d-apron)/2,w*(tall ? .63 : .52),apron,tall ? 1.98 : .54)
  } else if (name.startsWith('stall-')) box(0,0,.4,w,1.22,1.46)
  else if (name==='basin') drum(1.7,.7)
  else if (name==='game-table') drum(.62,.8)
  else if (name==='cart') box(0,0,0,1.8,1.4,2.3)
  else if (!['vine','awning-3','awning-6','banner','carpet','lamp-garland','washing','blind-bay'].includes(name))
    box(0,0,0,w,name.startsWith('wharf') || name==='mole-20' ? h-.42 : name==='bridge-pier' ? 23.4 : h,d)
  return shapes
}
