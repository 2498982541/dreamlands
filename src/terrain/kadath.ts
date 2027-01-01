import { BufferGeometry, DoubleSide, Float32BufferAttribute } from 'three'
import { random } from '../core/random.ts'
import type { MaterialFactory } from '../render/material.ts'
import { realmGLSL } from '../render/realms/index.ts'
import { eye, outer } from '../regions/kadath/plan.ts'
import { archGLSL } from '../regions/kadath/stone.ts'

// Both are seen long before the castle itself has streamed in. The chamber of
// the window looks out both ways, never at once: south-west and into the night.
export function beacon() {
  const xyz:number[]=[], uv:number[]=[], faces:number[]=[]
  for(const angle of [eye.angle,Math.PI]) {
    const out=outer-21, first=xyz.length/3, w=eye.width/2+2
    for(const [u,v] of [[-w,-2],[w,-2],[w,eye.height+2],[-w,eye.height+2]]) {
      xyz.push(Math.sin(angle)*out+Math.cos(angle)*u,eye.y+v,Math.cos(angle)*out-Math.sin(angle)*u)
      uv.push(u/eye.width,v/eye.height)
    }
    faces.push(first,first+1,first+2,first,first+2,first+3)
  }
  const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(xyz,3))
    .setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}
// Something goes to and fro behind the glass.
export const paneGLSL=`
${archGLSL}
uniform float uTime;
vec3 pane(vec2 q) {
  float w=max(.004,fwidth(q.x));
  float bars=min(abs(q.x-.06-.16*q.y*q.y),min(abs(q.y-.55-.16*q.x)*2.3,abs(q.y-.3+.1*q.x)*2.3));
  float t=uTime/30.;
  vec2 a=q-vec2(.9*sin(t*.23),.42+.2*sin(t*.31)), b=q-vec2(.8*sin(t*.17+2.),.3+.14*sin(t*.41));
  float passing=exp(-dot(a,a)*30.)*.7+exp(-dot(b*vec2(1.,.45),b*vec2(1.,.45))*44.)*.8;
  float light=(.78+.4*q.y)*(1.-.72*min(1.,passing));
  return vec3(1.16,1.22,.94)*light*mix(.12,1.,smoothstep(.008,.008+w,bars));
}`
export const paleLight:MaterialFactory=()=>({
  vertex:'void deform(inout vec3 p,inout vec3 n,inout vec3 t){}',
  side:DoubleSide,discard:`${archGLSL}
    bool clipped(){return within(vUv)<0.;}`,
  surface:paneGLSL.replace(archGLSL,'')+'vec3 surface(){return 1.25*pane(vUv);}',
})

// The pshent: two leaning rings of single stars, one about the towers and one
// about the loins of the mountain. Metres from the pin at the summit.
export function crown() {
  const rng=random('crown of stars'), n=2600
  const gauss=()=>(rng()+rng()+rng()-1.5)*1.5
  const xyz:number[]=[], look:number[]=[], uv:number[]=[], faces:number[]=[]
  for(let i=0;i<n;i++) {
    const low=i%13>5, a=2*Math.PI*(i+rng())/n*(low ? 7 : 5)
    const radius=(low ? 1370 : 790)*(1+.05*Math.sin(2*a+.4))+(low ? 20 : 11)*gauss()
    const p=[radius*Math.sin(a),(low ? -470+300*Math.sin(a-.79) : 400+150*Math.sin(a+2.3))+9*Math.sin(5*a)+(low ? 13 : 8)*gauss(),
      radius*(low ? .94 : .97)*Math.cos(a)]
    const size=(low ? 5.4 : 3.8)+(low ? 9 : 6)*rng()**5, warm=rng(), light=.35+.65*rng()
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      xyz.push(...p)
      look.push(size,warm,light)
      uv.push(x,y)
    }
    faces.push(4*i,4*i+1,4*i+2,4*i,4*i+2,4*i+3)
  }
  const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(xyz,3))
    .setAttribute('normal',new Float32BufferAttribute(look,3)).setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setIndex(faces)
  return g
}
export const starlight:MaterialFactory=()=>({
  vertex:`
    uniform vec3 uWorldEye;
    out vec3 star;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
      star=vec3(n.y,n.z*(1.-smoothstep(-8700.,-7500.,uWorldEye.z)),0.);
      float d=length((modelViewMatrix*vec4(p,1.)).xyz);
      float size=n.x*max(1.,d*.00042);
      p+=size*(uv.x*vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x)+uv.y*vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y));
      n=vec3(0.,1.,0.);
      t=vec3(1.,0.,0.);
    }`,
  side:DoubleSide,discard:'in vec3 star; bool clipped(){return star.y<=0. || length(vUv)>1.;}',
  alpha:'glimmer',
  surface:`
    float glimmer;
    vec3 surface(){
      float r=length(vUv);
      glimmer=star.y*min(1.,1.35*exp(-19.*r*r)+.1*exp(-3.*r)*(1.-r));
      return mix(vec3(.72,.82,1.),vec3(1.,.96,.7),star.x)*1.6;
    }`,
})

// The high clouds are only a fringe for the foothills.
export function fringe() {
  const xyz:number[]=[], uv:number[]=[], faces:number[]=[], n=120, m=12
  for(let layer=0;layer<3;layer++) for(let j=0;j<=m;j++) for(let i=0;i<=n;i++) {
    const a=2*Math.PI*i/n, v=j/m, r=900+3300*v+260*Math.sin(3*a+layer*2)+170*Math.sin(7*a-layer)
    const heap=430*(1-v)**2+90*Math.sin(5*a+layer*3)*Math.sin(v*5)+60*Math.sin(11*a-v*9)
    xyz.push(r*Math.sin(a),-3250+layer*125+heap,r*Math.cos(a))
    uv.push(layer,v)
    if(i<n && j<m) {
      const k=(layer*(m+1)+j)*(n+1)+i
      faces.push(k,k+n+1,k+n+2,k,k+n+2,k+1)
    }
  }
  const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(xyz,3)).setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}
export const vapour:MaterialFactory=()=>({
  vertex:`
    uniform vec3 uWorldEye;
    out vec4 heap;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t) { heap=vec4(p,1.-smoothstep(-8700.,-7500.,uWorldEye.z)); }`,
  side:DoubleSide,discard:'in vec4 heap; bool clipped(){return heap.w<=0.;}',
  alpha:'thick',
  surface:`${realmGLSL}
    uniform float uTime;
    float thick;
    float billow(vec2 q) {
      vec2 w=q+.7*vec2(fleck(q*.9+3.),fleck(q*.9+17.));
      return .55*fleck(w)+.28*fleck(w*2.3+5.)+.17*fleck(w*5.1+11.);
    }
    vec3 surface(){
      // The whole wreath turns, slowly, about the mountain.
      float a=uTime*.0011+vUv.x*1.9;
      vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*heap.xz/540.;
      float here=billow(q), lit=billow(q+vec2(.24,-.16));
      float edge=smoothstep(0.,.16,vUv.y)*smoothstep(1.,.45,vUv.y);
      thick=heap.w*.86*edge*smoothstep(.40,.66,here+.09*edge);
      float crest=clamp(.5+3.4*(here-lit),0.,1.);
      return mix(vec3(.010,.011,.034),vec3(.115,.125,.27),crest*crest)*(.55+.45*vUv.x/2.);
    }`,
})
