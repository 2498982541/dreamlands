import { horseCycle } from '../creatures/gait.ts'
import { AnimationMixer, BufferGeometry, Color, Float32BufferAttribute, Group, MathUtils,
  Mesh, MeshBasicMaterial, SkinnedMesh, Vector3, type MeshStandardMaterial } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { realmGLSL } from '../render/realms/index.ts'
import { paint } from '../vehicles/paint.ts'
import type { Rig } from './models.ts'
import { Shapes, tau } from './shapes.ts'

const {sin,cos}=Math
const {smoothstep}=MathUtils
const scale=new Vector3(1.17,1.145,1.12)
const bay=new Color(0x984628), seal=new Color(0x321c19), black=new Color(0x20191b)
const chestnut=new Color(0x77321e), cream=new Color(0xe4cead)
const tack:Record<string,number>={hoof:0x39302c,eye:0x110d0b,leather:0x502614,silver:0xc29957,cloth:0x2a3956}

// The zebra is authored facing +Z. Shape the warmblood in bind space so its tack,
// eyelashes and the tips of the ears all travel with the same bones.
function model(parts:SkinnedMesh<BufferGeometry,MeshStandardMaterial>[]) {
  const xyz:number[]=[], rgb:number[]=[], weights:number[]=[], bones:number[]=[], locks:number[]=[], faces:number[]=[]
  const colour=new Color()
  for(const m of parts) {
    const kind=m.material.name, g=m.geometry, base=xyz.length/3
    if(kind==='hair') continue
    for(const j of g.index!.array) faces.push(base+j)
    const {position:p,skinIndex,skinWeight,color}=g.attributes
    for(let i=0;i<p.count;i++) {
      let x=p.getX(i), y=p.getY(i), z=p.getZ(i)
      const neck=smoothstep(z,.54,1.02)*smoothstep(y,.96,1.26)
      const head=smoothstep(z,.92,1.12)
      if(kind==='hide') {
        colour.copy(bay).lerp(chestnut,smoothstep(y,1.19,1.52))
        colour.multiplyScalar(.78+.24*smoothstep(y,.7,1.03)+.055*sin(z*15+y*7))
        colour.lerp(seal,1-smoothstep(y,.38,.71)).lerp(black,smoothstep(z,1.28,1.38))
        if(Math.abs(x)<.017 && z>1.17 && y>1.46 && y+z>2.85) colour.lerp(cream,.8)
        if(x>.03&&z<-.4&&y<.24) colour.lerp(cream,.91)
        y-=.036*smoothstep(z,.02,.38)*(1-smoothstep(z,.58,.8))*(1-smoothstep(y,.83,1.17))*smoothstep(y,.43,.77)
      } else {
        colour.setHex(tack[kind])
        if(kind==='cloth'&&color.getX(i)<.4) colour.setHex(0xc59345)
        if(kind==='leather') {
          colour.multiplyScalar(color.getX(i))
          if(z>.14 && y>1.35 && Math.abs(color.getX(i)-.7)<.01) y+=.145*(1-smoothstep(z,.18,.88))
        }
        if(kind==='silver'&&y<1 || kind==='leather'&&y<1.16&&Math.abs(x)>.3) {
          const reach=1-smoothstep(y,.96,1.16)
          x*=1+.066*reach
          z+=.085*reach
          y-=.075*reach
        }
      }
      x*=1-.13*head
      y+=.094*neck-.062*smoothstep(y,1.79,1.96)
      z+=.133*neck
      xyz.push(x,y,z)
      rgb.push(colour.r,colour.g,colour.b)
      for(let j=0;j<4;j++) {
        bones.push(skinIndex.getComponent(i,j))
        weights.push(skinWeight.getComponent(i,j))
      }
      locks.push(0)
    }
  }

  const index=(name:string)=>parts[0].skeleton.bones.findIndex(b=>b.name===name)
  const neck=['chest','neck1','neck2','head'].map(index)
  const tail=['tail1','tail2','tail3'].map(index)
  const hair=new Shapes()
  for(let i=0;i<40;i++) {
    const f=i/39, z=.37+.81*f, y=1.423+.466*smoothstep(z,.405,1.21)
    const length=(.14+.144*sin(Math.PI*f))*(.9+.16*cos(i*5))
    hair.grid(6,5,i%4?0x21171a:0x41251c,(u,v)=>{
      const w=.036*(1-v**3)
      return [.006+(.169-.08*f)*sin(v*1.93)+w*cos(tau*u),
        y+.075*sin(v*3.9)-length*v*v,z-.071*v+.014*sin(i*5)*v+w*sin(tau*u)]
    })
  }
  for(let i=0;i<17;i++) {
    const r=.064*Math.sqrt(i/17), a=2.4*i
    hair.grid(7,12,i%4?0x21191c:0x412821,(u,v)=>{
      const w=.028*(1-v**5), spread=r*(.34+v)
      return [spread*sin(a)+w*sin(tau*u),1.295-(1.014+.099*sin(4*i))*v,
        -.738-.212*(1-Math.exp(-v*8))+spread*cos(a)+w*cos(tau*u)]
    })
  }
  for(const k of [-1,1]) {
    hair.oval(0x1d1112,[k*.051,1.487,1.493],[.014,.02,.025],8)
    hair.oval(0xf7dbb3,[k*.079,1.741,1.291],[.004,.005,.005],6)
  }
  const g=hair.mesh('locks').geometry, base=xyz.length/3
  for(const j of g.index!.array) faces.push(base+j)
  const {position:p,pigment,uv}=g.attributes
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i), v=uv.getY(i)
    const chain=z<0?tail:neck
    const at=z<0?Math.min(2,5*v):MathUtils.clamp((z-.38)*3.92,0,3)
    const j=Math.min(chain.length-2,Math.floor(at))
    bones.push(chain[j],chain[j+1],0,0)
    weights.push(1-(at-j),at-j,0,0)
    xyz.push(x,y,z)
    rgb.push(pigment.getX(i),pigment.getY(i),pigment.getZ(i))
    locks.push(z<0?-v:z<1.23?v:0)
  }
  const geometry=new BufferGeometry().setIndex(faces)
  for(const [key,data,size] of [['position',xyz,3],['pigment',rgb,3],['joint',bones,4],['weight',weights,4],['lock',locks,1]] as const)
    geometry.setAttribute(key,new Float32BufferAttribute(data,size))
  geometry.computeVertexNormals()
  return geometry
}

