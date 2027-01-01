import { DoubleSide, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { release } from '../../travel/shapes.ts'
import { seen } from './plan.ts'

// White-grey fur, yellow where it is old, clotted with ice below. Red is bare skin, green horn,
// blue the pit of an eye above one half and the lot of a lock below it.
export function hide(breath:{value:number}):MaterialFactory {
  return ctx=>{
    ctx.uniforms.breath=breath
    return {...plain(ctx),side:DoubleSide,
      vertex:`out vec3 body;
        uniform float breath;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          body=p;
          // It breathes, and the head swings slowly, as if it listened. The wind has the locks.
          float fore=smoothstep(1.1,2.3,p.z), lock=max(0.,flow.z-.33)*1.5;
          p.xy+=n.xy*.022*sin(breath*1.1)*smoothstep(.7,1.2,p.y)*(1.-fore);
          p.x+=.16*fore*sin(breath*.37)+.045*lock*sin(breath*3.1+p.z*2.3+color.b*31.);
          p.y+=.07*fore*sin(breath*.29+1.);
        }`,
      surface:realmGLSL+`
        in vec3 body;
        vec3 surface(){
          settle();
          vec3 g=normalize(vNormal)*(gl_FrontFacing ? 1. : -1.), N=g*mat3(viewMatrix), p=body;
          float lock=smoothstep(.33,.36,vCurvature), end=clamp((vCurvature-.35)/.6,0.,1.)*lock;
          // Strands run down the hide.
          vec2 q=vec2(p.x+.9*p.z,p.y*.16+.05*p.z);
          float strand=fleck(q*vec2(17.,9.)), fine=fleck(q*vec2(47.,17.)+strand), clot=fleck(vec2(p.x+p.z,p.y)*1.3);
          float light=.55*strand+.45*fine;
          vec3 c=mix(vec3(.27,.275,.285),vec3(.83,.85,.87),smoothstep(.18,.85,light*.7+.3*clot+.25*(vColour.b*3.-.45)*lock));
          c*=mix(vec3(1.),vec3(.88,.80,.66),smoothstep(.5,.8,clot)*.55);
          // Rime at the ends and on the back.
          float rime=smoothstep(.55,.95,end*.75+.35*fine+.25*max(0.,N.y))+.75*smoothstep(.45,.95,N.y+.5*(clot-.5)+.3*(fine-.5))*smoothstep(1.1,1.7,p.y);
          c=mix(c,vec3(.72,.76,.81),clamp(rime,0.,1.)*.8);
          float bare=smoothstep(.3,.7,vColour.r), horn=smoothstep(.3,.7,vColour.g), pit=smoothstep(.55,.8,vColour.b)*(1.-lock);
          c=mix(c,vec3(.040,.032,.034)*(.6+.8*fine),bare);
          c=mix(c,mix(vec3(.030,.025,.022),vec3(.20,.17,.13),smoothstep(.3,.8,fleck(p.xz*7.+p.y*9.))),horn);
          c=mix(c,vec3(.002,.002,.003),pit);
          float open=mix(.12,1.,vTone);
          Matter m=Matter(c*open,.5,vec3(0.,0.,1.),mix(.9,.38,max(horn,bare)),mix(.4,1.,vTone));
          vec3 n=normalize(g+.35*(1.-max(horn,bare))*(fine-.5)*normalize(vFlow));
          return aired(lightUp(m,n,g,normalize(vFlow),vec2(p.x+p.z,p.y)));
        }`}
  }
}

// Snow that the wind tears off the ground about it. Every sheet turns to the eye and ends in nothing.
export async function squall({gpu,site,root}:SiteRuntime) {
  const rng=random(site.id+' squall'), march={value:0}, thick=seen.map(()=>({value:0}))
  const sheets:InstancedMesh[]=[]
  await Promise.all(seen.map(async ({at,size},i)=>{
    const mesh=new InstancedMesh(new PlaneGeometry(1,1,1,1),new MeshBasicMaterial(),9)
    for(let k=0;k<mesh.count;k++) {
      const wide=8+9*rng(), high=k<5 ? 1.3+1.3*rng() : 3+2.6*rng()
      mesh.setMatrixAt(k,new Matrix4().makeScale(wide,high,1).setPosition(at[0]+(rng()-.5)*9,at[1]+high*.42,at[2]+(rng()-.5)*7*size))
    }
    mesh.frustumCulled=false
    await gpu.mesh(mesh,{site,factory:ctx=>{
      Object.assign(ctx.uniforms,{wind:march,thick:thick[i]})
      return {...plain(ctx),alpha:'veil',side:DoubleSide,
        vertex:`out vec3 way;
          void deform(inout vec3 p,inout vec3 n,inout vec3 t){
            vec3 at=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;
            vec2 side=normalize(vec2(at.z,-at.x));
            float wide=instanceMatrix[0].x;
            way=vec3(p.xy*2.,float(gl_InstanceID)*5.3);
            p=vec3(side.x*p.x,p.y,side.y*p.x*wide);
          }`,
        surface:`in vec3 way;
          uniform highp sampler2D uNoise;
          uniform vec3 uDirect,uAmbient;
          uniform float wind,thick;
          float veil;
          vec3 surface(){
            vec2 q=vec2(way.x*3.-wind*2.6+way.z,way.y*1.6+.5*way.x+way.z);
            vec4 a=texture(uNoise,q/128.), b=texture(uNoise,(q*vec2(1.9,3.1)-vec2(wind*1.7,0.)+1.8*a.rg)/128.), c=texture(uNoise,(q*vec2(5.,9.)-vec2(wind*4.,0.)+2.*b.rg)/128.);
            float torn=.46*a.g+.32*b.r+.22*c.b;
            float body=smoothstep(1.,.25,abs(way.x)+.35*(torn-.5))*smoothstep(1.,-.2,way.y+.7*(torn-.5))*smoothstep(-1.,-.8,way.y);
            veil=clamp(thick*1.5,0.,.95)*body*smoothstep(.30,.70,torn+.18*thick)*smoothstep(2.5,9.,length(vView));
            return vec3(.74,.78,.84)*(uAmbient*.75+uDirect*(.42+.3*b.g));
          }`}
    }})
    root.add(mesh)
    sheets.push(mesh)
  }))
  return {thick,march,dispose(){ for(const m of sheets) { m.dispose(); release(m) } }}
}
