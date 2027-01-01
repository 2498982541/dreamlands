import { Group, IcosahedronGeometry, MathUtils, Mesh, Vector2, Vector4 } from 'three'
import { random } from '../core/random.ts'
import type { Vec3 } from '../core/frames.ts'
import { Shapes } from '../travel/shapes.ts'
import { batch, brush, matrix, paint, still } from './paint.ts'
import type { Hull } from './yard.ts'

const air=`
uniform mat4 viewMatrix;
uniform float uTime;
${brush}
vec3 horizon=vec3(.67,.836,1.);
vec3 sky(vec3 d){
  vec2 uv=vec2(atan(d.z,d.x),d.y)*84.;
  float h=knife(uv);
  float light=pow(max(0.,dot(d,normalize(vec3(.7,.29,.32)))),7.);
  float vapor=grain(uv*.071)+.36*grain(.31*uv)+.22*h;
  vec3 blue=mix(horizon,vec3(.026,.253,.92),smoothstep(.0,.33,d.y+.024*h));
  blue=mix(blue,vec3(.97,.832,.828),.64*smoothstep(.99,1.32,vapor));
  return mix(horizon,(blue+light*vec3(.46,.23,.09))*(1.+h*.36),smoothstep(0.,.085,d.y));
}`

export const trail={value:new Vector4()}
export const mist={value:new Vector4()}
// The open hull of the ship one sails in, which the swell would otherwise wash through:
// its middle and heading on the water, then half its length and half its beam.
export const keel={value:new Vector4()}
export const hold={value:new Vector2()}
// How far the voyage has come out of the hour of the harbour into the
// sunshine that never lessens. Zero for every other ship.
export const sunshine={value:0}

export const wake=`
  uniform vec4 trail,mist;
  float wakeAt(vec2 p,float time,float crest,float bubbles){
    vec2 rel=p-trail.xy;
    if(mist.z==0. || dot(rel,rel)>22000.) return 0.;
    vec2 q=mat2(-trail.w,-trail.z,trail.z,-trail.w)*rel;
    float aft=q.y+mist.w;
    float x=abs(q.x);
    float reach=smoothstep(1.,7.,aft)*(1.-smoothstep(33.,122.,aft));
    float spread=1.+.028*max(0.,aft);
    float bow=(x-.221*aft-.72)/spread+.43*crest+.7*(bubbles-.5);
    float ridge=exp(-6.*bow*bow)+.47*exp(-11.*abs(bow+1.42));
    float swirl=sin(x*1.64+aft*.26-time*2.2+3.*crest);
    float churn=exp(-.03*x*x)*smoothstep(36.,50.,aft);
    return reach*mist.z*(1.-mist.x)*(.88*ridge+.34*churn*(1.+swirl))*(.28+bubbles);
  }`

export function seaMotion() {
  const foam=spray()
  function update(x:number,y:number,z:number,yaw:number,time:number,speed:number,hull:Hull,run:number) {
    const {bow}=hull, half=(bow+hull.stern)/2, fx=-Math.sin(yaw), fz=-Math.cos(yaw)
    keel.value.set(x+fx*(bow-half),z+fz*(bow-half),fx,fz)
    // Once the keel has left the water the sea is whole again beneath it.
    hold.value.set(half,y<.7 ? .9*hull.beam : 0)
    sunshine.value=MathUtils.smoothstep(run,-120,900)
    const quiet=MathUtils.smoothstep(run,240,960)*(1-MathUtils.smoothstep(y,42,437))
    const lift=run>0 ? MathUtils.smoothstep(y,.25,5) : 0
    const way=MathUtils.smoothstep(speed,0,7)*(1-lift)
    trail.value.set(x,z,fx,fz)
    mist.value.set(quiet,y,way,bow)
    // The sea runs off the keel for a long while after it has let go.
    const drip=lift*(1-MathUtils.smoothstep(y,90,190))*+(run>0)
    foam.mesh.visible=way>0 || drip>0
    foam.drip.value=drip
    foam.time.value=time
    foam.lift.value=lift
    foam.mesh.scale.setScalar(drip>0?1:way)
    foam.mesh.rotation.y=yaw
  }
  return {mesh:foam.mesh,update,clear:()=>{ mist.value.setScalar(0); hold.value.set(0,0); sunshine.value=0 }}
}

