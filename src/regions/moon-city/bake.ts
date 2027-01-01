import { Vector3, type Matrix4 } from 'three'
import type { Bake } from '../../core/site.ts'
import { arch, city, port, solid } from './city.ts'
import { circle, Form, instances, pose, surface, unique } from './form.ts'
import { beast, bearer, embers, procession, torch } from './pipers.ts'

export const inputs=['src/regions/_kit-basalt/*.ts','content/materials.json']

export const bake:Bake=async ctx=>{
  const {walls,horizon,body,portals,count}=city()
  const {floor,quay}=port(body)
  unique(ctx,'towers',walls)
  unique(ctx,'paving',floor)
  unique(ctx,'quay',quay)
  ctx.silhouette(surface(horizon.geometry(),'distant-port'))
  for(const [k,matrices] of portals.entries()) {
    const frame=new Form()
    arch(frame,k===1)
    instances(ctx,k?'vault':'door',[frame.geometry()],matrices)
  }
  const {torches,bearers,beasts,lamps}=procession()
  function volume(m:Matrix4,profile:number[][]) {
    solid(body,profile.map(([y,w,d])=>circle(8,a=>new Vector3(w*Math.sin(a),y,d*Math.cos(a)).applyMatrix4(m).toArray())))
  }
  for(const m of beasts) volume(m,[[0,1.41,1.69],[1.51,1.52,1.95],[2.36,.87,1.04]])
  for(const m of bearers) volume(m,[[0,.28,.28],[1.82,.19,.19]])
  for(const m of torches) volume(m,[[0,.19,.19],[2.4,.12,.12]])
  ctx.collider('city',body.geometry())
  instances(ctx,'beast',[beast(true),beast(false)],beasts)
  instances(ctx,'bearers',[bearer()],bearers)
  instances(ctx,'torches',[torch(false),torch(true)],torches)
  ctx.texture('light',480,480,embers(lamps))

  const cargo=new Form()
  for(const [x,z,h] of [[0,0,.92],[.94,.06,1.14],[.32,.02,1.71]]) {
    cargo.block('timber',.84,x,h-.91,z,.9,.9,1.02)
    for(const u of [-.32,.32]) cargo.block('iron',.53,x+u,h-.93,z,.114,.96,1.06,.04)
  }
  instances(ctx,'bales',[cargo.geometry()],[-54,50].flatMap(z=>[13,32,56,62].map((x,i)=>pose(x,.04,z+(i%2?3:-3),.14*i))))
  console.log('Harbour',count,'towers',walls.indices.length/3,'faces',bearers.length,'bearers',torches.length,'fires')
}
