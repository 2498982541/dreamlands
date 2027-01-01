import { BufferGeometry, DoubleSide, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicMaterial, type IUniform } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import type { MaterialFactory } from '../../render/material.ts'
import { random } from '../../core/random.ts'
import { Shapes } from '../../travel/shapes.ts'
import { caves, way } from './plan.ts'

const open='bool clipped(){return false;}'

async function show({gpu,site,root}: SiteRuntime,name: string,geometry: BufferGeometry,factory: MaterialFactory,order=0) {
  const mesh=new Mesh(geometry,new MeshBasicMaterial())
  mesh.name=name
  mesh.frustumCulled=false
  mesh.renderOrder=order
  await gpu.mesh(mesh,{site,factory})
  root.add(mesh)
  return mesh
}

// Four copies of a quad share an index and carry one record each.
function quads(records: readonly (readonly number[])[]) {
  const position: number[]=[], uv: number[]=[], record: number[]=[], index: number[]=[]
  for (const [i,[x,y,z,...rest]] of records.entries()) {
    for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { position.push(x,y,z); uv.push(a,b); record.push(...rest) }
    index.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)
  }
  const g=new BufferGeometry().setIndex(index)
  g.setAttribute('position',new Float32BufferAttribute(position,3))
  g.setAttribute('normal',new Float32BufferAttribute(position.map((_,i) => +(i%3===1)),3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setAttribute('puff',new Float32BufferAttribute(record,4))
  return g
}
const billboard=`
  vec3 right=vec3(modelViewMatrix[0].x,modelViewMatrix[1].x,modelViewMatrix[2].x);
  vec3 up=vec3(modelViewMatrix[0].y,modelViewMatrix[1].y,modelViewMatrix[2].y);`

// Banks of cloud hang in the gulf, always under the feet of whoever stands on the last ledge.
export function clouds(rt: SiteRuntime) {
  const rng=random('beneath the feet'), banks: number[][]=[]
  for (let i=0; i<46; i++) {
    const a=rng()*6.283, r=110+430*Math.sqrt(rng()), x=-150+r*Math.cos(a), z=90+.8*r*Math.sin(a)
    // Keep out of the rock: the brink runs from the spur along the way.
    if (z<30 && x>-70 || z<-230 || x>40 && z<215 || x>330) continue
    banks.push([x,-125-70*rng()-.1*Math.max(0,x),z,70+85*rng(),rng(),rng(),0])
  }
  return show(rt,'cloud-banks',quads(banks),() => ({
    side:DoubleSide, discard:open,
    vertex:`in vec4 puff; uniform float uTime; out vec2 bank; out float veil;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t) {${billboard}
        float d=length((modelViewMatrix*vec4(p,1.)).xyz);
        veil=smoothstep(60.,190.,d)*(1.-smoothstep(640.,1000.,d)); // seen from outside they are smudges on the slope
        bank=uv*vec2(1.,.4)+puff.yz*9.;
        p.x+=18.*sin(uTime*.00021+puff.y*6.);
        p+=puff.x*(right*uv.x*1.5+up*uv.y*.42);
      }`,
    alpha:'density',
    surface:`in vec2 bank; in float veil;
      uniform float uTime;
      uniform vec3 uHorizon,uAmbient,uDirect,uDay;
      uniform highp sampler2D uNoise;
      float density;
      vec3 surface() {
        vec2 s=vec2(textureSize(uNoise,0)), drift=vec2(uTime*.0009,-uTime*.0003);
        vec4 a=texture(uNoise,(bank*vec2(4.,7.)+drift)/s), b=texture(uNoise,(bank*vec2(13.,21.)+a.rg*4.+2.*drift)/s);
        float mass=.62*a.b+.38*b.g;
        density=veil*.62*smoothstep(1.,.1,length(vUv))*smoothstep(.26,.62,mass);
        vec3 paint=uAmbient*.34+uHorizon*(.20+.34*mass*b.r)+uDirect*vec3(.30,.21,.18)*smoothstep(-.3,.9,vUv.y+.5*(mass-.5));
        return paint+uDay.y*vec3(.20,.035,.012)*smoothstep(.9,-.6,vUv.y);
      }`,
  }),4)
}

// The caves exhale. Cold air curls out of each mouth and sinks over the way.
export function breath(rt: SiteRuntime) {
  const rng=random('cold air'), records: number[][]=[]
  const mouths=caves.map(([m,up,radius]) => {
    const [x,y,z]=way(m), [a,,b]=way(m-3), [c,,d]=way(m+3), l=Math.hypot(c-a,d-b)
    return [x-(d-b)/l*2.6,y+up,z+(c-a)/l*2.6,(d-b)/l,-(c-a)/l,radius]
  })
  mouths.push([1.4,6.4,-6.4,-.3,1,2.6])
  for (const [x,y,z,u,v,r] of mouths) {
    const seed=rng(), n=9
    for (let i=0; i<n; i++) records.push([x+(rng()-.5)*r,y+(rng()-.6)*r,z+(rng()-.5)*r,(i+seed)/n,seed*40+i,u,v])
  }
  return show(rt,'cave-breath',quads(records),() => ({
    side:DoubleSide, discard:'in float vAge,vSeed; '+open,
    vertex:`in vec4 puff; uniform float uTime; out float vAge,vSeed;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t) {${billboard}
        vAge=fract(uTime/390.+puff.x);
        vSeed=puff.y+7.*floor(uTime/390.+puff.x);
        vec2 out2=puff.zw;
        p+=vec3(out2.x,0.,out2.y)*(5.5*vAge+.6*sin(vSeed+vAge*4.));
        p.y+=.35*sin(vSeed*1.7+vAge*5.)-3.4*vAge*vAge;
        p+=(right*uv.x+up*uv.y)*(.9+3.3*vAge);
      }`,
    alpha:'chill()',
    surface:`uniform vec3 uAmbient,uDirect,uHorizon;
      uniform highp sampler2D uNoise;
      float chill() {
        float r=length(vUv);
        vec2 s=vec2(textureSize(uNoise,0));
        float wisp=.6*texture(uNoise,(vUv*2.1+vSeed*7.)/s).r+.4*texture(uNoise,(vUv*5.3+vSeed*3.)/s).g;
        return smoothstep(1.,.1,r+.7*(wisp-.5))*smoothstep(0.,.16,vAge)*(1.-vAge)*.045*smoothstep(1.2,3.5,length(vView))*smoothstep(170.,90.,length(vView));
      }
      vec3 surface() { return uAmbient*.95+uDirect*.32+uHorizon*.22; }`,
  }),5)
}

function shape() {
  const s=new Shapes(), ink=0x050408
  s.oval(ink,[0,0,0],[.23,.3,.78],7)
  s.oval(ink,[0,.12,-.86],[.17,.2,.24],6)
  for (const k of [-1,1]) {
    s.rod(ink,[k*.1,.24,-.9],[k*.3,.55,-.86],.06,.035,4)
    s.rod(ink,[k*.3,.55,-.86],[k*.12,.74,-.94],.035,.006,4)
    s.rod(ink,[k*.14,-.1,.5],[k*.3,-.55,1.15],.09,.05,4)
    s.rod(ink,[k*.17,-.08,-.35],[k*.36,-.62,-.1],.07,.04,4)
    // Bat wings with three fingers and a scalloped hem.
    s.grid(9,3,ink,(u,v) => {
      const x=k*(.16+2.9*u), hem=.95-.28*Math.abs(Math.sin(u*9.42))-.45*u
      return [x,.16+.30*Math.sin(u*2.4)*(1-v),-.52+.34*Math.sin(u*3.1)*-1+v*hem*1.35+.55*u*u]
    })
  }
  s.rod(ink,[0,0,.7],[0,-.16,1.7],.07,.035,4)
  s.rod(ink,[0,-.16,1.7],[0,.1,2.6],.035,.012,4)
  s.rod(ink,[-.12,.05,2.62],[.12,.05,2.62],.01,.05,3)
  return s.mesh('night-gaunts').geometry
}

// After the red light goes they seep from every mouth, silently, and wheel before the face.
export async function gaunts(rt: SiteRuntime,out: IUniform,seconds: IUniform) {
  const rng=random('guardians of Ngranek'), n=34, body=shape()
  const g=new InstancedBufferGeometry()
  for (const [name,a] of Object.entries(body.attributes)) g.setAttribute(name,a)
  g.setIndex(body.index)
  g.instanceCount=n
  const mouth: number[]=[], ring: number[]=[]
  for (let i=0; i<n; i++) {
    const [m,up]=caves[3+i%(caves.length-3)], [x,y,z]=i%3===0 ? [2,6,-8] : way(m)
    mouth.push(x,y+(i%3===0 ? 0 : up),z,rng())
    // A few pass close to the ledge. The others keep to the gulf.
    const close=i%6===0
    ring.push(...close ? [-34,6+8*rng(),-22,20+9*rng()] : [-150+60*(rng()-.5),-10+150*rng(),-165+60*(rng()-.5),85+80*rng()])
  }
  g.setAttribute('mouth',new InstancedBufferAttribute(new Float32Array(mouth),4))
  g.setAttribute('ring',new InstancedBufferAttribute(new Float32Array(ring),4))
  return show(rt,'night-gaunts',g,ctx => {
    ctx.uniforms.uOut=out
    ctx.uniforms.uSeconds=seconds
    ctx.uniforms.motion={value:1}
    return {
      side:DoubleSide, discard:open,
      vertex:`in vec4 mouth,ring; uniform float uOut,uSeconds;
        vec3 track(float t) {
          float a=t*(11./ring.w)+mouth.w*6.283;
          return ring.xyz+vec3(ring.w*cos(a),7.*sin(a*2.+mouth.w*9.),.72*ring.w*sin(a));
        }
        void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
          float grown=smoothstep(mouth.w*.6,mouth.w*.6+.4,uOut);
          vec3 here=mix(mouth.xyz,track(uSeconds),grown), next=mix(mouth.xyz,track(uSeconds+.2),grown);
          vec3 f=normalize(next-here+vec3(0.,0.,1e-4)), r=normalize(cross(f,vec3(0.,1.,0.))), u=cross(r,f);
          float beat=sin(uSeconds*3.1+mouth.w*40.), wide=max(0.,abs(p.x)-.16);
          p.y+=wide*(.55*beat+.1)-.10*wide*wide*beat;
          p*=1.25*smoothstep(0.,.05,grown);
          p=here+r*p.x+u*p.y-f*p.z;
          n=normalize(mat3(r,u,-f)*n);
        }`,
      surface:`uniform vec3 uAmbient,uHorizon; uniform mat4 viewMatrix; uniform float uHazeDistance;
        vec3 surface() {
          vec3 n=normalize(vNormal);
          float oil=pow(max(0.,1.-abs(dot(n,normalize(vView)))),4.);
          return mix(uHorizon*.2,vec3(.0015,.0012,.003)+uAmbient*(.10+.5*oil)*oil+uHorizon*.35*oil*oil,exp(-length(vView)/uHazeDistance));
        }`,
    }
  })
}
