import { Group, Vector3 } from 'three'
import type { Vec3 } from '../core/frames.ts'
import { paint, still } from '../vehicles/paint.ts'
import { Shapes, tau } from './shapes.ts'

export interface Rig {
  root: Group
  saddle?: Vector3
  animate(time: number, speed: number, stride: number): void
}

type Section = readonly [x:number,y:number,z:number,r:number]
// A smooth limb through its sections.
function limb(s: Shapes,ink: number,path: readonly Section[],n=9,cuts=4) {
  const curve = (v: number) => {
    const t = v*(path.length-1), i = Math.min(path.length-2,Math.floor(t)), f = t-i
    const [a,b,c,d] = [Math.max(0,i-1),i,i+1,Math.min(path.length-1,i+2)].map(k => path[k])
    return a.map((_,k) => .5*(2*b[k]+(c[k]-a[k])*f+(2*a[k]-5*b[k]+4*c[k]-d[k])*f*f+(3*b[k]-a[k]-3*c[k]+d[k])*f*f*f))
  }
  const axis = new Vector3(), x = new Vector3(), z = new Vector3()
  s.grid(n,(path.length-1)*cuts,ink,(u,v) => {
    const [px,py,pz,r] = curve(v), a = curve(Math.max(0,v-.01)), b = curve(Math.min(1,v+.01))
    axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
    x.set(0,0,1).cross(axis).normalize()
    z.crossVectors(axis,x)
    const c = Math.max(.002,r)*Math.cos(tau*u), d = Math.max(.002,r)*Math.sin(tau*u)
    return [px+c*x.x+d*z.x,py+c*x.y+d*z.y,pz+c*x.z+d*z.z]
  })
}

// Black on black: only the edge that turns from the eye takes a little of the death-fire.
const gauntSkin = `
  uniform mat4 viewMatrix;
  vec3 surface() {
    vec3 n=normalize(vNormal), eye=normalize(-vView);
    if(dot(n,eye)<0.) n=-n;
    float rim=pow(1.-dot(n,eye),4.), up=.5+.5*dot(n,viewMatrix[1].xyz);
    #ifdef SHEET
      // A skin has no thickness to catch light. Its hem and its veins do.
      float hem=smoothstep(.978,.998,vUv.y)+smoothstep(.012,.0,min(vUv.x,1.-vUv.x));
      float vein=smoothstep(.90,1.,sin(vUv.x*31.+4.*sin(vUv.y*5.)));
      rim=.55*min(1.,hem)*(.35+.65*up)+.05*vein*vUv.y+.10*rim;
    #else
      rim*=.25+.95*up;
    #endif
    return vec3(.0007,.0007,.0010)+vec3(.17,.26,.38)*rim;
  }`

