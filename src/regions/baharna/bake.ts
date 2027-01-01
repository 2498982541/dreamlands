import type { Bake } from '../../core/site.ts'
import { half, pose, repeat, show, skyline, Stone } from '../_kit-baharna/stone.ts'
import { zebra } from '../_kit-baharna/zebra.ts'
import { bridges, rows, Town } from './blocks.ts'
import { details } from './detail.ts'
import { lights } from './light.ts'
import { level, quay } from './plan.ts'
import { garden, tavern, terraces } from './terraces.ts'
import { harbour, tunnel } from './waterfront.ts'

export const inputs=['src/regions/_kit-baharna/*.ts','src/regions/_kit-basalt/carving.ts','src/flora/*.ts',
  'build/models/zebra.glb','src/terrain/decks.ts']
export const bake:Bake=async ctx=>{
  const t=new Town()
  const upper=new Stone(), below=new Stone(), inn=new Stone()
  const thon=new Stone(), canal=new Stone(), water=new Stone()
  terraces(t)
  bridges(t,upper)
  for(let i=0;i<6;i++) rows(t,i<3?below:upper,i)
  tavern(t,inn)
  garden(t,upper)
  tunnel(t,canal,water)
  harbour(t,thon,water)
  show(ctx,'stair-street',t.ground,[0,level(3),0])
  show(ctx,'distant',t.distant)
  show(ctx,'houses',below)
  show(ctx,'bridges',upper)
  show(ctx,'tavern',inn)
  show(ctx,'granite-gates',canal)
  show(ctx,'thon',thon)
  show(ctx,'thal',t.arch)
  show(ctx,'still-water',water)
  details(t,ctx)
  lights(ctx,t)
  repeat(ctx,'grazing',await zebra('grass'),[
    pose(-112,quay+.072,128,-half),pose(-116,quay+.072,138,2.2),
  ])
  ctx.collider('terraces',t.body.geometry())
  skyline(ctx,t.far)
  console.log(t.glass.length,'windows',t.lamps.length,'lamps',t.body.xyz.length/9,'collider triangles')
}
