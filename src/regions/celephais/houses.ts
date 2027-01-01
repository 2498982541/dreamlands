import { kit } from './kit/index.ts'
import { CylinderGeometry, SphereGeometry, type Matrix4 } from 'three'
import { random } from '../../core/random.ts'
import { sizes, type PartName } from './kit/parts.ts'
import { box, join, paint, pose, type City } from './stone.ts'
import { threshold } from './dressing.ts'
import type { Quarter, Terrace } from './plan.ts'

const plots: Record<Quarter,Terrace[]> = {
  celephais:[
    [-102,-161,-26,-94,23],[-100,-191,-21,-173,23],[-101,-87,-48,-74,23],[21,-109,45,-79,23],
    [74,-111,105,-79,23],[28,-188,42,-130,44],[81,-189,108,-130,44],
  ],
  'celephais-orchards':[
    [-205,-221,-110,-93,23],[-444,-180,-358,-151,23],[-444,-68,-356,-42,23],[-205,-77,-116,-48,23],
  ],
  'celephais-east':[
    [113,-189,154,-107,23],[167.5,-188,222,-107,35],[111,-96,170,-49,23],[195,-96,221,-49,23],
    [194,-45,223,64,23],
  ],
  'celephais-quays':[
    [-189,0,-118,62,5],[119,0,188,62,5],[-188,-41,-113,-14,5],[146,-41,188,-14,5],
  ],
  'celephais-gardens':[
    [-101,-228,-22,-196,23],[27,-230,106,-197,44],[114,-229,179,-196,23],
    [-169,-287,-87,-240,44],[30,-286,178,-252,44],
    [-169,-373,-119,-295,65],[-18,-373,133,-297,65], [171,-373,183,-297,65],
  ],
}

const types:Record<Quarter,number[]> = {
  celephais:[1,2,5,7], 'celephais-orchards':[1,2,3], 'celephais-east':[3,4,7],
  'celephais-gardens':[4,5,6,8], 'celephais-quays':[1,2],
}

export function houses(city:City) {
  const { id, part, horizon } = city
  const rng=random(id+' lanes'), porch=random(id+' thresholds')
  const trees:Matrix4[]=[], domes:Matrix4[]=[]
  let count=0
  const family=types[id]
  for(const [l,b,r,f,y] of plots[id]) {
    const vertical=f-b>r-l
    const depth=vertical?r-l:f-b, length=vertical?f-b:r-l
    const rows=Math.max(1,Math.floor(depth/(id==='celephais-gardens'?14.4:12.8)))
    const pitch=depth/rows, phase=rng()*6
    for(let i=0;i<rows;i++) {
      const sign=i%2?1:-1
      const gap=1.65+rng()*.9
      let u=rng()*1.6
      while(length-u>=9) {
        const options=family.filter(k=>{
          const [w,d]=sizes['house-'+k as PartName]
          return w<=length-u && d<=pitch-1.4
        })
        if (!options.length) break
        const name='house-'+options[Math.floor(rng()*options.length)] as PartName
        const [w,d,h]=sizes[name], t=u+w/2
        const curve=.034*t+phase
        const v=(i+.5)*pitch + Math.min(2.3,(pitch-d)*.29)*Math.sin(curve)
        const x=vertical?l+v:l+t, z=vertical?b+t:b+v
        const yaw=(vertical?Math.PI/2:0)+(sign===1?0:Math.PI)+(vertical?1:-1)*.069*Math.cos(curve)+.062*(rng()-.5)
        const vacant=(id==='celephais-east'&&Math.abs(z+82)<9 && x<170)
          ||(id==='celephais-orchards'&&Math.abs(z+143)<8 && Math.abs(x+161)<12)
          ||(id==='celephais-gardens'&&Math.abs(x-139)<17 && z>-234)
        if (!vacant) {
          part(name,x,y,z,yaw)
          threshold(city,name,pose(x,y,z,yaw),yaw,porch)
          const [,roof,front]=kit[name].sockets!.roof
          if (++count%5===0 && h-roof<2) domes.push(pose(x,y+roof,z,yaw).multiply(pose(0,0,(front+1-d/2)/2)))
          if (count%3===0) horizon.push(paint(box(x,y,z,w+3,h,d+2,yaw),'marble'))
        }
        u+=w+gap
        if (rng()<.075 && u+5<length) {
          trees.push(pose(vertical?x:l+u+1,y,vertical?b+u+1:z))
          u+=6
        }
      }
    }
  }
  const roof=join([paint(new CylinderGeometry(3.6,3.8,.6,12),'gold'),
    paint(new SphereGeometry(3.5,12,5,0,Math.PI*2,0,Math.PI/2),'tile'),
    paint(new CylinderGeometry(.02,.32,1.8,8).translate(0,4,0),'gold')])
  city.show('cupolas',roof,[0,0,0],domes)
  return trees
}