// Long narrow bat wings between four fingers, and between the last of them and the hip.
function wing(side: number,beat: { value: number }) {
  const skin = new Shapes(), bones = new Shapes(), ink = 0
  const at = (x: number,y: number,z: number): Vec3 => [side*x,y,z]
  const shoulder = at(.2,.0,.02), elbow = at(1.35,.62,.62), wrist = at(2.75,1.02,-.18), hip = at(.2,-1.05,.42)
  const tips = [at(6.5,.62,.35),at(6.0,-.05,1.75),at(4.75,-.45,2.75),at(3.1,-.55,3.05)]
  const finger = (i: number,v: number): Vec3 => {
    const t = tips[i], arch = Math.sin(v*Math.PI)
    return [wrist[0]+(t[0]-wrist[0])*v,wrist[1]+(t[1]-wrist[1])*v+.42*arch,wrist[2]+(t[2]-wrist[2])*v-.22*arch*(1-i/4)]
  }
  for (let i=0; i<3; i++) skin.grid(10,14,ink,(u,v) => {
    const r = v*(1-.24*Math.sin(u*Math.PI)**.8), a = finger(i,r), b = finger(i+1,r)
    const belly = .30*Math.sin(u*Math.PI)*v
    return [a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])-belly,a[2]+u*(b[2]-a[2])]
  })
  const between = (a: Vec3,b: Vec3,f: number): Vec3 => [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]
  const arm = (u: number) => u<.5 ? between(shoulder,elbow,2*u) : between(elbow,wrist,2*u-1)
  skin.grid(16,12,ink,(u,v) => {
    const a = arm(u), b = between(hip,finger(3,1),u), r = v*(1-.20*Math.sin(u*Math.PI))
    return [a[0]+r*(b[0]-a[0]),a[1]+r*(b[1]-a[1])-.24*Math.sin(u*Math.PI)*v,a[2]+r*(b[2]-a[2])]
  })
  limb(bones,ink,[[...shoulder,.11],[...elbow,.055],[...wrist,.05]],8,6)
  bones.rod(ink,wrist,at(2.95,1.32,-.42),.035,.004,6)
  for (let i=0; i<4; i++) limb(bones,ink,[0,.25,.5,.75,1].map(v => [...finger(i,v),.034-.028*v] as const),6,3)
  const flex = `
    uniform float beat;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
      float r=abs(p.x);
      p.y+=.34*r*sin(beat-.30*r)+.02*r*r*sin(beat*.5);
      p.z+=.03*r*cos(beat-.3*r);
    }`
  return [paint(skin.mesh('membrane'),flex,'#define SHEET\n'+gauntSkin,{ beat }),paint(bones.mesh('wing-bones'),flex,gauntSkin,{ beat })]
}

export function gaunt() {
  const s = new Shapes(), root = new Group(), ink = 0, beat = { value:0 }
  // Lean and oily like a whale, no face where a face should be.
  limb(s,ink,[[0,2.55,.42,.05],[0,2.72,.40,.17],[0,3.0,.32,.19],[0,3.35,.22,.27],[0,3.68,.12,.25],[0,3.92,.02,.11],[0,4.06,-.06,.10],[0,4.2,-.12,.165],[0,4.38,-.14,.155],[0,4.5,-.12,.02]],16,5)
  for (const side of [-1,1]) {
    for (const m of wing(side,beat)) { m.position.set(0,3.62,.22); root.add(m) }
    // The horns curve inward towards each other.
    limb(s,ink,[[side*.09,4.42,-.12,.055],[side*.27,4.6,-.1,.045],[side*.30,4.8,-.1,.03],[side*.17,4.96,-.12,.012],[side*.05,4.99,-.14,.002]],8,4)
    limb(s,ink,[[side*.17,3.68,.1,.10],[side*.50,3.25,.12,.065],[side*.58,2.7,-.02,.055],[side*.42,2.2,-.12,.045],[side*.30,1.95,-.14,.05]],9,4)
    limb(s,ink,[[side*.10,2.8,.4,.12],[side*.30,2.35,.18,.09],[side*.36,1.9,.32,.055],[side*.24,1.45,.02,.04],[side*.22,1.38,-.05,.05]],9,4)
    for (const [x,y,z] of [[side*.30,1.95,-.14],[side*.22,1.38,-.05]]) for (let j=0; j<4; j++)
      limb(s,ink,[[x,y,z,.022],[x+(j-1.5)*.05,y-.07,z-.12,.018],[x+(j-1.5)*.06,y-.20,z-.10,.003]],5,3)
  }
  // The tail is barbed and lashes behind.
  limb(s,ink,[[0,2.75,.42,.09],[0,2.35,.85,.06],[.12,2.02,1.4,.045],[.1,2.05,2.0,.033],[-.12,2.3,2.5,.022],[-.2,2.42,2.8,.012]],8,5)
  for (const [x,y,z] of [[.16,.02,-.26],[-.16,.02,-.26],[0,.18,-.22]]) s.rod(ink,[-.2,2.42,2.98],[-.2+x,2.42+y,2.98+z],.035,.002,5)
  s.rod(ink,[-.2,2.42,2.78],[-.2,2.43,3.12],.03,.002,6)
  root.add(paint(s.mesh('night-gaunt'),still,gauntSkin))
  return { root,animate(t: number) { beat.value = 4.2*t } }
}
