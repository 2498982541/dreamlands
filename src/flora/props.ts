import { flock, sheep } from '../creatures/sheep.ts'
export { sheep }
import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, FrontSide, IcosahedronGeometry, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, Matrix4, Mesh,
  MeshBasicMaterial, Float32BufferAttribute, type Object3D, type Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../core/random.ts'
import type { SiteDef } from '../core/site.ts'
import type { MaterialFactory } from '../render/material.ts'
import { materials, type MaterialName } from '../render/material-layout.ts'
import { realmGLSL } from '../render/realms/index.ts'
import type { Resources } from '../render/resources.ts'
import { rock, stones } from '../regions/_kit-rock/rocks.ts'

// Things that lie or stand on the open land and have no leaves.
const keep=['position','normal','strokeUv','color'] as const
function plain(g:BufferGeometry,tint=1) {
  const out=new BufferGeometry(), n=g.attributes.position.count
  if(!g.attributes.strokeUv) {
    const p=g.attributes.position, chart=[]
    for(let i=0;i<n;i++) chart.push(p.getY(i),Math.atan2(p.getX(i),p.getZ(i))*.3)
    g.setAttribute('strokeUv',new Float32BufferAttribute(chart,2))
  }
  g.setAttribute('color',new Float32BufferAttribute(Array.from({length:n*3},(_,i)=>(g.attributes.color?.array[i]??1)*tint),3))
  for(const key of keep) out.setAttribute(key,g.attributes[key])
  out.setAttribute('uv',new Float32BufferAttribute(new Float32Array(n*2),2))
  out.setIndex(g.index ?? Array.from({length:n},(_,i)=>i))
  return out
}
function wall() {
  // Round stones touch at a point. A dark heart closes what one would see through.
  const r=random('dry wall'), parts=[plain(new BoxGeometry(2.55,.78,.16),.45).translate(0,.39,0)]
  for(let row=0;row<4;row++) for(let i=0;i<6;i++) {
    const s=.27-.025*row, g=plain(rock(stones[Math.floor(r()*3)],row===3?1:0),.72+.5*r())
    parts.push(g.applyMatrix4(new Matrix4().makeRotationY(r()*.7-.35).scale({x:s*1.35,y:s*1.3,z:s*(1.02-.12*row)} as Vector3)
      .setPosition(-1.12+.45*i+(row%2)*.2,.08+.25*row,(r()-.5)*.09)))
  }
  return mergeGeometries(parts)
}
function stook() {
  const parts:BufferGeometry[]=[]
  for(let i=0;i<7;i++) {
    const a=i*.898, m=new Matrix4().makeRotationY(a).multiply(new Matrix4().makeTranslation(0,0,.30)).multiply(new Matrix4().makeRotationX(-.30))
    const foot=plain(new ConeGeometry(.20,.95,7,2,true).translate(0,.44,0),.85+.1*(i%3)), head=plain(new ConeGeometry(.19,.42,7,1,true).rotateX(Math.PI).translate(0,1.02,0),1.15)
    parts.push(foot.applyMatrix4(m),head.applyMatrix4(m))
  }
  return mergeGeometries(parts)
}

// The same sheaf for a bake, already in its own colour. It is too thin to be simplified.
export function sheaf() {
  const geometry=stook(), c=geometry.attributes.color, straw=new Color(0xd9a94e)
  for(let i=0;i<c.count;i++) c.setXYZ(i,c.getX(i)*straw.r,c.getY(i)*straw.g,c.getZ(i)*straw.b)
  return {geometry,coarse:[geometry,geometry,geometry]}
}

interface Prop { stuff:MaterialName|'wool'; shapes:[near:()=>BufferGeometry,far:()=>BufferGeometry]; switch:number; end:number; many:number; tint:number }
const stoneOf=(name:Parameters<typeof rock>[0],near=3,far=1)=>[()=>plain(rock(name,near)),()=>plain(rock(name,far))] as [()=>BufferGeometry,()=>BufferGeometry]
export const props={
  boulder:{stuff:'granite',shapes:stoneOf('boulder-1',4),switch:26,end:1200,many:400,tint:0xc9c3b6},
  block:{stuff:'granite',shapes:stoneOf('block-1',4),switch:26,end:1200,many:400,tint:0xbdb8ac},
  slab:{stuff:'granite',shapes:stoneOf('slab-1',3),switch:30,end:500,many:400,tint:0xc6c0b2},
  stone:{stuff:'granite',shapes:stoneOf('stone-1',2,0),switch:12,end:90,many:900,tint:0xc4beb0},
  wall:{stuff:'granite',shapes:[()=>wall(),()=>{
    const g=plain(new IcosahedronGeometry(1,1),.9)
    return g.applyMatrix4(new Matrix4().makeScale(1.42,.55,.30).setPosition(0,.42,0))
  }],switch:27,end:700,many:900,tint:0xc2bbab},
  sheep:{stuff:'wool',shapes:[()=>sheep(false),()=>sheep(false,1)],switch:45,end:900,many:160,tint:0xd9d0ba},
  grazing:{stuff:'wool',shapes:[()=>sheep(true),()=>sheep(true,1)],switch:45,end:900,many:300,tint:0xd6ccb4},
  stook:{stuff:'thatch',shapes:[()=>stook(),()=>stook()],switch:700,end:700,many:300,tint:0xd9a94e},
} satisfies Record<string,Prop>
export type PropName=keyof typeof props
export const propNames=Object.keys(props) as PropName[]
export const propRow=8 // x y z size, yaw tilt-x tilt-z tint

