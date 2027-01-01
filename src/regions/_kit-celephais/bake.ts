import { BoxGeometry, Color, Matrix4, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Bake } from '../../core/site.ts'
import { kit, statuesFile } from '../celephais/kit/index.ts'
import type { PartName } from '../celephais/kit/parts.ts'
import { solids } from '../celephais/kit/collision.ts'
import { Model, gilt, ivory, shade, sides } from '../celephais/kit/model.ts'
import { fountainJets, garland } from '../celephais/kit/market.ts'
import { jets } from '../_kit-oukranos/jet.ts'

export const inputs = ['src/regions/celephais/kit/*.ts',statuesFile]
const half = Math.PI/2
const matrix = (x: number,y: number,z: number,yaw = 0) => new Matrix4().makeRotationY(yaw).setPosition(x,y,z)

export const bake: Bake = async ctx => {
  const places = new Map<PartName,Matrix4[]>()
  const paving = new Model('reflected sky')
  const floor = new Model('summer')
  const proxy: BufferGeometry[] = [], collisions: BufferGeometry[] = []
  function add(name: PartName,x: number,z: number,y = 0,yaw = 0) {
    if (!places.has(name)) places.set(name,[])
    const pose = matrix(x,y,z,yaw)
    places.get(name)!.push(pose)
    for (const g of solids(name)) collisions.push(g.applyMatrix4(pose))
    const { footprint:[w,d],height:h } = kit[name]
    if (h>=8) proxy.push(new BoxGeometry(w,h,d).translate(0,h/2,0).applyMatrix4(pose))
  }
  function plinth(x: number,z: number,w: number,d: number) {
    floor.box(shade,x,-3.57,z,w,6.9,d)
    floor.box(ivory,x,-.18,z,w+.14,.32,d+.14)
    const step = w>50 ? 2.5 : 1
    paving.patch(ivory,Math.ceil(w/step),Math.ceil(d/step),(u,v) => [x+(u-.5)*w,0,z+(.5-v)*d])
    floor.box(gilt,x,-.41,z,w+.16,.12,d+.16)
    collisions.push(new BoxGeometry(w,7,d).translate(x,-3.5,z))
  }
  plinth(0,-13,42,80)
  for (let i=0;i<11;i++) {
    const z=18-i*6
    add('colonnade-6',-8.51,z,0,half)
    if (i%3!==1) add('planter',-4.49,z+.05)
    if (i%2) add('urn',4.79,z+1)
  }
  for (const [i,z] of [15,4.72,-5.73,-17.5,-30.9,-42.4].entries()) {
    const name = (['house-1','house-2','house-3','house-4','house-5','house-1'] as const)[i]
    add(name,5+kit[name].footprint[1]/2,z,0,-half)
    if (i%3) add('awning-6',5.59,z,2.93,-half)
    add('vine',5.93,z-3.3,2.57,-half)
    for (let j=0;j<5;j++) garland(floor,5.69,5.19,z+j-2,.41,9)
  }
  add('street-arch',0,-49)
  add('statue-trumpeter',5.63,-49,14.44,-1.06)
  for (const s of sides) add('wall-24',s*21,-49)
  add('minaret-40',18,-45)
  add('minaret-52',-16,-46)
  add('minaret-28',12,-39)
  add('stall-fruit',3.71,-19,0,-half)
  add('stall-cloth',3.71,-24,0,-half)
  add('lamp',3.93,-11.6)
  for (let i=-6;i<6;i++) for (let j=-46;j<19;j++) {
    const x=i*1.2,z=j*1.2
    paving.patch('onyx',6,5,(u,v) => [x+1.196*u,.014,z-1.195*v])
  }

  plinth(156,0,132,36)
  add('bronze-gate',158,0)
  for (const s of sides) {
    add('wall-24',158+s*29,0)
    add('wall-tower',158+s*46.5,0)
    add('statue-lion',158+s*10,11)
    add('statue-helmsman',158+s*28.9,0,12.46)
    add('banner',158+s*24,1,12.46)
  }
  add('wall-stair',100,0)
  add('wall-corner',214.5,0)
  add('statue-woman-with-lamp',146,4,22.37)
  add('statue-trumpeter',170,4,22.37,.94)

  plinth(-135,-1,91,40)
  let cursor=-174
  for (const name of ['house-1','house-2','house-3','house-4','house-5','house-6'] as const) {
    const [w,d] = kit[name].footprint
    const x=cursor+w/2
    add(name,x,7-d/2)
    for (const s of sides) add('planter',x+s*w*.397,7.63)
    cursor+=w+1.43
  }
  add('house-7',-161,-12)
  add('house-8',-138,-13)
  add('villa-dome',-111,-12)

  plinth(-23,-277,118,30)
  for (const [i,name] of (['minaret-28','minaret-40','minaret-52','minaret-64','lighthouse'] as const).entries())
    add(name,[-67,-50,-32,-12,18][i],-277)

  add('bridge-arch-60',0,-146,-7)
  for (const s of sides) {
    add('bridge-arch-40',s*64,-146)
    add('bridge-pier',s*37,-146,-.6)
    add('statue-trumpeter',s*37,-137.6,23.34,s*.89)
    add('bridge-approach',s*99,-146,0,s>0 ? Math.PI : 0)
    for (const x of [13,26,51,66,78]) add('banner',s*x,-138.59,22.8)
  }
  plinth(-34,-119,55,26)
  add('warehouse',-39,-116)
  add('wharf-20',-26,-100,-4.58)
  add('wharf-stair',-10,-100,-4.58)
  add('mole-20',-46,-101.5,-6.58)
  add('crane',-19,-99,0,2.24)
  add('crates',-24,-97)
  add('jars',-29,-98)

  plinth(326,0,85,72)
  add('rose-crystal-palace',326,0)
  for (const s of sides) for (let i=0;i<5;i++) {
    add('balustrade-6',326+s*(10+6*i),35.52)
    add('planter',326+s*(10+6*i),34)
  }
  plinth(120,99,48,39)
  add('exedra',118,89)
  add('steps-12',110,97)
  add('fountain',114,101)
  add('stall-fruit',120,102)
  add('stall-cloth',124.12,101)
  add('stall-fish',128.11,100)
  add('awning-3',132,98.34,2.8)
  add('house-7',133,94)
  add('bench',116,107)
  add('lamp',113,106)
  add('urn',122.4,105)
  add('planter',124.63,106)
  add('crates',129,105)
  add('jars',127,106)
  add('banner',118,101)
  ctx.mesh({name:'jets',position:[0,0,0],geometry:jets(places.get('fountain')!.flatMap(fountainJets)),ink:0,tone:1},{repeated:true,authored:true})
  ctx.place('jets',[new Matrix4()])
  ctx.collider('landings',mergeGeometries(collisions))
  ctx.silhouette({name:'skyline',position:[0,0,0],geometry:mergeGeometries(proxy),ink:0,tone:1})

  function show(name: string, geometry: BufferGeometry, poses: Matrix4[]) {
    const common = {name,geometry,position:[0,0,0] as const,ink:0,tone:1}
    if (poses.length===1) {
      const transform = poses[0]
      const flow = geometry.attributes.flow
      const t = new Vector3()
      for (let i=0;i<flow.count;i++) {
        t.fromBufferAttribute(flow,i).transformDirection(transform)
        flow.setXYZ(i,t.x,t.y,t.z)
      }
      ctx.mesh({...common,geometry:geometry.applyMatrix4(transform)})
    }
    else {
      ctx.mesh(common,{repeated:true})
      ctx.place(name,poses)
    }
  }
  const ornaments = new Map<BufferGeometry,Matrix4[]>()
  for (const [name,poses] of places) {
    const pieces: BufferGeometry[] = []
    for (const {matrix:local,material,geometry} of kit[name].build(name)) {
      if (local) {
        if (!ornaments.has(geometry)) ornaments.set(geometry,[])
        for (const pose of poses) ornaments.get(geometry)!.push(pose.clone().multiply(local))
      } else if (material==='rose-crystal') show(material,geometry,poses)
      else pieces.push(geometry)
    }
    show(name,mergeGeometries(pieces),poses)
  }
  for (const [i,[g,poses]] of [...ornaments].entries()) show('ornament-'+i,g,poses)
  for (const {material,geometry} of floor.surfaces()) show('shore-'+material,geometry,[new Matrix4()])

  const shadows = []
  for (const [name,poses] of places) {
    const {footprint:[w,d],height} = kit[name]
    for (const {elements:p} of poses) {
      if (p[13]!==0 || name==='street-arch') continue
      const span = Math.abs(p[0])*w+Math.abs(p[8])*d, depth = Math.abs(p[2])*w+Math.abs(p[10])*d
      shadows.push({x:p[12],z:p[14],rx:span*.43,rz:depth*.4,h:Math.min(height,4.5)})
    }
  }
  for (const {material,geometry} of paving.surfaces()) {
    const {position,color,inkTone} = geometry.attributes
    const gold = new Color(0xffdfa7), sky = new Color(0x448ad7), deep = new Color(0x1f3164)
    const tile = new Color()
    for (let i=0;i<position.count;i++) {
      const x = position.getX(i), z = position.getZ(i)
      let shadow = 1
      for (const o of shadows) {
        const dx=x-o.x, dz=z-o.z
        if (Math.abs(dx)>o.rx+5 || Math.abs(dz)>o.rz+5) continue
        const t = Math.max(0,Math.min(o.h,dx*.68-dz*.78))
        const dist = Math.hypot(Math.max(0,Math.abs(dx-.68*t)-o.rx),Math.max(0,Math.abs(dz+.78*t)-o.rz))
        shadow = Math.min(shadow,.24+t*.046+dist*.54)
      }
      const fleck = paving.rand()
      if (material==='onyx') {
        const sun = Math.sin(z*1.047+x*.79+.44*fleck)
        tile.copy(deep).lerp(sky,fleck*.85)
        if (x<1.9 && sun>.17) tile.lerp(gold,.36+.61*paving.rand())
        if (Math.sin(6*x+z*.71+fleck)>.968) tile.lerp(gold,.81)
        color.setXYZ(i,tile.r,tile.g,tile.b)
      }
      inkTone.setY(i,shadow*(.68+.31*fleck))
    }
    show('court-'+material,geometry,[new Matrix4()])
  }
  const sea = new Model('Naraxa')
  sea.patch('onyx',32,44,(u,v) => [96*u,0,-96*v])
  const g = sea.surfaces()[0].geometry
  const tones = [0x0b61af,0x0b97ce,0x0975ba,0x2477c1,0x589ed8,0x93e8ff,0xfff7d7]
  const c = g.attributes.color
  for (let i=0;i<c.count;i++) {
    const k = i%33===0 || i%33===32 || i<33 || i>=c.count-33 ? 2 : Math.floor(sea.rand()**2*tones.length)
    const col = new Color(tones[k])
    c.setXYZ(i,col.r,col.g,col.b)
  }
  const waves = []
  for (let x=-3;x<5;x++) for (let z=-3;z<=2;z++) waves.push(matrix(x*96,-2.2,z*96))
  // The outer eight sheets reach the horizon without paying for hundreds of small cells.
  for (let x=-1;x<=1;x++) for (let z=-1;z<=1;z++) {
    if (!x && !z) continue
    const width = x ? 24 : 8, depth = z ? 24 : 6
    const left = x<0 ? -27 : x>0 ? 5 : -3
    const front = z<0 ? -4 : z>0 ? 26 : 2
    waves.push(matrix(left*96,-2.2,front*96).scale(new Vector3(width,1,depth)))
  }
  show('water',g,waves)
}
