import {
  BoxGeometry, BufferAttribute, CustomBlending, BackSide, GLSL3, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, OneFactor, OneMinusSrcAlphaFactor,
  PerspectiveCamera,
  RawShaderMaterial, Scene, Vector3, Vector4, WebGLRenderTarget, type IUniform, type Texture,
} from 'three'
import { random } from '../core/random.ts'
import { domeGLSL } from '../render/clouds/dome.ts'
import type { Frame } from '../render/graph.ts'
import type { Resources } from '../render/resources.ts'

const count=40, speed=42
// Half a ship's length is one. The wake makes the box longer astern.
const low='vec3(-1.75,-.62,-.40)', high='vec3(1.25,.86,.40)'
const vertex=`
precision highp float;
uniform mat4 projectionMatrix,viewMatrix;
in vec3 position;
in vec4 ship;
in vec2 own;
out vec3 vAt;
flat out vec3 vEye,vAcross;
flat out vec2 vOwn;
flat out vec4 vShip;
void main() {
  vec3 ahead=vec3(cos(own.x),0.,sin(own.x)), across=vec3(-ahead.z,0.,ahead.x);
  vec3 p=mix(${low},${high},.5+.5*position);
  vec3 at=ship.xyz+ship.w*(ahead*p.x+vec3(0.,p.y,0.)+across*p.z);
  vAt=p;
  vEye=-vec3(dot(ship.xyz,ahead),ship.y,dot(ship.xyz,across))/ship.w;
  vAcross=across;
  vOwn=own;
  vShip=ship;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*at,1.);
}`