const vertex=(count:number)=>`
  uniform mat4 pose[${count}], prior[${count}];
  uniform vec2 breeze;
  in vec3 pigment;
  in vec4 joint,weight;
  in float lock;
  void deform(inout vec3 p,inout vec3 n,inout vec3 t){
    ivec4 b=ivec4(joint);
    mat4 skin=pose[b.x]*weight.x+pose[b.y]*weight.y+pose[b.z]*weight.z+pose[b.w]*weight.w;
    vColour=pigment;
    vChart=p.zy+p.xy*.38;
    if(lock>0.) {
      p.x+=lock*(.009+.037*breeze.y)*sin(breeze.x*7.+p.z*11.-lock*3.);
      p.z-=breeze.y*.115*lock;
    } else if(lock<0.) {
      p.x+=lock*.091*sin(breeze.x*3.+lock*3.);
      p.z+=lock*.15*breeze.y;
    }
    #ifdef RIGID
      mat4 last=prior[b.x]*weight.x+prior[b.y]*weight.y+prior[b.z]*weight.z+prior[b.w]*weight.w;
      velocity=mat3(previousModel)*((last-skin)*vec4(p,1.)).xyz;
    #endif
    p=(skin*vec4(p,1.)).xyz;
    n=mat3(skin)*n;
    t=normalize(cross(n,vec3(.02,1.,.01)));
  }`
const surface=realmGLSL+`
  vec3 surface(){
    settle();
    vec3 n=normalize(vNormal), eye=normalize(-vView);
    if(dot(n,eye)<0.) n=-n;
    float hair=fleck(vChart*vec2(38.,124.));
    Matter m=Matter(vColour*(.91+.18*hair),hair,vec3(0.,0.,1.),.63,1.);
    brush=.12;
    vec3 lit=lightUp(m,n,n,normalize(vFlow),vChart);
    return aired(lit+.035*pow(1.-abs(dot(n,eye)),3.));
  }`

async function stable() {
  const {scene,animations}=await new GLTFLoader().loadAsync(new URL('../../build/models/zebra.glb',import.meta.url).href)
  const geometry=model(scene.getObjectByName('zebra_mesh')!.children as SkinnedMesh<BufferGeometry,MeshStandardMaterial>[])
  return {scene,animations,geometry}
}
let library:ReturnType<typeof stable>
export async function horse():Promise<Rig> {
  const {scene,animations,geometry}=await (library??=stable())
  const rig=clone(scene)
  const skeleton=(rig.getObjectByName('zebra_mesh')!.children[0] as SkinnedMesh).skeleton
  const seat=rig.getObjectByName('seat')!, saddle=new Vector3(), root=new Group()
  const mixer=new AnimationMixer(rig), clips=animations.map(a=>mixer.clipAction(a))
  const pose=skeleton.boneMatrices!, prior=pose.slice(), breeze=new Float32Array(2)
  const mesh=new Mesh(geometry,new MeshBasicMaterial())
  mesh.name='horse'
  mesh.scale.copy(scale)
  mesh.rotation.y=Math.PI
  root.add(paint(mesh,vertex(skeleton.bones.length),surface,{pose:{value:pose},prior:{value:prior},breeze:{value:breeze}}))
  function animate(time:number,speed:number,stride:number) {
    const walk=smoothstep(speed,.08,1), trot=smoothstep(speed,2,3.8), fast=smoothstep(speed,6.6,8.7)
    const cycle=horseCycle(stride,speed)
    for(const action of clips) {
      const clip=action.getClip()
      const weight=clip.name==='stand'?1-walk:clip.name==='walk'?walk-trot:clip.name==='trot'?trot-fast:fast
      action.play().setEffectiveWeight(weight)
      action.time=clip.name==='stand'?time%clip.duration:(cycle%1)*clip.duration
    }
    prior.set(pose)
    mixer.update(0)
    rig.updateMatrixWorld()
    skeleton.update()
    breeze.set([time,Math.min(1,speed/9)])
    seat.getWorldPosition(saddle).multiply(scale)
    saddle.y+=.025
    saddle.x=-saddle.x
    saddle.z=-saddle.z
  }
  animate(0,0,0)
  return {root,saddle,animate}
}
