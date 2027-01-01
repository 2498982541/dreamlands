import { Vector3 } from 'three'
import type { Attach } from '../../core/site.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { materials, matterGLSL, type MaterialName } from '../../render/materials.ts'
import { centre, displays, distances, panel, radius, width } from './site.ts'

const vertex=`
uniform vec3 sampleOrigin;
uniform float chartScale;
void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
  vChart*=chartScale;
  if (vInk==1) p.x-=.17*sampleOrigin.x;
}`

const surface=matterGLSL+`
uniform int sampleLayer;
uniform bool sampleBlend;
uniform vec3 sampleOrigin,uSun,uDirect,uAmbient,uWorldEye;
uniform mat4 viewMatrix;
vec3 surface(){
  Matter m=matter(sampleLayer,vChart);
  if (sampleBlend) m=blend(m,matter(${materials.scree.layer},vChart),smoothstep(.45,2.9,vChart.x));
  mat3 camera=transpose(mat3(viewMatrix));
  vec3 p=camera*vView+uWorldEye-sampleOrigin;
  vec3 up=normalize(camera*vNormal),t=normalize(camera*vFlow);
  vec3 n=normalize(mat3(t,cross(up,t),up)*m.normal);
  vec3 eye=normalize(-camera*vView);
  vec3 halfDir=normalize(eye+uSun);
  vec3 toBall=vec3(${centre.join(',')})-p;
  toBall.x-=.17*sampleOrigin.x;
  float d=dot(toBall,uSun);
  float r=length(toBall-d*uSun);
  const float radius=${radius};
  float blur=.012+.045*max(d,0.);
  float shadow=vInk==1 || sampleOrigin.z<0. ? 1. :
    mix(1.,smoothstep(radius-blur,radius+blur,r),smoothstep(0.,.12,d));
  float contact=sampleOrigin.z<0. ? 1. : vInk==1 ? 1.-.48*exp(-8.*p.y) :
    1.-.78*exp(-6.*max(0.,length(toBall)-radius))-.23*exp(-10.*(p.y+p.z));
  float diffuse=max(0.,dot(n,uSun));
  float shine=max(0.,dot(n,halfDir));
  float a2=pow(m.rough,4.);
  float spec=.012*a2/pow(shine*shine*(a2-1.)+1.,2.);
  bool metal=sampleLayer==${materials.iron.layer} || sampleLayer==${materials.bronze.layer} ||
    sampleLayer==${materials.copper.layer} || (sampleLayer==${materials.inlaidOnyx.layer} && m.colour.r>.25);
  vec3 gleam=metal ? 7.*m.colour : vec3(1.);
  vec3 ambient=uAmbient*(.73+.28*n.y)*contact*m.cavity;
  vec3 direct=uDirect*shadow*(1.43*diffuse*sqrt(m.cavity));
  return m.colour*(ambient+direct)+direct*spec*gleam;
}`

export const attach:Attach=async ({root,use})=>{
  const view=Number(new URLSearchParams(location.search).get('view') ?? 0)
  const {group,distance}=displays[view]
  const board=distance>0, scale=board ? distance/distances[0] : 1
  const blend=group[2]==='path'
  const samples=await Promise.all(group.map(async (name:MaterialName,i)=>{
    const origin=board ? new Vector3(...panel) : new Vector3((i-1)*width,0,0)
    const factory:MaterialFactory=ctx=>{
      ctx.uniforms.sampleBlend={value:blend && name==='path'}
      ctx.uniforms.sampleLayer={value:materials[name].layer}
      ctx.uniforms.chartScale={value:scale}
      ctx.uniforms.sampleOrigin={value:origin}
      return {...plain(ctx),vertex,surface}
    }
    const sample=await use(board ? 'board' : 'sample',factory)
    sample.name=name
    sample.scale.setScalar(scale)
    sample.position.copy(origin)
    return sample
  }))
  root.add(...samples)
  const labels=document.createElement('div')
  labels.style.cssText='position:fixed;inset:auto 0 3%;display:flex;pointer-events:none;color:#fff7df;font:clamp(12px,1.1vw,23px) monospace'
  for (const name of group) {
    const label=document.createElement('div')
    label.style.cssText='margin:auto;background:#141410cc;padding:6px 14px'
    label.textContent=blend && name==='path' ? 'path + scree' : name+'   '+materials[name].metres+' m'+(board ? '   /   '+distance+' m' : '')
    labels.append(label)
  }
  document.body.append(labels)
  return ()=>{
    labels.remove()
    root.remove(...samples)
  }
}