// Vapour in the shape of a ship, marched through. Hull, three masts of full sails,
// and what the wind has torn off astern.
const fragment=`
precision highp float;
in vec3 vAt;
flat in vec3 vEye,vAcross;
flat in vec2 vOwn;
flat in vec4 vShip;
out vec4 frag;
uniform float uShare,uLine;
uniform vec3 uGold,uSolar,uDay,uHorizon,uWorldEye;
${domeGLSL}
float body(vec3 p) {
  float x=p.x, deck=p.y+.40-.10*x*x;
  vec3 h=vec3(x/.97,deck/(deck>0. ? .075 : .15),p.z/(.17-.09*x*x*x*x));
  float d=1.5*(1.-dot(h,h));
  // Raised stern, and a long beak.
  vec3 s=(p-vec3(-.76,-.25,0.))/vec3(.19,.12,.13), b=(p-vec3(1.03,-.20-.25*(x-1.),0.))/vec3(.21,.025,.03);
  d=max(d,max(1.4*(1.-dot(s,s)),1.-dot(b,b)));
  for(int i=0;i<3;i++) {
    float mast=i==0 ? -.55 : i==1 ? -.02 : .48, top=i==0 ? .52 : i==1 ? .82 : .62;
    vec2 q=mat2(.72,.69,-.69,.72)*vec2(x-mast,p.z);
    float t=(p.y+.22)/(top+.22);
    if(t<=0. || t>=1.) continue;
    float tier=t*3., f=fract(tier), wide=mix(.41,.15,floor(tier)*.5+.25*f);
    float belly=q.x-.13*(1.-q.y*q.y/(wide*wide))*(.35+.65*sin(3.1416*f));
    float cloth=1.35-abs(belly)/.062;
    d=max(d,min(cloth,min((wide-abs(q.y))/.045,min(f,1.-f)/.10)));
  }
  return d;
}
float vapour(vec3 p) {
  // Most of the box is empty air.
  if(body(p)<-.9 && (p.x>-.45 || abs(p.y+.24)>.36)) return 0.;
  vec4 a=airNoise(p.xy*7.+p.z*vec2(5.,-4.)+vOwn.y), b=airNoise(p.xy*17.+p.zx*vec2(13.,9.)+vOwn.y);
  vec4 w=airNoise(p.xy*3.+vOwn.y*2.);
  vec3 q=p+.055*vec3(a.rg-.5,.6*(b.r-.5))+.04*vec3(w.ba-.5,0.);
  float d=body(q);
  float astern=smoothstep(-.5,-1.,p.x)*(1.-smoothstep(1.,1.75,-p.x))*(1.-length((p.yz+vec2(.26-.05*p.x,0.))/vec2(.26,.18)));
  d=max(d,1.2*astern*(.35+a.b)-.2);
  // The wind frays the canvas and leaves the hull whole.
  return clamp(1.2*d-(.85+.35*smoothstep(-.1,.7,p.y))*(.62*a.b+.38*b.g)+.14-1.3*(1.-uShare),0.,1.);
}
void main() {
  vec3 ray=normalize(vAt-vEye);
  vec3 a=(${low}-vEye)/ray, b=(${high}-vEye)/ray, lo=min(a,b), hi=max(a,b);
  float from=max(0.,max(lo.x,max(lo.y,lo.z))), to=min(hi.x,min(hi.y,hi.z));
  vec3 ahead=vec3(vAcross.z,0.,-vAcross.x);
  vec3 L=normalize(vec3(uSolar.x,max(uSolar.y,-.02),uSolar.z)), l=vec3(dot(L,ahead),L.y,dot(L,vAcross));
  const int steps=26;
  float dt=(to-from)/float(steps), clear=1.;
  float t=from+dt*(.3+.4*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))));
  vec3 sum=vec3(0.);
  vec3 dim=mix(vec3(.030,.034,.075),vec3(.44,.42,.58),smoothstep(0.,.55,uDay.x));
  for(int i=0;i<steps && clear>.03;i++,t+=dt) {
    vec3 p=vEye+ray*t;
    float d=vapour(p);
    if(d<=.01) continue;
    float thick=max(0.,body(p+l*.075))+.6*max(0.,body(p+l*.19));
    // The shadow of the earth climbs up the masts.
    float height=uWorldEye.y+vShip.y+p.y*vShip.w;
    float sun=smoothstep(-90.,130.,height-uLine)*(.10+.90*exp(-2.1*thick))*(.72+.5*vOwn.y/97.);
    float edge=pow(max(0.,dot(ray,l)),5.)*(1.-d);
    vec3 c=dim*(.75+.35*p.y)+uGold*sun*(1.+1.6*edge);
    float part=1.-exp(-d*dt*10.);
    sum+=clear*part*c;
    clear*=1.-part;
  }
  frag=vec4(0.);
  if(clear>.995) return;
  vec3 world=normalize(ahead*ray.x+vec3(0.,ray.y,0.)+vAcross*ray.z);
  float way=length(vShip.xyz), near=1.-cumulus(world,vec3(uWorldEye.x-uDrift.x,uWorldEye.y,uWorldEye.z-uDrift.y)).a*smoothstep(0.,.2,uDay.x);
  float air=exp(-way/52000.), cover=(1.-clear)*near;
  sum=mix(uHorizon*(1.-clear),sum,air);
  frag=vec4(sum*near,cover);
}`

const sheetWidth=2048, sheetHeight=1024, each=2

