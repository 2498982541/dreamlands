import { FrontSide, Group, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Color } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { SiteRuntime } from '../../core/site.ts'
import type { MaterialFactory } from '../../render/material.ts'
import { random } from '../../core/random.ts'
import { hearthTime } from '../../render/extensions/fires.ts'

// at is the foot of a flame or a spark, the middle of a halo. ink in linear light may exceed one.
// A flame of negative h burns downwards.
export interface Puff { at:Vec3; w:number; h:number; ink:readonly [number,number,number] }
export type Kind='flame'|'halo'|'spark'|'smoke'|'spore'|'clot'|'mist'|'drop'

const noise='uniform highp sampler2D uNoise; float soft(vec2 p){ return texture(uNoise,p/128.).r; }'
// Each kind gives a colour and how much it covers. s is a number of its own, t the seconds.
const drawn:Record<Kind,string>={
  flame:`
    float y=q.y, bend=soft(vec2(q.x*2.3+s*61.,y*2.1-t*1.9))-.5, lick=soft(vec2(q.x*6.1+s*17.,y*5.3-t*3.7))-.5;
    float x=(q.x-.5)*2.+(1.25*bend+.55*lick)*y*1.15;
    float width=.60*pow(max(0.,1.-y),.72)*smoothstep(-.05,.16,y)+.02;
    float body=1.-smoothstep(.35,1.,abs(x)/width+.55*lick);
    body*=1.-smoothstep(.42,.98,y+.75*bend+.35*lick);
    float core=smoothstep(.45,1.,body)*(1.-smoothstep(.15,.75,y));
    cover=smoothstep(.02,.40,body)*mix(.92,.62,y);
    // Only heat goes to white. Cold fire is thin, and one sees the stone through it.
    float hot=step(ink.b,ink.r);
    cover*=mix(.62,1.,hot);
    return mix(ink*mix(1.15,.42,y),ink*1.6+vec3(1.1,.9,.55)*dot(ink,vec3(.3))*hot,core);`,
  halo:`
    float d=length(q-.5)*2., wave=.86+.14*sin(t*2.1+s*40.)*sin(t*5.7+s*9.);
    cover=level*wave*(.13*exp(-9.*d*d)+.055*exp(-3.*d))*smoothstep(1.,.5,d);
    return ink;`,
  spark:`
    float d=length((q-.5)*vec2(2.,2.));
    cover=(1.-smoothstep(.25,1.,d))*life;
    return ink*mix(1.4,.5,1.-life)+vec3(.6,.35,.1)*(1.-smoothstep(0.,.5,d));`,
  clot:`
    vec2 c=q-.5; float a=atan(c.y,c.x);
    float d=length(c*vec2(2.5,2.))+.34*(soft(vec2(a*1.3+s*40.,t*.6+s*9.))-.5);
    float crust=smoothstep(.42,.62,soft(q*4.7+s*60.)+.55*(1.-life));
    cover=1.-smoothstep(.62,.80,d);
    return mix(ink*(.55+1.6*life)+vec3(.9,.55,.12)*life*life,ink*.05,crust*(1.-.75*life));`,
  spore:`
    float d=length(q-.5)*2.;
    cover=(1.-smoothstep(.1,1.,d))*life*.8;
    return ink;`,
  mist:`
    vec2 c=q-.5; float d=length(c)*2.;
    float a=soft(q*4.3+vec2(s*50.,t*.37)), b=soft(q*11.+a*3.+vec2(s*20.,t*.61));
    float mass=a*.6+b*.4;
    cover=life*.5*smoothstep(1.,.15,d+.7*(mass-.5))*smoothstep(.28,.72,mass);
    return ink*(.18+.82*uDay.x)*(.75+.55*mass);`,
  drop:`
    float d=length((q-.5)*2.);
    cover=(1.-smoothstep(.2,1.,d))*life*.85;
    return ink*(.18+.82*uDay.x);`,
  smoke:`
    vec2 c=q-.5; float d=length(c)*2.;
    float a=soft(q*3.1+vec2(s*50.,-t*.21)), b=soft(q*7.3+a*2.+vec2(s*20.,-t*.33)), e=soft(q*17.+b*2.);
    float mass=a*.55+b*.30+e*.15;
    cover=life*.62*smoothstep(1.,.25,d+.5*(mass-.5))*smoothstep(.34,.66,mass);
    return ink*(.25+1.2*mass*mass)*(1.-.45*q.y);`,
}
const rises:Partial<Record<Kind,string>>={
  spark:`
    float climb=fract(t*(.10+.13*s)+s*7.);
    life=smoothstep(0.,.04,climb)*(1.-climb)*(1.-climb);
    lift=vec3(sin(s*91.+t*.9)*climb,climb*(1.6-.6*climb),cos(s*57.+t*.7)*climb)*instanceMatrix[1].y;
    size=vec2(instanceMatrix[0].x)*mix(1.,.45,climb);`,
  clot:`
    float climb=fract(t*(.115+.05*s)+s*7.), turn=s*117.;
    life=1.-climb;
    vec3 way=vec3(sin(turn)*(.10+.34*fract(s*31.)),1.,cos(turn)*(.10+.34*fract(s*31.)));
    lift=vec3(way.x*climb*2.1,4.4*climb*(1.-climb)*.95-.18*climb,way.z*climb*2.1)*instanceMatrix[1].y;
    size=instanceMatrix[0].x*vec2(1.,1.+1.1*abs(1.-2.*climb));`,
  spore:`
    float climb=fract(t*(.021+.02*s)+s*7.);
    life=sin(climb*3.1416);
    lift=vec3(sin(s*91.+t*.23)*.35,climb,cos(s*57.+t*.19)*.35)*instanceMatrix[1].y;
    size=vec2(instanceMatrix[0].x);`,
  mist:`
    float climb=fract(t*(.07+.05*s)+s*7.), turn=s*117.;
    life=smoothstep(0.,.25,climb)*(1.-smoothstep(.45,1.,climb));
    lift=vec3(sin(turn)*.35,.55,cos(turn)*.35)*climb*instanceMatrix[0].x;
    size=instanceMatrix[0].x*vec2(.65+.7*climb);`,
  drop:`
    float climb=fract(t*(.34+.2*s)+s*7.), turn=s*117.;
    life=1.-climb*climb;
    float out_=(.12+.5*fract(s*31.))*climb, high=instanceMatrix[1].y;
    lift=vec3(sin(turn)*out_*high,(4.6*climb*(1.-climb)-.5*climb*climb)*high,cos(turn)*out_*high);
    size=instanceMatrix[0].x*vec2(1.,1.+2.2*abs(1.-2.*climb));`,
  smoke:`
    float climb=fract(t*.021+s*7.);
    life=smoothstep(0.,.12,climb)*(1.-smoothstep(.55,1.,climb));
    lift=vec3(.55*climb*climb+.10*sin(s*31.),climb*2.7,.12*cos(s*47.+climb*2.))*instanceMatrix[1].y;
    size=instanceMatrix[0].x*vec2(.55+1.5*climb);`,
}
const factory=(kind:Kind,level:{value:number}):MaterialFactory=>ctx=>{
  ctx.uniforms.level=level
  ctx.uniforms.hearth=hearthTime
  return {
    side:FrontSide, discard:'bool clipped(){return false;}', alpha:'cover',
    vertex:`
      in vec3 instanceColor;
      uniform float hearth;
      out vec3 ink; out float s, life, depth;
      void deform(inout vec3 p,inout vec3 n,inout vec3 tangent) {
        ink=instanceColor; life=1.;
        vec3 at=instanceMatrix[3].xyz, lift=vec3(0.);
        s=fract(sin(dot(at,vec3(12.9898,78.233,37.719)))*4375.85);
        float t=hearth;
        vec2 size=vec2(instanceMatrix[0].x,abs(instanceMatrix[1].y));
        ${rises[kind] ?? ''}
        vec3 c=(modelViewMatrix*vec4(at+lift,1.)).xyz;
        float d=length(c);
        ${kind==='spark'||kind==='spore'||kind==='clot'||kind==='drop' ? 'float least=max(1.,d*.0013/size.x); size*=least; life/=least;' : ''}
        vec3 up=normalize(modelViewMatrix[1].xyz), right=normalize(cross(up,-c/d));
        ${kind==='flame' ? '' : 'up=normalize(cross(-c/d,right));'}
        depth=size.x;
        vec2 r=p.xy*size${kind==='flame' ? '+vec2(0.,.46*size.y)' : ''};
        // Turned half round, which keeps its face to the eye.
        r*=sign(instanceMatrix[1].y);
        // Hearths sit against stone. A step towards the eye keeps the sheet out of it.
        p=lift+transpose(mat3(modelViewMatrix))*(right*r.x+up*r.y-c/d*min(${kind==='halo' ? '.45*size.x' : '.2*size.x'},.35*d));
        p/=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
      }`,
    surface:`
      in vec3 ink; in float s, life, depth;
      uniform float hearth, uHazeDistance, level;
      uniform vec3 uDay;
      uniform highp sampler2D uSeen;
      ${noise}
      float cover;
      vec3 shape(vec2 q,float t) {${drawn[kind]}}
      vec3 surface() {
        vec3 c=shape(vUv,hearth);
        // Air has no edge where it meets the ground.
        float seen=texelFetch(uSeen,ivec2(gl_FragCoord.xy),0).r;
        if(seen>0.) cover*=smoothstep(0.,1.,(seen+vView.z)/(${kind==='halo' ? '.42' : kind==='smoke' ? '.4' : '.12'}*depth));
        cover=clamp(cover*exp(-length(vView)/(${kind==='halo' ? '3.' : '1.6'}*uHazeDistance)),0.,.98);
        return c;
      }`,
  }
}

