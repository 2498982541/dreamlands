import { localToFrame } from '../../core/coordinates.ts'
import type { SiteDef } from '../../core/site.ts'
import { site as town } from '../ulthar/site.ts'
import { middle } from './land.ts'

export const site:SiteDef={
  ...town, id:'ulthar-farms', origin:localToFrame(town,middle), radius:142, terrain:undefined, owns:{}, must:[],
  anchors:{ mill:{position:[-23,0,-14]}, river:{position:[16,-4,56]} },
  views:[{ name:'farms', eye:[-104,4,42], target:[10,2,0], fov:55 }],
}
