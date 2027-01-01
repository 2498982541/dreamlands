import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'

// Water thrown in the air. The path runs from the lip at 0 to the water it strikes at 1.
export interface Arc { path:(t:number)=>Vec3; radius:number }

// uv.x is the way along a jet, 0 to 1, or 2 to 3 outwards over the rings where it strikes.
// uv.y tells one jet from the next.
export function jets(arcs:Arc[],segments=14) {
  const position:number[]=[], normal:number[]=[], uv:number[]=[], chart:number[]=[], index:number[]=[]
  const at=new Vector3(), ahead=new Vector3(), along=new Vector3(), side=new Vector3(), up=new Vector3(), n=new Vector3()
  const sides=5, spokes=14, turn=2*Math.PI
  function vertex(p:Vector3,dir:Vector3,u:number,v:number,a:number,b:number) {
    position.push(p.x,p.y,p.z)
    normal.push(dir.x,dir.y,dir.z)
    uv.push(u,v)
    chart.push(a,b)
  }
  for(const [k,{path,radius}] of arcs.entries()) {
    const seed=(k*.618)%1
    let first=position.length/3, length=0
    for(let i=0;i<=segments;i++) {
      const t=i/segments
      at.set(...path(t))
      if(i) length+=at.distanceTo(ahead.set(...path((i-1)/segments)))
      along.set(...path(Math.min(1,t+.01))).sub(ahead.set(...path(Math.max(0,t-.01)))).normalize()
      side.set(along.z,0,-along.x)
      if(side.lengthSq()<1e-6) side.set(1,0,0)
      side.normalize()
      up.crossVectors(along,side)
      // The stream opens a little and thins out again where it has come apart.
      const r=radius*(1+.9*t-.8*t*t*t)
      for(let j=0;j<=sides;j++) {
        const a=turn*j/sides
        n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a))
        vertex(ahead.copy(at).addScaledVector(n,r),n,t,seed,length,a*radius)
      }
    }
    for(let i=0;i<segments;i++) for(let j=0;j<sides;j++) {
      const a=first+i*(sides+1)+j, b=a+sides+1
      index.push(a,a+1,b, a+1,b+1,b)
    }
    first=position.length/3
    const [x,y,z]=path(1), reach=radius*11
    up.set(0,1,0)
    for(const r of [0,.45,1]) for(let j=0;j<=spokes;j++) {
      const a=turn*j/spokes, u=r*reach*Math.cos(a), v=r*reach*Math.sin(a)
      // Each disc its own height, or two that overlap fight.
      vertex(at.set(x+u,y+.012+.004*seed,z+v),up,2+r,seed,u,-v)
    }
    for(let i=0;i<2;i++) for(let j=0;j<spokes;j++) {
      const a=first+i*(spokes+1)+j, b=a+spokes+1
      index.push(a,b+1,b)
      if(i) index.push(a,a+1,b+1)
    }
  }
  return new BufferGeometry()
    .setAttribute('position',new Float32BufferAttribute(position,3))
    .setAttribute('normal',new Float32BufferAttribute(normal,3))
    .setAttribute('uv',new Float32BufferAttribute(uv,2))
    .setAttribute('strokeUv',new Float32BufferAttribute(chart,2))
    .setIndex(index)
}

export const jet:MaterialFactory=ctx=>({...plain(ctx),
  vertex:`uniform float uTime;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t){
      if(vUv.x>1.5) return;
      float shake=.022*vUv.x*vUv.x;
      p.x+=shake*sin(mod(uTime*.31,6.2831853)+p.y*7.+vUv.y*40.);
      p.z+=shake*cos(mod(uTime*.27,6.2831853)+p.y*9.+vUv.y*23.);
    }`,
  surface:realmGLSL+`
    uniform highp sampler2D uNoise;
    uniform float uTime;
    float cover;
    float grain(vec2 p){ vec2 i=floor(p),f=p-i; return textureLod(uNoise,(i+f*f*(3.-2.*f)+.5)/128.,0.).r; }
    vec3 surface(){
      vec3 n=normalize(vNormal), ray=normalize(vView);
      vec3 light=uAmbient*.75+uDirect*.55*sunlit(vView,viewMatrix[1].xyz);
      vec3 clear=mix(vec3(.42,.66,.72)*light,uHorizon*.75,.35), white=vec3(.92,.96,.98)*light;
      float clock=mod(uTime,3840.), seed=vUv.y*97.;
      float froth;
      if(vUv.x<1.5) {
        float t=vUv.x, run=vChart.x-clock*.1;
        float streak=grain(vec2(run*3.5+seed,vChart.y*26.+seed));
        // Drops differ round the stream as well as along it, or it ends in rings.
        float bead=grain(vec2(run*15.+seed*3.,vChart.y*55.+seed));
        // Whole at the lip, torn into drops before it lands.
        float torn=smoothstep(.38,.92,t);
        float facing=abs(dot(n,ray));
        float mass=mix(.6+.6*streak,1.7*smoothstep(.45,.75,bead)*smoothstep(.1,.8,facing),torn);
        float rim=pow(1.-facing,1.5);
        float glint=smoothstep(.62,.86,streak);
        cover=clamp(mass*(.26+.5*rim*(1.-torn)+.3*glint+.3*torn)*smoothstep(0.,.04,t)*(1.-.45*smoothstep(.85,1.,t)),0.,.85);
        froth=clamp(.18+.55*glint+.5*torn*bead+.6*smoothstep(.86,1.,t),0.,1.);
      } else {
        float r=vUv.x-2.;
        float rings=0.;
        for(int i=0;i<2;i++) {
          float age=fract(clock*.022+.5*float(i)+vUv.y);
          float d=(r-.15-.85*age)/(.05+fwidth(r));
          rings+=exp(-d*d)*(1.-age);
        }
        float churn=grain(vChart*19.+vec2(clock*.12,seed))*.6+grain(vChart*41.-clock*.17)*.4;
        float foam=smoothstep(.36,.66,churn)*(1.-smoothstep(.12,.46,r));
        cover=clamp(.5*rings+.95*foam,0.,.92)*(1.-smoothstep(.8,1.,r));
        froth=.9;
      }
      return aired(mix(clear,white,froth));
    }`,
  alpha:'cover',
})
