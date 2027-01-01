import { Color, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import type { Attach, SiteRuntime } from '../../core/site.ts'
import type { Group } from '../../life/data.ts'
import { attachLife } from '../../life/index.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { release } from '../../travel/shapes.ts'

export const glowing:MaterialFactory=ctx=>({...plain(ctx),side:DoubleSide,
  surface:`uniform float uTime;
    vec3 surface(){return vColour*(3.6+.35*sin(.21*uTime+vChart.x*3.));}`})

export async function shade(rt:SiteRuntime,name:string,factory:MaterialFactory) {
  const parent=rt.root.getObjectByName(name)!
  const group=await rt.use(name,factory)
  parent.add(group)
  return ()=>group.removeFromParent()
}

// The isolated viewer has no world clipmap. Use the site's own relief there.
async function ground(rt:SiteRuntime) {
  const {site}=rt, patch=site.terrain!, d=site.radius*2
  const g=new PlaneGeometry(d,d,126,126).rotateX(-Math.PI/2)
  const p=g.attributes.position, colours=new Float32Array(p.count*3)
  const stone=new Color(0x997961), grass=new Color(0x8e9a5c), sand=new Color(0xd69858), wet=new Color(0x757655)
  for(let i=0;i<p.count;i++) {
    const s=patch.sample(p.getX(i),p.getZ(i),0)
    p.setY(i,s.height)
    const tint=s.ground==='meadow'?grass:s.ground==='sand'?sand:s.ground==='silt'?wet:stone
    tint.toArray(colours,3*i)
  }
  g.computeVertexNormals()
  g.setAttribute('tint',new Float32BufferAttribute(colours,3))
  const mesh=new Mesh(g,new MeshBasicMaterial())
  mesh.name='relief'
  await rt.gpu.mesh(mesh,{site,factory:ctx=>({...plain(ctx),
    vertex:'in vec3 tint; void deform(inout vec3 p,inout vec3 n,inout vec3 t){ vColour=tint; vChart=p.xz; }',
    surface:realmGLSL+`vec3 surface(){return impasto(normalize(vNormal),normalize(vFlow),vChart,1.,vColour,1.);}`,
  })})
  rt.root.add(mesh)
  return ()=>release(mesh)
}

type Setup=(rt:SiteRuntime)=>Promise<()=>void>
export const live=(people:Group[],setup?:Setup):Attach=>async rt=>{
  const off:(()=>void)[]=[]
  const params=new URLSearchParams(location.search)
  if(params.has('shot') || params.has('fly')) off.push(await ground(rt))
  if(people.length) off.push(await attachLife(rt,people))
  if(setup) off.push(await setup(rt))
  return ()=>off.forEach(fn=>fn())
}
