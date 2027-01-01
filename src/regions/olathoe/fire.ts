import { InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, type DataTexture } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { plain } from '../../render/material.ts'
import { release } from '../../travel/shapes.ts'

const path=`
  uniform float march;
  out float flicker;
  vec3 road(vec2 seed){
    float d=154.+mod(seed.x-154.-march*.53,360.);
    float x=-33.+smoothstep(120.,220.,d)*(24.*sin(d*.035)+9.*sin(d*.061)-.22*(d-176.));
    x=mix(x,-368.,smoothstep(463.,705.,d));
    float h=92.*smoothstep(119.,429.,d)-154.*clamp((d-425.)/290.,0.,1.);
    flicker=(.84+.14*sin(march*6.+d)+.19*cos(march*11.+seed.x))*smoothstep(154.,173.,d)*(1.-smoothstep(488.,514.,d));
    return vec3(x+seed.y,h,-d);
  }
`

export async function torches(rt:SiteRuntime) {
  const march={value:0}
  const column=await rt.use('inutos',ctx=>{
    ctx.uniforms.march=march
    return {...plain(ctx),
      vertex:path+`
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          vec3 lane=road(uv);
          float stepTime=march*4.3+uv.x;
          p.z+=.122*sign(p.x)*(1.-smoothstep(.1,.36,p.y))*sin(stepTime);
          p.y+=.047*abs(sin(stepTime))*smoothstep(.1,.72,p.y);
          if(p.y>2.08) p.x+=sin(stepTime*3.)*(p.y-2.08)*.14;
          p*=smoothstep(.0,.22,flicker);
          p+=lane;
        }`,
      surface:`in float flicker;
        vec3 surface(){
          float flame=step(.92,vColour.r);
          return mix(vColour*vec3(.56,.47,.39),vec3(6.,2.6,.9)*flicker,flame);
        }`}
  })
  for(const m of column.children) m.frustumCulled=false
  const positions=rt.textures.get('march/0/0') as DataTexture
  const data=new Float32Array(positions.image.data!.buffer)
  const mesh=new InstancedMesh(new PlaneGeometry(1,1),new MeshBasicMaterial(),data.length/4)
  for(let j=0;j<mesh.count;j++) mesh.setMatrixAt(j,new Matrix4().makeTranslation(data[4*j],data[4*j+1],0))
  mesh.frustumCulled=false
  await rt.gpu.mesh(mesh,{site:rt.site,factory:ctx=>{
    ctx.uniforms.march=march
    return {...plain(ctx),alpha:'glow',
      vertex:path+`
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          vec3 seed=instanceMatrix[3].xyz;
          vec3 centre=road(seed.xy)+vec3(.32,2.34,.27);
          float d=length((modelViewMatrix*vec4(centre,1.)).xyz);
          p=centre-seed+transpose(mat3(modelViewMatrix))*p*max(2.3,.027*d);
        }`,
      surface:`in float flicker;
        float glow;
        vec3 surface(){
          float d=length(vUv-.5);
          glow=flicker*(.74*exp(-629.*d*d)+.23*exp(-65.*d*d)+.06*exp(-16.*d*d));
          return vec3(3.4,1.41,.47);
        }`}
  }})
  column.add(mesh)
  rt.root.getObjectByName('inutos')!.add(column)
  return {march,dispose(){mesh.dispose();release(mesh);column.removeFromParent()}}
}
