import type { Bake } from '../../core/site.ts'
import { bakedTerrain } from '../../../tools/world/runtime.ts'
import { Body, pose, show, skyline, Stone, type P, type Paint } from '../_kit-baharna/stone.ts'
import { zebra } from '../_kit-baharna/zebra.ts'
import { camp, prints, tether } from './camp.ts'
import { city } from './city.ts'
import { hitch, origin } from './plan.ts'
import { temple } from './temple.ts'

export const inputs=['src/regions/_kit-baharna/*.ts','src/regions/_kit-basalt/carving.ts','build/models/zebra.glb','build/world-patches.json']
export const bake:Bake=async ctx=>{
  const {sample}=bakedTerrain('build/assets/world')
  const height=(x:number,z:number)=>sample('surface',x+origin[0],z+origin[2]).height
  const body=new Body(),arch=new Stone(),m=new Stone(),stair=new Stone(),far=new Stone()
  const earth=new Stone(),ghost=new Stone(),rope=new Stone(),tracks=new Stone()
  far.box(0xbe9268,14,0,0,6,16,31)
  far.box(0xb08069,31,0,0,30,13,15)
  city(ctx,m,far,body,height)
  temple(arch,stair,body)
  camp(m,body)
  tether(ghost,true)
  tether(rope,false)
  prints(tracks,height)
  // The ink follows the same metre triangles and the same diagonal as the shore.
  const on=(x:number,z:number):P=>[x,height(x,z)+.024,z]
  const colour:Paint=[0xb58460,6]
  for(let j=-60;j<52;j++) {
    const z=j+Math.round(origin[2])-origin[2]
    for(let x=-68;x<80;x++) {
      if(x>=11 && x<47 && Math.abs(j+.5)<5) continue
      const a=on(x,z),b=on(x+1,z),c=on(x,z+1),d=on(x+1,z+1)
      if(Math.max(a[1],b[1],c[1],d[1])<-.3) continue
      earth.face(colour,[b,a,c])
      earth.face(colour,[c,d,b])
    }
  }
  show(ctx,'clay-brick',m)
  show(ctx,'shore',earth)
  show(ctx,'archway',arch,ctx.site.anchors.temple.position)
  show(ctx,'descending',stair)
  show(ctx,'webbed-prints',tracks)
  show(ctx,'rope',rope)
  show(ctx,'loose-rope',ghost)
  for(const name of ['fallen','stand'] as const) {
    const animal=await zebra(name)
    ctx.mesh({name,geometry:animal.geometry(),position:hitch,ink:0,tone:1},{repeated:true,authored:true})
    ctx.place(name,[pose(...hitch)])
  }
  ctx.collider('adobe',body.geometry())
  skyline(ctx,far)
  console.log(m.triangles,'brick triangles',body.xyz.length/9,'solid',far.triangles,'skyline')
}
