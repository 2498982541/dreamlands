import { loadBinary } from '../stream/binary.ts'
import { readBinary } from '../../tools/bake/binary.ts'
import { deformShip } from '../render/shaders.ts'
import { MeshBVH } from 'three-mesh-bvh'
import type { Kind, Station } from '../travel/vehicles.ts'
import { BufferAttribute, BufferGeometry, CircleGeometry, Group, Matrix4, Mesh, PlaneGeometry } from 'three'
import { batch, paint, still } from './paint.ts'
import { shipPaint } from './boats.ts'
import type { Part, Yard } from './yard.ts'

type Manifest = { fleet:Yard; stations:Station[] }

// The fleet is a startup asset, like the traveller. One fetch serves every port.
async function load() {
  if (typeof window==='undefined') {
    const fs=process.getBuiltinModule('fs')
    const data:Manifest=JSON.parse(fs.readFileSync('build/yard/ships.json','utf8'))
    return { ...data, bytes:readBinary('build/yard/ships.bin').buffer }
  }
  const files=import.meta.glob<string>('/build/yard/ships.bin',{query:'?url',eager:true,import:'default'})
  const [data]=Object.values(import.meta.glob<Manifest>('/build/yard/ships.json',{eager:true,import:'default'}))
  return { ...data,bytes:await loadBinary(Object.values(files)[0]) }
}
const {fleet:manifest,stations,bytes}=await load()
export { stations }

function decode(kind:Kind) {
  const vessel=manifest[kind==='black'?'black-galley':'galley']
  const [offset,count]=vessel.deck!
  const [x,y,z]=vessel.stations.gangway.slice(12)
  const body=new BufferGeometry()
  const vertices=new Float32Array(bytes,offset,count*3).slice()
  body.setAttribute('position',new BufferAttribute(vertices,3)).translate(0,0,z)
  return {gangway:[x,y,0],offset:z,hull:vessel.hull!,collider:new MeshBVH(body)}
}
const boarding:Partial<Record<Kind,ReturnType<typeof decode>>>={}
export function gangway(kind:Kind) {
  return boarding[kind] ??= decode(kind)
}

function shape(part:Part) {
  const g=new BufferGeometry()
  for(const [name,[offset,count,size]] of Object.entries(part.planes))
    g.setAttribute(name==='pose0'?'position':name==='strokeUv'?'uv':name,new BufferAttribute(new Float32Array(bytes,offset,count*size),size))
  const size=part.counts.reduce((a,b)=>a+b,0)
  return g.setIndex(new BufferAttribute(new Uint32Array(bytes,part.faces,size),1))
}

const rotate=`
  mat2 spin(float a) { float s=sin(a), c=cos(a); return mat2(c,s,-s,c); }
`
// The sailor grips 95 cm inboard. Fit the dip and sweep to the first
// harmonics of the finger positions in the supplied 2.4 s row clip.
const sweeps=`
  float side=sign(instanceMatrix[3].x);
  float beat=time*2.617994;
  float drive=-cos(beat);
  float feather=mix(1.,smoothstep(-.28,.66,-drive),rowing);
  mat2 twist=spin(side*feather*1.43);
  float lift=black ? instanceMatrix[3].y*.25+.137*drive : .315+.126*drive-.01*sin(beat);
  float pull=black ? .414*sin(beat) : .03+.18*drive-.09*sin(beat);
  mat2 dip=spin(-side*atan(lift)*rowing);
  mat2 stroke=spin(-side*mix(1.54,atan(pull),rowing));
  p.yz=twist*p.yz; p.xy=dip*p.xy; p.xz=stroke*p.xz;
  n.yz=twist*n.yz; t.yz=twist*t.yz; n.xy=dip*n.xy; t.xy=dip*t.xy; n.xz=stroke*n.xz; t.xz=stroke*t.xz;
`
const tiller=`
  mat2 steer=spin(.079*sin(time*.93));
  p.xz=steer*p.xz; n.xz=steer*n.xz; t.xz=steer*t.xz;
`
const cloth=`
  float breeze=sin(time*3.2-p.y*1.17+p.x*1.54+p.z*.85);
  float flutter=sin(5.8*time+2.8*p.z+2.2*p.x);
  float weight=max(0.,-pigment.a);
  p.z+=weight*(.135*breeze+.056*flutter);
  p.x+=weight*.24*flutter*step(1.9,abs(p.z));
  n.y+=weight*.177*breeze;
`

const poses=Array.from({length:7},(_,i)=>'pose'+(i+1))
const rig=`
  in vec4 pigment;
  out float finish;
  uniform float time,previous,rowing;
  uniform int part;
  uniform bool black;
  ${rotate}`

const crew=rig+`
  in vec3 ${poses.join(',')};
  void pose(inout vec3 p,inout vec3 n,inout vec3 t,float time){
    vColour=pigment.rgb; finish=pigment.a; vChart=uv;
    vec3 poses[8]=vec3[8](position,${poses.join(',')});
    float frame=fract(time/(part==1 ? 2.4 : part==2 ? 1.1 : 4.))*8.;
    int i=int(frame);
    p=mix(poses[i],poses[(i+1)%8],fract(frame));
    if(part==1) p=mix(position,p,rowing);
    if(part==2) {
      float trip=mod(time*1.3,12.);
      mat2 turn=spin(3.14159*(smoothstep(5.6,6.4,trip)+smoothstep(11.6,12.,trip)));
      n.xz=turn*n.xz; t.xz=turn*t.xz; p.xz=turn*p.xz;
      p.z+=6.-abs(trip-6.);
    }
  }`+deformShip

