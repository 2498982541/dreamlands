import { DoubleSide, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { release } from '../../travel/shapes.ts'

export async function spindrift({site,gpu,root}:SiteRuntime,squall:boolean) {
  const rng=random(site.id+' vapours')
  const veils=new InstancedMesh(new PlaneGeometry(1,1),new MeshBasicMaterial(),squall?15:12)
  const march={value:0}
  for(let i=0;i<veils.count;i++) {
    const z=(rng()-.5)*194
    const h=squall?1.4+4*rng():11+23*rng()
    const matrix=new Matrix4().makeScale(60+95*rng(),h,1).setPosition((rng()-.5)*170,h*.26+(squall?0:12*rng()),z)
    veils.setMatrixAt(i,matrix)
  }
  veils.frustumCulled=false
  await gpu.mesh(veils,{site,factory:ctx=>{
    ctx.uniforms.wind=march
    return {...plain(ctx),alpha:'fog',side:DoubleSide,
      vertex:`out vec2 field;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          field=(instanceMatrix*vec4(p,1.)).xy+instanceMatrix[3].zz*2.;
        }`,
      surface:`in vec2 field;
        uniform highp sampler2D uNoise;
        uniform float wind;
        float fog;
        vec3 surface(){
          vec2 q=field*vec2(.093,${squall?'.72':'.14'})+vec2(wind,0.);
          vec4 a=texture(uNoise,q/128.);
          vec4 b=texture(uNoise,(2.4*q+1.31*a.rg)/128.);
          vec4 c=texture(uNoise,(q*5.3+b.ba*.81)/128.);
          float f=sin(vUv.x*3.14159)*sin(vUv.y*3.14159);
          float t=length(vView);
          fog=.63*smoothstep(.06,.67,f)*smoothstep(.26,.81,.47*a.g+.38*b.b+.15*c.r)
            *smoothstep(2.,15.,t)*(1.-smoothstep(220.,740.,t));
          return vec3(.55,.621,.74)*(.77+.23*c.b);
        }`}
  }})
  root.add(veils)
  return {veils,march,dispose(){veils.dispose();release(veils)}}
}

export async function glacier({gpu,site,root}:SiteRuntime) {
  const g=new PlaneGeometry(188,216,48,54).rotateX(-Math.PI/2)
  const p=g.attributes.position
  for(let j=0;j<p.count;j++) {
    const x=p.getX(j),z=p.getZ(j)
    const edge=Math.max(Math.abs(x)-89,Math.abs(z)-103,0)
    p.setY(j,.092+.046*Math.sin(.31*x+.07*z)-.052*edge)
  }
  g.computeVertexNormals()
  const ice=new Mesh(g,new MeshBasicMaterial())
  await gpu.mesh(ice,{site,factory:ctx=>({...plain(ctx),
    vertex:`void deform(inout vec3 p,inout vec3 n,inout vec3 t){vChart=p.xz;}`,
    surface:realmGLSL+`
      uniform highp sampler2D uNoise;
      vec3 surface(){
        vec2 q=mat2(.87,-.48,.48,.87)*vChart;
        float r=length(vView);
        vec4 strata=filteredNoise(uNoise,q*vec2(.17,.39));
        vec4 snow=filteredNoise(uNoise,q*vec2(.64,2.7)+.61*strata.rg);
        float drift=.73*strata.r+.27*snow.b;
        float fissure=q.x*.045+drift*.21+.64*strata.g;
        float width=.006+fwidth(fissure);
        float fracture=(1.-smoothstep(.0,width,abs(fract(fissure)-.5)))*bandwidth(3.*fissure);
        vec3 wash=mix(vec3(.21,.29,.37),vec3(.87,.902,.94),smoothstep(.19,.71,drift));
        wash*=1.-fracture*.61;
        vec3 n=normalize(vNormal);
        vec3 sky=vec3(.34,.406,.49)*pow(1.-abs(dot(normalize(vView),n)),4.);
        return wash*(.72+.31*snow.a)*(.7*uDirect+.83*uAmbient)+sky*smoothstep(1.,26.,r);
      }`})})
  root.add(ice)
  return ice
}
