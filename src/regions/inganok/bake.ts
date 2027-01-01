import type { Bake } from '../../core/site.ts'
import { Body, Onyx, horizon, wall, rough } from '../_kit-onyx/carving.ts'
import { Houses } from '../_kit-onyx/houses.ts'
import { street } from './street.ts'
import { inputs as kit } from '../_kit-onyx/carving.ts'
import { palace } from './garden.ts'
import { plaza } from './plaza.ts'
import { sanctuary } from './temple.ts'
import { districts } from './districts.ts'
import { pavement } from './pavement.ts'
import { priests } from './priests.ts'
export const inputs=[...kit,'src/flora/*.ts','src/regions/_kit-rock/*.ts']

export const bake:Bake=async ctx=>{
  const b=new Body(),houses=new Houses(b),far=new Onyx(3)
  street(ctx,b,houses)
  plaza(ctx,b)
  pavement(ctx)
  sanctuary(ctx,b)
  priests(ctx)
  palace(ctx,b)
  districts(ctx,b,far)
  houses.bake(ctx)
  b.bake(ctx)
  far.box(rough,0,-20,-4,221,20,252)
  far.box(rough,0,-5,-105,216,20,87)
  far.box(wall,0,-17,130,184,9,6)
  far.turn(wall,0,-102,[[12,25],[35,25],[38,7],[50,6],[62,0]],16)
  horizon(ctx,far)
}
