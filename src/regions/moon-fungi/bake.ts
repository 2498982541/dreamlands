import { earth } from './globe.ts'
import type { Bake } from '../../core/site.ts'
import { Body } from '../_kit-basalt/carving.ts'
import { circle, instances, surface, unique } from '../moon-city/form.ts'
import { solid } from '../moon-city/city.ts'
import { army, cat } from './cats.ts'
import { huts, temples } from './village.ts'
import { mushroom, rubble, scatter, tree } from './garden.ts'

export const inputs=['src/regions/moon-city/*.ts','src/regions/_kit-basalt/*.ts','content/materials.json','build/models/cat.glb']
export const crops=['white-field','trumpets','cowls']
export const bake:Bake=async ctx=>{
  const body=new Body()
  const {homes,buildings,door,doors,skyline}=huts(body)
  unique(ctx,'huts',buildings)
  instances(ctx,'hut-door',[door],doors)
  unique(ctx,'dead-temples',temples(body))
  const {trees,rocks,fungi}=scatter(homes)
  instances(ctx,'moon-trees',[0,1,2].map(tree),trees)
  for(const {elements:m} of trees) {
    const x=m[12],y=m[13],z=m[14],s=Math.hypot(m[0],m[2])
    solid(body,[-3,1,5].map((h,k)=>circle(7,a=>[x+s*[1.42,1.26,.77][k]*Math.sin(a),y+h*s,z+s*[1.42,1.26,.77][k]*Math.cos(a)])))
  }
  for(const [k,list] of rocks.entries()) {
    instances(ctx,'talus'+k,[0,1,2].map(l=>rubble(k,l)),list)
    for(const {elements:m} of list) {
      const x=m[12],y=m[13],z=m[14],s=Math.hypot(m[0],m[2])
      if(s<.62) continue
      solid(body,[-1,.21,.73].map((h,i)=>circle(8,a=>[x+s*[.7,.84,.55][i]*Math.sin(a),y+h*m[5],z+.72*s*Math.cos(a)])))
    }
  }
  for(const [i,crop] of fungi.entries()) instances(ctx,crops[i],[0,1,2,3].map(l=>mushroom(i,l)),crop)
  ctx.texture('earth',500,500,earth())
  const cats=army()
  instances(ctx,'cats',await cat(),cats)
  console.log(cats.length,'cats')
  ctx.collider('hills',body.geometry())
  ctx.silhouette(surface(skyline.geometry(),'hamlet'))
  console.log('Fields',homes.length,'huts',trees.length,'trees',fungi.map(c=>c.length),'caps')
}
