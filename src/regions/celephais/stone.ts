import { MeshoptSimplifier } from 'meshoptimizer'
import {
  BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, Matrix4, PlaneGeometry, SphereGeometry, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { strokes } from '../../../tools/bake/strokes/index.ts'
import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'
import { facing } from './terraces.ts'
import { kit, middle } from './kit/index.ts'
import { solids } from './kit/collision.ts'
import { leaf } from './kit/walls.ts'
import { sides } from './kit/model.ts'
import { fountainJets } from './kit/market.ts'
import { jets } from '../_kit-oukranos/jet.ts'
import { sizes, type PartName, type Material } from './kit/parts.ts'
import { offset, terraces, type Quarter, type Terrace } from './plan.ts'

const colours: Record<Material,number> = {
  marble:0xfff6eb, 'marble-shade':0xe7d8cb, turquoise:0x54dede, tile:0x05aebd,
  gold:0xffbe3e, bronze:0xb87536, onyx:0x5d7498, 'rose-crystal':0xffabb6, timber:0x87543d,
  'cloth-red':0xff2713, 'cloth-saffron':0xffad18, 'cloth-blue':0x215acf, glass:0x2d495d,
  leaf:0x247751, blossom:0xff576c,
}

export function paint(g:BufferGeometry, tint:Material|number) {
  const { position, color } = g.attributes
  const rgb = new Color(typeof tint==='number'?tint:colours[tint])
  const data = new Float32Array(position.count*3), shade=new Color()
  for (let i=0;i<position.count;i++) {
    if (color) shade.fromBufferAttribute(color,i).multiply(rgb).toArray(data,i*3)
    else rgb.toArray(data,i*3)
  }
  return g.setAttribute('color',new Float32BufferAttribute(data,3))
}

export function join(parts:BufferGeometry[]) {
  for (const g of parts) {
    for (const k of Object.keys(g.attributes)) if (!['position','normal','color'].includes(k)) g.deleteAttribute(k)
    if (!g.index) g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
  }
  return mergeGeometries(parts)
}

export const pose = (x:number,y:number,z:number,yaw=0) => new Matrix4().makeRotationY(yaw).setPosition(x,y,z)
export const box = (x:number,y:number,z:number,w:number,h:number,d:number,yaw=0) =>
  new BoxGeometry(w,h,d).applyMatrix4(pose(x,y+h/2,z,yaw))

export function masonry(ctx:BakeContext) {
  const id=ctx.site.id as Quarter
  const [ox,,oz]=offset(id)
  const covered:Terrace[]=[], stairways:Terrace[]=[], flanks:Matrix4[]=[]
  const placements = new Map<PartName,Matrix4[]>()
  const stone:BufferGeometry[]=[], solid:BufferGeometry[]=[], horizon:BufferGeometry[]=[]
  const local=([x,y,z]:Vec3):Vec3=>[x-ox,y,z-oz]

  function show(name:string, geometry:BufferGeometry, at:Vec3=[0,0,0], matrices?:Matrix4[], cellSize?:number) {
    const surface={ name,geometry:geometry.hasAttribute('flow')?geometry:strokes(geometry,{axis:[0,1,0]}),position:local(at),tone:1,ink:0 }
    if (matrices) {
      ctx.mesh(surface,{repeated:true,cellSize})
      ctx.place(name,matrices)
    } else ctx.mesh(surface)
  }
  function part(name:PartName,x:number,y:number,z:number,yaw=0) {
    if (!placements.has(name)) placements.set(name,[])
    const m=pose(x,y,z,yaw)
    placements.get(name)!.push(m)
    const shapes=solids(name)
    if(name==='bronze-gate') {
      shapes[3]=box(0,10.2,0,14.92,10.8,10.2)
      for(const s of sides) shapes.push(box(-leaf.width/2,0,0,leaf.width,leaf.height,.4)
        .applyMatrix4(pose(s*leaf.hinge,0,leaf.front,leaf.yaw(s))))
    }
    if(name==='rose-crystal-palace') {
      const p=shapes[0].attributes.position
      for(let i=0;i<p.count;i++) if(p.getZ(i)>23) p.setZ(i,23)
    }
    if(name==='bridge-pier') for(const side of [-1,1]) shapes.push(box(0,23.4,side*8.37,13.6,.515,3.58))
    if(name.startsWith('house-')) {
      const [w,d,h]=sizes[name]
      const [,roof,front]=kit[name].sockets!.roof
      shapes[0].scale(1,roof/h,1)
      const centre=pose(0,0,(front+1-d/2)/2).premultiply(m).elements
      const across=Math.abs(Math.cos(yaw))>.5
      const a=w*.39, b=(front+1+d/2)*.38
      const u=across?a:b, v=across?b:a
      covered.push([centre[12]-u,centre[14]-v,centre[12]+u,centre[14]+v,y])
    }
    for(const g of shapes) solid.push(g.applyMatrix4(m))
  }
  function slab(l:number,b:number,r:number,f:number,y:number,base:number) {
    const g=box((l+r)/2,base,(b+f)/2,r-l,y-base,f-b)
    solid.push(g.clone())
    stone.push(paint(g,'marble'))
  }
  function stairs(x:number,z:number,y:number,top:number,w:number,length:number,yaw=0) {
    const n=Math.ceil((top-y)/.3), depth=length/n
    const m=pose(x,y,z,yaw)
    const end=z-Math.cos(yaw)*length
    stairways.push([x-w/2,Math.min(z,end),x+w/2,Math.max(z,end),y])
    for(let j=0;j<n;j++) {
      const rise=(top-y)/n, z0=-j*depth
      const tread=new PlaneGeometry(w,depth).rotateX(-Math.PI/2).translate(0,(j+1)*rise,z0-depth/2)
      const riser=new PlaneGeometry(w,rise).translate(0,(j+.5)*rise,z0)
      stone.push(paint(tread.applyMatrix4(m),j%3===0?0xffecd1:0xfff9eb),paint(riser.applyMatrix4(m),0xadb2ce))
      for(const s of [-1,1]) {
        const h=(j+1)*rise
        const side=new PlaneGeometry(depth,h).rotateY(s*Math.PI/2).translate(s*w/2,h/2,z0-depth/2)
        stone.push(paint(side.applyMatrix4(m),'marble-shade'))
      }
    }
    // Blind arches climb the flanks of the great flights.
    for(let d=length-2.6;(top-y)*(d-2.2)/length>2.7;d-=5.2) for(const s of [-1,1]) {
      const h=(top-y)*(d-2.2)/length
      flanks.push(pose(s*w/2,0,-d,s*Math.PI/2).premultiply(m).scale(new Vector3(.62,(h-.7)/16.7,.75)))
    }
    const ramp=box(0,-.2,-length/2,w,.2,length)
    const p=ramp.attributes.position
    for(let i=0;i<p.count;i++) if (p.getY(i)>-.1) p.setY(i,-p.getZ(i)*(top-y)/length)
    solid.push(ramp.applyMatrix4(m))
  }

  for(const [l,b,r,f,y] of terraces[id]) {
    const base = y===44&&id==='celephais'||y===35 ? 22.9 : -10
    solid.push(box((l+r)/2,base,(b+f)/2,r-l,y-base,f-b))
    horizon.push(paint(box((r+l)/2,-6,(b+f)/2,r-l,y+6,f-b),'marble'))
  }


  function finish() {
    if(id==='celephais') covered.push([-6,-168,6,-77,23])
    const {surfaces,bays}=facing(id,covered,stairways)
    stone.push(...surfaces)
    if(bays.length || flanks.length) placements.set('blind-bay',[...bays,...flanks])
    const fountains=placements.get('fountain')
    if(fountains) {
      const geometry=jets(fountains.flatMap(fountainJets)).translate(-ox,0,-oz)
      ctx.mesh({name:'jets',position:[0,0,0],geometry,ink:0,tone:1},{repeated:true,authored:true})
      ctx.place('jets',[new Matrix4()])
    }
    const ornaments=new Map<BufferGeometry,Matrix4[]>()
    for(const [name,matrices] of placements) {
      const pieces:BufferGeometry[]=[]
      const [a,,c]=matrices[0].elements.slice(12,15)
      const x=a-48,z=c-48
      for(const {geometry:g,material,matrix} of kit[name].build('celephais/'+name)) {
        if(matrix) {
          if(!ornaments.has(g)) ornaments.set(g,[])
          for(const m of matrices) ornaments.get(g)!.push(m.clone().multiply(matrix))
        } else if(material==='rose-crystal') show(material,g,[a,65,c])
        else {
          // Recess the circular courses behind the last palace tread.
          if(name==='rose-crystal-palace' && (material==='marble'||material==='gold')) {
            const p=g.attributes.position
            for(let i=0;i<p.count;i++) {
              const x=Math.abs(p.getX(i))
              if(p.getZ(i)>23 && x<9 && x!==6.5 && p.getY(i)<=3.721) p.setZ(i,23)
            }
          }
          pieces.push(g)
        }
      }
      for(const m of matrices) {
        m.elements[12]-=x
        m.elements[14]-=z
      }
      show(name==='minaret-52'?'skyline':name,mergeGeometries(pieces),[x,0,z],matrices)
      if(name.startsWith('house-')) {
        show('mid-'+name,mergeGeometries(middle(name)),[x,0,z],matrices)
        show('far-'+name,facade(name),[x,0,z],matrices)
      }
      if(name==='blind-bay') show('flat-bay',mergeGeometries(middle(name)),[x,0,z],matrices,400)
      if(name.startsWith('statue-')) show('far-'+name,bronze(pieces),[x,0,z],matrices)
      if(name==='wall-24') show('far-wall-24',rampart(),[x,0,z],matrices)
    }
    for(const [i,[g,poses]] of [...ornaments].entries()) show('ornament-'+i,g,[0,0,0],poses)
    show('terraces',join(stone))
    ctx.collider('masonry',join(solid).translate(-ox,0,-oz))
    ctx.silhouette({ name:'horizon',geometry:join(horizon),position:local([0,0,0]),tone:1,ink:0 })
  }
  return { id, stone, solid, horizon, show, part, slab, stairs, finish }
}
export type City = ReturnType<typeof masonry>

// Match the apron, street elevation and roof line of the full residence.
function facade(name:PartName) {
  const [w,d,h]=sizes[name]
  const [,roof,f]=kit[name].sockets!.roof
  const depth=d/2+f+.7,z=(f+1-d/2)/2
  const body=paint(box(0,0,z,w-.52,roof,depth),'marble')
  const {position,color}=body.attributes
  for(let i=0;i<position.count;i++) if(position.getY(i)<1) color.setXYZ(i,.42,.44,.57)
  const pieces=[body,paint(box(0,roof-.42,z,w,.46,depth+.48),0xffe3ae),
    paint(box(0,roof*.5,z,w-.22,.27,depth+.16),0xbbac9d)]
  for(let i=-1;i<=1;i++) for(let j=0;j<2;j++) {
    const x=i*w*.29,y=j*roof*.46
    const bottom=y+roof*.089
    pieces.push(paint(new PlaneGeometry(1.55,roof*.23).translate(x,bottom+roof*.115,f+.89),!j&&!i?'timber':'glass'),
      paint(new PlaneGeometry(1.57,.18).translate(x,bottom+roof*.222,f+.9),'gold'),
      paint(new PlaneGeometry(1.02,.47).translate(x,bottom+roof*.23+.215,f+.89),'glass'))
  }
  for(const y of [.22,.68]) {
    for(const s of [-1,1]) for(const u of [-.24,.24]) pieces.push(paint(new PlaneGeometry(1.3,roof*.22)
      .rotateY(s*Math.PI/2).translate(s*(w/2-.24),roof*y,z+u*depth),'glass'))
    for(const u of [-.3,0,.3]) pieces.push(paint(new PlaneGeometry(1.5,roof*.22)
      .rotateY(Math.PI).translate(u*w,roof*y,z-depth/2-.02),'glass'))
  }
  pieces.push(paint(new PlaneGeometry(w-.39,.36).translate(0,roof-.69,f+.93),'tile'))
  // The tiled frieze, the shutters and the washing carry the colour of a
  // street further than its carving does.
  pieces.push(paint(box(0,roof-1.02,z,w-.3,.42,depth+.22),'turquoise'))
  const tint=[0x0f8f9c,0x2b63b8,0x18806a,0xb8482c][Number(name.at(-1))%4]
  for(const j of [0,1]) for(const i of [-1,0,1]) if(i||j) for(const s of [-1,1])
    pieces.push(paint(new PlaneGeometry(.5,roof*.22).translate(i*w*.29+s*1.05,(j*.46+.2)*roof,f+.9),tint))
  if(h-roof<2) pieces.push(paint(new PlaneGeometry(2.9,2.4).rotateX(-Math.PI*.46).translate(w*.18,roof+2,z),tint===0xb8482c?'cloth-saffron':'cloth-red'))
  if(h-roof>2) {
    const x=name==='house-8'?-4:0
    pieces.push(paint(box(x,roof,z-.48,5.8,2.93,5.8),'marble'),
      paint(new SphereGeometry(2.64,9,4,0,Math.PI*2,0,Math.PI/2)
        .scale(1,(h-roof-2.93)/2.64,1).translate(x,roof+2.93,z-.48),name==='house-7'?'gold':'tile'))
  }
  return join(pieces)
}

// At the far end of the bay retain each sculptor's outline, including the
// instrument and outstretched arms. Keep the plinth unaltered.
function bronze(parts:BufferGeometry[]) {
  const outline=join(parts.map(g=>{
    const faces=g.index!.array
    const reduced=g.clone()
    if(faces.length>3900) {
      const [index]=MeshoptSimplifier.simplifySloppy(new Uint32Array(faces),
        g.attributes.position.array as Float32Array,3,null,3900,.07)
      reduced.setIndex(Array.from(index))
    }
    const flat=reduced.toNonIndexed()
    flat.computeVertexNormals()
    return flat
  }))
  return strokes(outline,{axis:[0,1,0]}).deleteAttribute("strokeUv")
}

function rampart() {
  const parts=[paint(box(0,0,0,24,12.45,4.46),'marble'),
    paint(box(0,10.3,0,24,1.39,4.54),'turquoise'),
    paint(box(0,11.7,0,24,.18,4.7),'gold')]
  for(const s of [-1,1]) {
    parts.push(paint(box(0,13.65,2.1*s,24,.28,.54),'marble'))
    for(let i=0;i<19;i++) parts.push(paint(box(-11.4+i*24/19,12.45,2.1*s,.31,1.2,.35),'marble'))
    for(const x of [-8,0,8]) parts.push(paint(box(x,0,s*2.25,1.04,12.4,.42),'marble'))
  }
  return join(parts)
}
