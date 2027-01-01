import { Group } from 'three'
import type { Vec3 } from '../core/frames.ts'
import { Shapes, tau } from '../travel/shapes.ts'
import { realmGLSL } from '../render/realms/index.ts'
import { country } from '../render/realms/country.ts'
import { paint } from './paint.ts'

export const shipPaint = `
  ${realmGLSL}
  ${country}
  uniform float uTime;
  in float finish;
  vec3 surface(){
    vec3 n=normalize(vNormal), eye=normalize(-vView), flow=normalize(vFlow);
    if(dot(n,eye)<0.) n=-n;
    vec3 p=uWorldEye+vView*mat3(viewMatrix);
    float cut=realmAt(p.xz).x;
    vec3 c=vColour;
    float gold=smoothstep(.41,.68,c.r-c.b)*smoothstep(.17,.4,c.g);
    float gilt=max(gold,step(.5,finish));
    float leaf=fleck(vChart*vec2(3.6,17.));
    float glint=dot(n,normalize(eye+mat3(viewMatrix)*uSun));
    c+=gilt*vec3(.49,.31,.042)*smoothstep(.74,1.44,leaf+.68*glint);
    // Oil and woodcut are one light on two pigments. Lit once, the program links in half the time.
    vec3 rgb=impasto(n,flow,vChart,1.,mix(c,(.38+.84*sqrt(c))*uInks[vInk],cut),1.);
    if(finish>1.5) rgb+=vColour*(1.6+.18*sin(uTime*.43))*exp(-length(vView)/uHazeDistance);
    return rgb;
  }`

const timber = `
  in vec3 pigment;
  out float finish;
  void deform(inout vec3 p,inout vec3 n,inout vec3 t){
    vColour=pigment; finish=0.;
    t=vec3(0.,0.,1.); vChart=vec2(p.z,abs(n.y)>.68?p.x:p.y);
  }`
const silk = `
  in vec3 pigment;
  out float finish;
  uniform float uTime;
  void deform(inout vec3 p,inout vec3 n,inout vec3 t){
    vColour=pigment; finish=0.;
    t=vec3(1.,0.,0.); vChart=p.xy;
    float wave=sin(uTime*.14-p.y*1.3+p.x*2.1);
    #ifdef RIGID
      float before=sin(uPreviousTime*.14-p.y*1.3+p.x*2.1);
      velocity=previousModel[2].xyz*(.21*(wave-before)*sin(uv.y*3.14159));
    #endif
    p.z-=.21*wave*sin(uv.y*3.14159);
    n.y+=.18*wave;
  }`

export type Boat = 'skiff'|'tender'|'shallop'|'fishing'|'merchant'

export const kinds:Boat[]=['merchant','tender','shallop','fishing','skiff']
export const sizes={
  skiff:[5.4,.86,.55,0x286777,0xf9c050],tender:[6.7,1.28,.75,0xa64322,0xffe799],
  shallop:[8.8,1.45,.89,0x153d9a,0xff9b25],fishing:[11.8,1.68,1.24,0x298c83,0xffd68a],
  merchant:[22,4.22,2.85,0x6e2c38,0xffb527],
}

export function boat(kind:Boat) {
  const [length,beam,h,ink,trim]=sizes[kind]
  const big=kind==='merchant', fish=kind==='fishing'
  const hull=new Shapes(), sail=new Shapes(), root=new Group()
  root.name='boat'
  const ends=(u:number)=>Math.pow(Math.abs(2*u-1),big?4:2)
  const edge=(u:number,v:number,s:number):Vec3=>[
    s*beam*(1-ends(u))**.69*(.22+.78*Math.sin(v*1.84)),
    h*(-.55+v*(1.47+.52*ends(u))),length*(u-.5)]
  for (const s of [-1,1]) {
    hull.grid(24,10,(_,v)=>v===1?trim:v===.8?0xfff0d7:v<.35?0x391f29:ink,(u,v)=>edge(u,v,s))
    for(let i=0;i<24;i++) hull.rod(trim,edge(i/24,1,s),edge((i+1)/24,1,s),.044*h+.025)
    if(!big) {
      const blade:Vec3=[s*beam*1.93,.02,length*.18]
      hull.rod(0x6b3524,edge(.5,1,s),blade,.044)
      hull.rod(trim,blade,[s*beam*2.22,-.19,length*.24],.09,.13)
    }
    if (big) for(let i=0;i<15;i++) {
      const u=(i+2)/18
      hull.oval(trim,edge(u,.72,s),[.18,.24,.24],6)
    }
  }
  hull.grid(24,1,0x391f29,(u,v)=>edge(u,0,v*2-1))
  for(const end of [0,1]) hull.rod(trim,edge(end,0,1),edge(end,1,1),.048*h+.03)
  hull.grid(24,1,0xac6431,(u,v)=>edge(u,big?.91:.51,v*2-1))
  for(let i=1;i<6;i++) hull.rod(0xd39052,edge(i/6,.83,-1),edge(i/6,.83,1),.094)
  if(fish||big||kind==='shallop') {
    const m=length*.77,z=-length*.12
    hull.rod(0x884326,[0,h*.42,z],[0,m,z],length*.009,length*.005)
    hull.oval(trim,[0,m,z],[.12,.2,.12])
    for(const s of [-1,1]) {
      hull.rod(0x603229,[0,m*.94,z],edge(.64,1,s),.022)
      hull.rod(0x733621,[0,m*.9,z],[s*m*.38,m*(.9+s*.09),z],.08)
    }
    for(let i=0;i<10;i++) sail.grid(3,12,i%2?0xffecd3:big?0xdd3927:fish?0xfcb349:0x09b2c4,
      (u,v)=>{
        const x=(i+u)/10-.5
        return [x*m*.76*(big?1:.46+v*.54),m*(.31+.59*v+.18*x),z-.118*m*Math.sin(Math.PI*v)]
      })
    if(big) for(let i=-2;i<=2;i++) for(let j=0;j<3;j++)
      hull.rod(i%2?0xffaa3d:0xc6854c,[i*1.08,2.47,2+j*1.2],[i*1.08,3.72,2+j*1.2],.52,.42,10)
    if(fish) for(let i=0;i<18;i++) {
      const t=i*tau/18
      hull.rod(0x593320,[.56*Math.sin(t),1.54+.56*Math.cos(t),2],
        [.56*Math.sin(t),1.54+.56*Math.cos(t),3.2],.075)
    }
    root.add(paint(sail.mesh('striped-linen'),silk,shipPaint))
  }
  root.add(paint(hull.mesh(kind),timber,shipPaint))
  return root
}