export async function light(rt:SiteRuntime,sheets:Partial<Record<Kind,readonly Puff[]>>) {
  const root=new Group(),level={value:1}
  root.name='flames'
  await Promise.all(Object.entries(sheets).map(async([kind,list])=>{
    if(!list.length) return
    const mesh=new InstancedMesh(new PlaneGeometry(1,1),new MeshBasicMaterial(),list.length)
    mesh.name='flames-'+kind
    mesh.frustumCulled=false
    // Smoke lies behind its fire, halos and sparks over both.
    mesh.renderOrder=['smoke','flame','halo','clot','spark','spore','mist','drop'].indexOf(kind)+10
    for(const [i,{at,w,h,ink}] of list.entries()) {
      mesh.setMatrixAt(i,new Matrix4().makeScale(w,h,w).setPosition(...at))
      mesh.setColorAt(i,new Color(...ink))
    }
    await rt.gpu.mesh(mesh,{site:rt.site,factory:factory(kind as Kind,level)})
    root.add(mesh)
  }))
  rt.root.add(root)
  return Object.assign(root,{level,put() {
    root.removeFromParent()
    for(const m of root.children as InstancedMesh[]) { m.geometry.dispose(); (m.material as MeshBasicMaterial).dispose(); m.dispose() }
  }})
}

