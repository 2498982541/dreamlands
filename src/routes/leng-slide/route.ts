import { leg, plus } from '../path.ts'
import { passage } from '../places.ts'

export const route = passage('leng-slide','monastery','sarkomand','carried',(a,b) => [
  leg('surface',[plus(a,6,0,0),plus(a,6,-2,12),plus(a,38,-86,140),plus(b,-32,-105,-161),
    plus(b,-17,-6,-38),plus(b,-14,0,-8)],
    [[0,2],[.16,27],[.78,24],[1,2]],[0,'flute',.03],[.12,'slide',.45],[.94,'surf',.16]),
])
