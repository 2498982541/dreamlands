import { leg, plus } from '../path.ts'
import { passage } from '../places.ts'

export const route = passage('night-gaunts','ngranek','pnath','carried',(a,b) => [
  leg('surface',[a,plus(a,0,1,-1),plus(a,1,4,-5),plus(a,4,1,-13),plus(a,4,-98,-42)],
    [[0,1.6],[.04,4],[.14,8],[1,32]],[0,'talons',.1],[.13,'wing-rush',.42]),
  leg('underworld',[[520,4800,1280],[510,3380,790],[184,1980,232],[-450,1170,150],
    [-660,-660,676],plus(b,-127,584,175),plus(b,-14,138,60),plus(b,0,39,19),b],
    [[0,32],[.064,54],[.91,54],[.98,24],[.996,13],[1,3]],
    [.17,'thok-fires',.7],[.966,'release',.95]),
],false,['thok'])