const hull=rig+`
  in vec4 flow;
  void pose(inout vec3 p,inout vec3 n,inout vec3 t,float time){
    vColour=pigment.rgb; finish=pigment.a; vChart=uv;
    t=flow.xyz; vCurvature=flow.w;
    #ifdef USE_INSTANCING
      if(part==1){${sweeps}}
      if(part==2){${tiller}}
    #else
      if(part==3){${cloth}}
      float pivot=black?.9:-.7776;
      if(part>=3 && abs(p.z-pivot)<8.) {
        float spread=part==3?1.:max(smoothstep(2.68,5.4,abs(p.x)),smoothstep(9.,9.66,p.y));
        mat2 brace=spin(-1.07*spread);
        vec2 origin=vec2(0.,pivot);
        p.xz=brace*(p.xz-origin)+origin;
        n.xz=brace*n.xz; t.xz=brace*t.xz;
      }
    #endif
  }`+deformShip

export function galley(black:boolean):{ root:Group; ship:Group; animate(time:number,gait:number):void } {
  const vessel=manifest[black?'black-galley':'galley']
  const root=new Group(), ship=new Group(), time={value:0}, previous={value:0}, rowing={value:1}
  root.add(ship)
  ship.rotation.y=Math.PI
  ship.name='hull'
  const levels:{g:BufferGeometry;counts:number[]}[]=[]
  const stations=Object.entries(vessel.stations)
  const parts=black?vessel.parts:vessel.parts.concat(manifest.people.parts)
  for(const part of parts) {
    const { name,counts }=part
    const g=shape(part)
    levels.push({g,counts})
    const source=new Mesh(g)
    const oar=name.startsWith('oar-'), helm=name.startsWith('steering-')
    const actor=name==='stand'||name==='walk'||name==='row'
    const positions=stations.filter(([key])=>
      oar?key.startsWith(name.slice(0,6)):helm?key===name:name==='row'?key.startsWith('seat-'):
      name==='stand'&&['helm','stand-bow','stand-rail-4'].includes(key)).map(([,m])=>new Matrix4().fromArray(m))
    if(name==='walk') positions.push(new Matrix4().makeTranslation(-.59,.5,-9))
    const mesh=positions.length?batch(source,positions):source
    mesh.name=actor?'crew-'+name:black?'black-galley':'sun-barge'
    const motion=oar||name==='row'?1:helm||name==='walk'?2:name==='silk'?3:name==='spars'?4:0
    ship.add(paint(mesh,actor?crew:hull,shipPaint,{time,previous,rowing,black:{value:black},part:{value:motion}}))
  }
  // Behind every oar of the black galley somebody keeps a red light burning.
  const ports=black ? [-1,1].flatMap(side=>Array.from({length:14},(_,i)=>{
    const z=(i<7 ? -1 : 1)*(2+1.72*(i%7))
    return new Matrix4().makeRotationY(side*Math.PI/2).setPosition(side*(2.7-.0021*z*z),1.86,z)
  })) : []
  if(black) ship.add(paint(batch(new Mesh(new CircleGeometry(.23,12)),ports),still,`
    uniform float time;
    vec3 surface(){
      float r=length(vUv-.5)*2.;
      float bars=step(.09,abs(vUv.x-.5))*step(.09,abs(vUv.y-.5));
      return mix(vec3(.004),vec3(1.5,.045,.012)*(1.1-.6*r*r)*(.9+.1*sin(time*1.7+floor(vView.x))),bars*step(r,.8));
    }`,{time}))
  const lights=[...vessel.lamps.map(v=>new Matrix4().setPosition(...v)),
    ...ports.map(m=>new Matrix4().makeScale(.55,.55,.55).setPosition(m.elements[12]*1.04,1.86,m.elements[14]))]
  const lamps=batch(new Mesh(new PlaneGeometry(1.32,1.32)),lights)
  lamps.name='lamplight'
  ship.add(paint(lamps,`void deform(inout vec3 p,inout vec3 n,inout vec3 t){
    ${black ? '// The row of lights has to be found from the far end of the street.\n    p*=clamp(length((modelViewMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz)/70.,1.,5.);' : ''}
    p=transpose(mat3(modelViewMatrix))*p;
  }`,`
    uniform float time;
    float halo;
    vec3 surface(){
      halo=exp(-21.*dot(vUv-.5,vUv-.5))*(.47+.09*sin(time*12.));
      return vec3(1.6,${black?'.066,.01':'.74,.11'});
    }`,{time},'halo'))
  let last=-1
  return { root,ship,animate(t,gait) {
    rowing.value=gait
    previous.value=time.value
    time.value=t
    const d=root.matrixWorld.elements
    const dist=d[12]*d[12]+d[13]*d[13]+d[14]*d[14]
    const level=dist<78**2?0:dist<153**2?1:dist<307**2?2:3
    if(level===last) return
    last=level
    for(let i=0;i<levels.length;i++) {
      const {g,counts}=levels[i]
      let first=0
      for(let j=0;j<level;j++) first+=counts[j]
      g.setDrawRange(first,counts[level])
    }
  }}
}