export function armada(gpu:Resources,shared:Record<string,IUniform>) {
  const box=new BoxGeometry(2,2,2), geometry=new InstancedBufferGeometry()
  geometry.index=box.index
  geometry.setAttribute('position',box.attributes.position as BufferAttribute)
  const ship=new InstancedBufferAttribute(new Float32Array(4*each),4), own=new InstancedBufferAttribute(new Float32Array(2*each),2)
  geometry.setAttribute('ship',ship)
  geometry.setAttribute('own',own)
  geometry.instanceCount=each
  const free=gpu.queue.reserve('geometry',24*12+72+24*each)
  const uShips={value:Array.from({length:count},()=>new Vector4())}, uGold={value:new Vector3()}, uLine={value:0}
  const material=new RawShaderMaterial({
    glslVersion:GLSL3,vertexShader:vertex,fragmentShader:fragment,uniforms:{...gpu.frame,...shared,uGold,uLine},side:BackSide,
    depthTest:false,depthWrite:false,transparent:true,blending:CustomBlending,
    blendSrc:OneFactor,blendDst:OneMinusSrcAlphaFactor,
  })
  const mesh=new Mesh(geometry,material), scene=new Scene()
  mesh.frustumCulled=false
  scene.add(mesh)
  // Too dear to march in every frame, and in one frame they hardly move. Two ships at a time
  // are painted on a sheet that hangs in the sky, and the sheet drifts until the next is done.
  const sheet=()=>({target:new WebGLRenderTarget(sheetWidth,sheetHeight,{type:HalfFloatType,depthBuffer:false}),view:new Matrix4(),middle:new Vector3()})
  let front=sheet(), back=sheet(), painted=0
  let release:(()=>void) | undefined
  const camera=new PerspectiveCamera(52,sheetWidth/sheetHeight,100,60000)
  const uFleet={value:null as Texture | null}, uSheet={value:front.view}, uAway={value:new Vector3()}, uDrifted={value:new Vector3()}
  // Five ragged columns behind one that sails ahead.
  const rng=random('forty sails')
  const hulls=Array.from({length:count},(_,i)=>{
    const row=i ? 1+Math.floor((i-1)/5) : 0, column=i ? (i-1)%5-2 : 0
    return {
      at:new Vector3(-3600+row*1150+Math.abs(column)*330+420*(rng()-.5),5300+1150*rng()-60*row,column*1500+700*(rng()-.5)),
      size:i ? 330+260*rng() : 760,yaw:Math.PI+.5*(rng()-.5),seed:97*rng(),
    }
  })
  const heart=hulls.reduce((sum,{at})=>sum.add(at),new Vector3()).divideScalar(count)
  const start=new Vector3(), middle=new Vector3(), order=hulls.map(hull=>({hull,p:new Vector4()}))
  function end() {
    release?.()
    release=undefined
    front.target.dispose()
    back.target.dispose()
    uFleet.value=null
    painted=0
  }
  return {
    material,end,uniforms:{uShips,uGold,uFleet,uSheet,uAway,uDrifted},
    begin(eye:Vector3) { start.set(eye.x+3300,0,eye.z-12200) },
    draw(f:Frame,seconds:number,t:number) {
      const {renderer}=f, late=Math.min(1,t/.9)
      uLine.value=3900+3300*late**1.5
      uGold.value.set(1.30-.1*late,.80-.36*late,.50-.18*late)
      // From the eye to the middle of the fleet.
      middle.set(start.x+heart.x-seconds*speed-f.eye[0],heart.y-f.eye[1],start.z+heart.z-f.eye[2])
      for(const [i,{at,size}] of hulls.entries()) uShips.value[i].set(middle.x+at.x-heart.x,middle.y+at.y-heart.y,middle.z+at.z-heart.z,size)
      release ??= gpu.queue.reserve('targets',2*8*sheetWidth*sheetHeight)
      renderer.setRenderTarget(back.target)
      if(!painted) {
        for(const o of order) o.p.copy(uShips.value[hulls.indexOf(o.hull)])
        order.sort((a,b)=>b.p.x**2+b.p.y**2+b.p.z**2-a.p.x**2-a.p.y**2-a.p.z**2)
        back.middle.copy(middle)
        camera.lookAt(middle)
        Object.assign(camera,{_reversedDepth:f.camera.reversedDepth})
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        back.view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
        renderer.setClearColor(0,0)
        renderer.clearColor()
      }
      for(let i=0;i<each;i++) {
        const {hull,p}=order[painted+i]
        ship.setXYZW(i,p.x,p.y,p.z,p.w)
        own.setXY(i,hull.yaw,hull.seed)
      }
      ship.needsUpdate=own.needsUpdate=true
      renderer.render(scene,camera)
      painted+=each
      if(painted===count) {
        const old=front
        front=back
        back=old
        painted=0
        uFleet.value=front.target.texture
        uSheet.value=front.view
      }
      uAway.value.copy(front.middle)
      uDrifted.value.copy(middle).sub(front.middle)
    },
    dispose() {
      end()
      free()
      geometry.dispose()
      material.dispose()
    },
  }
}
