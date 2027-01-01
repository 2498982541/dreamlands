import { leg, plus } from '../path.ts'
import { passage } from '../places.ts'

export const route = passage('leng-well','monastery','zin','carried',(a,b) => [
  leg('surface',[plus(a,-6,0,0),plus(a,-6,-3,-3),plus(a,-6,-177,-15)],
    [[0,2],[.45,28],[1,42]],[0,'ivory-flute',.18],[.08,'echo',.47]),
  leg('underworld',[plus(b,0,695,176),plus(b,0,232,142),plus(b,0,15,28),b],
    [[0,42],[.75,49],[1,4]],[.7,'ghasts',.29]),
])