export const red=[2.6,.42,.05] as const, pale=[.30,.62,.95] as const, spectral=[.42,.85,.62] as const, amber=[2.1,1.05,.30] as const
const soften=(c:readonly number[],k:number)=>c.map(x=>x*k) as unknown as Puff['ink']

// An open fire of the given height: tongues, the air around it, sparks and, if large, its smoke.
export function fire(x:number,y:number,z:number,h:number,ink:Puff['ink'],seed:string,smoke=false) {
  const rng=random(seed+x+z)
  return {
    flame:Array.from({length:4},(_,i):Puff=>({at:[x+(rng()-.5)*h*.55,y-.02*h,z+(rng()-.5)*h*.55],w:h*(.42+.3*rng()),h:h*(i ? .5+.4*rng() : 1.05),ink})),
    halo:[{at:[x,y+h*.5,z],w:h*6,h:h*6,ink:soften(ink,.7)}] as Puff[],
    spark:Array.from({length:7},():Puff=>({at:[x+(rng()-.5)*h*.5,y+h*.4,z+(rng()-.5)*h*.5],w:h*.026,h:h*(1.6+1.6*rng()),ink:soften(ink,1.3)})),
    smoke:smoke ? Array.from({length:3},():Puff=>({at:[x+(rng()-.5)*h*.3,y+h*.9,z+(rng()-.5)*h*.3],w:h*1.5,h:h*1.9,ink:soften(ink,.05)})) : [],
  }
}
export function together(...sets:Partial<Record<Kind,readonly Puff[]>>[]) {
  const all:Partial<Record<Kind,Puff[]>>={}
  for(const s of sets) for(const [k,list] of Object.entries(s) as [Kind,readonly Puff[]][]) (all[k]??=[]).push(...list)
  return all
}
