import { live, light } from '../_kit-rim/live.ts'
import { markets, berth } from './site.ts'

export const attach=live([
  ...markets.map(([x,y,z])=>({kind:'merchant',action:'stand',path:[[x,y,z-1.14]]} as const)),
  {kind:'sailor',action:'stand',path:[[-11,-110.85,berth-15.47]],yaw:-1.9},
  {kind:'gull',action:'glide',count:4,path:[[-14,-94,berth+1],[27,-88,berth+15],[52,-93,berth-19],[-35,-86,berth-29]]},
  {kind:'yak',action:'stand',path:[[-7,0,20]],yaw:1.37},
],rt=>light(rt,'wharf-lamps'))