function factory(prop:Prop,eye:Vector3):MaterialFactory {
  return ctx=>{
    const {uniforms}=ctx
    uniforms.eyeAt={value:eye}
    if(prop.stuff==='wool') return flock(ctx)
    uniforms.uTint.value.setHex(prop.tint)
    const layer=materials[prop.stuff].layer
    return {
      side:FrontSide,discard:'bool clipped() { return false; }',
      vertex:`
        in vec4 root,habit; in vec2 strokeUv; in vec3 color;
        uniform vec3 eyeAt;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
          float fade=1.-smoothstep(${(prop.end*.8).toFixed(1)},${prop.end.toFixed(1)},distance(root.xyz,eyeAt));
          mat2 turn=mat2(cos(habit.x),sin(habit.x),-sin(habit.x),cos(habit.x));
          p.xz=turn*p.xz; n.xz=turn*n.xz;
          p.y+=dot(p.xz,habit.yz);
          t=normalize(cross(n,vec3(n.z,.001,-n.x)));
          vChart=strokeUv*root.w;
          vColour=color*habit.w*uTint;
          p=root.xyz-eyeAt+p*root.w*fade;
        }`,
      surface:`
        ${realmGLSL}
        vec3 surface() {
          settle();
          vec3 n=normalize(vNormal), t=normalize(vFlow);
          float d=length(vView);
          Matter m=matter(${layer},vChart);
          m.colour=dyed(m.colour,meanOf(${layer}),vColour*meanOf(${layer})*1.7,.8);
          ${prop.stuff==='granite' ? `
          vec3 p=worldAt(), N=n*mat3(viewMatrix);
          float crust=fleck(vChart*3.1+p.xz*.3)*.6+fleck(vChart*11.)*.4;
          m.colour=mix(m.colour,mix(vec3(.17,.17,.10),vec3(.30,.165,.045),smoothstep(.45,.6,fleck(p.xz*.7))),.62*smoothstep(.60,.70,crust+.08*N.y)*m.cavity);
          m.colour=mix(m.colour,vec3(.075,.095,.020)*(.6+.8*m.height),.8*smoothstep(.62,.95,.5*max(0.,N.y)+.35*m.height+.4*fleck(p.xz*1.9)-.12*float(d>120.)));` : ''}
          return aired(lightUp(m,bumped(m,n,t),n,t,vChart));
        }`,
    }
  }
}

export async function scattered(gpu:Resources,site:SiteDef,parent:Object3D,eye:Vector3) {
  const lifetime=new AbortController()
  const batches=await Promise.all(propNames.flatMap((name,at)=>[0,1].map(async far=>{
    const prop:Prop=props[name]
    const source=prop.shapes[far](), geometry=new InstancedBufferGeometry()
    geometry.setIndex(source.index)
    for(const [key,a] of Object.entries(source.attributes)) geometry.setAttribute(key,a)
    const data=new InstancedInterleavedBuffer(new Float32Array((far ? prop.many : 90)*propRow),propRow)
    geometry.setAttribute('root',new InterleavedBufferAttribute(data,4,0))
    geometry.setAttribute('habit',new InterleavedBufferAttribute(data,4,4))
    geometry.instanceCount=0
    const mesh=new Mesh(geometry,new MeshBasicMaterial())
    mesh.name='cover-'+name+'-'+far
    mesh.frustumCulled=false
    mesh.visible=false
    parent.add(mesh)
    const material=await gpu.mesh(mesh,{site,factory:factory(prop,eye),signal:lifetime.signal})
    if(name==='stone' && far) material.caster.visible=false
    return {at,far,mesh,geometry,data,list:[] as number[],pending:false,dirty:false}
  })))
  return {
    clear() { for(const b of batches) b.list.length=0 },
    take(prop:number,j:number,range:number) {
      const p:Prop=props[propNames[prop]]
      if(range>p.end) return
      batches[2*prop+(range>p.switch || batches[2*prop].list.length>=90 ? 1 : 0)].list.push(j)
    },
    flush(rows:Float32Array) {
      for(const b of batches) {
        b.dirty=b.pending
        if(b.pending) continue
        const to=b.data.array as Float32Array, n=Math.min(b.list.length,to.length/propRow)
        if(!n) { b.mesh.visible=false; continue }
        for(let i=0;i<n;i++) for(let k=0;k<propRow;k++) to[i*propRow+k]=rows[b.list[i]+k]
        b.pending=true
        void gpu.queue.schedule(n*propRow*4,()=>{
          b.data.addUpdateRange(0,n*propRow)
          b.data.needsUpdate=true
          b.geometry.instanceCount=n
          b.mesh.visible=true
          b.pending=false
        },lifetime.signal,true)
      }
    },
    get waiting() { return batches.some(b=>b.dirty) },
    show(visible:boolean) { for(const b of batches) b.mesh.visible=visible && b.geometry.instanceCount>0 },
    dispose() {
      lifetime.abort()
      for(const {mesh} of batches) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose() }
    },
  }
}