// The standalone fleet viewer has no terrain or world visibility buffer.
const sea=`
  uniform mat4 modelMatrix;
  uniform float quiet;
  uniform highp sampler2D uSwell,uChop,uRipple;
  ${air}
  ${wake}
  vec3 surface(){
    vec3 p=vView*mat3(viewMatrix), d=normalize(p);
    vec2 b=p.xz-modelMatrix[3].xz;
    vec4 wave=texture(uSwell,b/251.)+texture(uChop,b/47.)+texture(uRipple,b/7.3);
    vec3 n=normalize(vec3(-wave.y,1.,-wave.z));
    vec3 r=reflect(d,n);
    float f=.04+.73*pow(1.-clamp(dot(-d,n),0.,1.),4.);
    vec3 c=mix(vec3(.013,.18,.35)+vec3(.01,.094,.08)*wave.x,sky(r),f);
    c+=wakeAt(b,uTime/30.,wave.w,.5);
    return mix(horizon,mix(c,horizon,quiet),exp(-length(p)/1900.));
  }`

export function ocean(position:Vec3) {
  const root=new Group(),track=new Vector4(0,0,0,-1),quiet={value:0}
  root.position.set(...position)
  const dome=new Shapes(),water=new Shapes()
  dome.oval(0xffffff,[0,0,0],[15500,15500,15500],32)
  root.add(paint(dome.mesh('sea-air'),still,air+'vec3 surface(){return sky(normalize(vView)*mat3(viewMatrix));}'))
  water.grid(1,1,0xffffff,(u,v)=>[(u-.5)*24000,0,(v-.5)*24000])
  root.add(paint(water.mesh('sea'),still,sea,{trail:{value:track},mist:{value:new Vector4(0,0,1,25)},quiet}))
  return {root,track,quiet}
}

function spray() {
  const rng=random('salt on ivory')
  const drops=Array.from({length:426},(_,i)=>{
    const r=.008+.028*rng()
    return matrix([rng(),rng(),i%2?-1:1],[r,r*1.46,r])
  })
  const mesh=batch(new Mesh(new IcosahedronGeometry(1)),drops)
  mesh.name='spray'
  mesh.frustumCulled=false
  const lift={value:0}, time={value:0}, drip={value:0}
  paint(mesh,`
    uniform float lift,time,drip;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t){
      vec3 seed=instanceMatrix[3].xyz;
      float f=fract(time*(.82+.51*seed.x)+seed.y);
      float bank=float(gl_InstanceID%5);
      float oar=step(.44,seed.x);
      float beat=time*2.618;
      float x=mix(2.+1.4*seed.x,6.73-.42*cos(beat),oar);
      float z=mix(-18.+seed.x*55.,-9.+4.9*bank,oar);
      vec3 a=vec3(seed.z*(x+.42*f+seed.y*.3),.18+.22*seed.y,z);
      a.z+=f*(5.+5.*seed.y);
      a.y+=f*(3.5*seed.x-4.7*f-lift*6.);
      if(drip>0.){
        float fall=1.5*f;
        a=vec3(seed.z*(.2+1.5*seed.x)*(1.-.4*abs(z)/20.),-.9-4.9*fall*fall,-17.+34.*fract(seed.x*7.3+seed.y));
        p*=1.7*step(seed.y,drip)*vec3(1.,1.+1.9*f,1.);
      }
      p+= (a-seed)/vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
    }`,`uniform vec3 uAmbient,uDirect; vec3 surface(){return uAmbient*.68+uDirect*.61;}`,{time,lift,drip})
  return {mesh,time,lift,drip}
}
