import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'
import type { Yield } from './house.ts'
import type { garden, Part } from '../../flora/index.ts'
import { part } from './parts.ts'
import { reach } from './reach.ts'
import { Shell } from './shell.ts'

// Collects what the builders ask for and hands it to the baker in few, streamable pieces.
export function mason(ctx:BakeContext,plants:ReturnType<typeof garden>) {
  const shells=new Map<string,Shell>(), places=new Map<string,Matrix4[]>()
  const solids:BufferGeometry[]=[], loose:number[]=[], perches:number[]=[], shades:number[]=[]
  const stacks:number[]=[], lamps:Vector3[]=[], outline:BufferGeometry[]=[]
  const kinds={ridge:0,sill:1,step:2}
  const small:Record<string,Vec3>={barrel:[.7,.86,.7],crate:[.8,.55,.6],sacks:[1.2,.7,.8],bench:[1.7,.5,.42],tub:[.76,.6,.76],picket:[2,.9,.1],
    drystone:[2.06,.95,.44],post:[.2,1.2,.2],stall:[3,.86,1.2],cart:[1.7,1.2,2.4],rick:[2.6,2.4,2.6],nets:[2.6,1.7,.2]}
  function shell(x:number,z:number,size=48) {
    const name='shell-'+Math.floor(x/size)+'/'+Math.floor(z/size)
    if(!shells.has(name)) shells.set(name,new Shell(ctx.site.id+name))
    return shells.get(name)!
  }
  function solid(m:Matrix4,x:number,y:number,z:number,w:number,h:number,d:number) {
    solids.push(new BoxGeometry(w,h,d).translate(x,y+h/2,z).applyMatrix4(m))
  }
  function face(p:Vec3[]) { for(let i=2;i<p.length;i++) loose.push(...p[0],...p[i-1],...p[i]) }
  // A block of shadow: walls and, with a rise, a roof over them.
  function shade(m:Matrix4,x:number,y:number,z:number,half:number,rise:number,length:number,along:boolean,foot=-3) {
    const p=new Vector3(x,y,z).applyMatrix4(m), yaw=Math.atan2(m.elements[8],m.elements[10])+(along?0:Math.PI/2)
    shades.push(p.x,p.y,p.z,yaw,half,rise,length,foot)
    outline.push(prism(shades.slice(-8)))
    return prism([...shades.slice(-8,-1),-.1])
  }
  const out:Yield={
    put(name,m) {
      if(!places.has(name)) places.set(name,[])
      places.get(name)!.push(m)
      if(name==='lantern') lamps.push(new Vector3(0,0,.7).applyMatrix4(m))
      if(name.startsWith('pots-')) stacks.push(m.elements[12],m.elements[13]+.7,m.elements[14])
      potted(plants,name,m)
      const s=small[name]
      if(s) solid(m,0,name==='drystone'?-1:0,0,s[0],s[1]+(name==='drystone'?1:0),s[2])
    },
    solid,
    roof:(m,x,y,z,half,rise,length,along)=>{ solids.push(shade(m,x,y,z,half,rise,length,along)) },
    perch(kind,p) { perches.push(p.x,p.y,p.z,kinds[kind]) },
  }
  function floats(name:string,data:number[]) {
    const f=new Float32Array(data), w=Math.min(500,f.length), h=Math.ceil(f.length/w), bytes=new Uint8Array(w*h*4)
    bytes.set(new Uint8Array(f.buffer))
    ctx.texture(name,w,h,bytes)
  }
  function finish(extra:BufferGeometry[]=[],keep=(_:number)=>true) {
    for(const [name,s] of shells) {
      ctx.mesh({name,geometry:s.geometry(),position:[0,0,0],ink:0,tone:1},{repeated:true,authored:true})
      ctx.place(name,[new Matrix4()])
    }
    for(const [name,list] of places) {
      ctx.mesh({name,geometry:part(name),position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize:reach[name]<100?40:110})
      ctx.place(name,list)
    }
    const quads=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(loose,3))
    ctx.collider('stone',mergeGeometries([...solids.map(g=>bare(g)),...loose.length?[quads]:[],...extra.map(g=>bare(g))]))
    floats('perches',perches)
    floats('shades',shades)
    floats('stacks',stacks)
    ctx.silhouette({name:'skyline',geometry:mergeGeometries(outline.filter((_,i)=>keep(i))),position:[0,0,0],ink:0,tone:.8})
    const n=[...shells.values()].reduce((a,s)=>a+s.triangles,0)
    console.log(ctx.site.id,shells.size,'shells',n,'triangles',[...places].map(([k,v])=>k+' '+v.length).join(', '),perches.length/4,'perches')
  }
  return {shell,out,solid,face,shade,lamps,floats,finish,places,perches}
}
export type Mason=ReturnType<typeof mason>

// What stands in the tubs and boxes grows like everything else in the garden.
export function potted(plants:ReturnType<typeof garden>,name:string,m:Matrix4) {
  const p=new Vector3(), e=m.elements
  const grow=(kind:Part,x:number,y:number,z:number,size:number)=>{
    p.set(x,y,z).applyMatrix4(m)
    plants.add(kind,p.x,p.y,p.z,p.x*7+p.z*3,size)
  }
  const pick=Math.floor(Math.abs(e[12]*7.3+e[14]*3.1))
  if(name==='tub') grow((['rosebush','orange','cypress','rosebush'] as const)[pick%4],0,.42,0,[.62,.36,.2,.55][pick%4])
  if(name==='flowers') for(let i=0;i<3;i++) grow((['poppy','rose','meadow','lavender'] as const)[(pick+(i===1?1:0))%4],i*.34-.34,-.2,.2,.62)
}

function bare(g:BufferGeometry) {
  const flat=g.index?g.toNonIndexed():g
  return new BufferGeometry().setAttribute('position',flat.getAttribute('position'))
}

export function prism(s:ArrayLike<number>) {
  const [x,y,z,yaw,half,rise,length,foot]=Array.from(s), l=length/2
  const m=new Matrix4().makeRotationY(yaw).setPosition(x,y,z)
  const p=[[-half,foot,l],[half,foot,l],[half,0,l],[0,rise,l],[-half,0,l],[-half,foot,-l],[half,foot,-l],[half,0,-l],[0,rise,-l],[-half,0,-l]]
  const faces=[[0,1,2],[0,2,4],[4,2,3],[6,5,9],[6,9,7],[7,9,8],[1,6,7],[1,7,2],[2,7,8],[2,8,3],[5,0,4],[5,4,9],[9,4,3],[9,3,8]]
  const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(faces.flat().flatMap(i=>p[i]),3)).applyMatrix4(m)
  g.computeVertexNormals()
  return g
}
