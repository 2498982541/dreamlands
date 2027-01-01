import { seat } from '../../creatures/shantak/clip.ts'
import { perch } from '../../regions/kadath/plan.ts'
import { leg, plus } from '../path.ts'
import { passage } from '../places.ts'

export const route = passage('kadath','kadath','outer-void','flying',(a,b) => [
  leg('surface',[plus(a,perch[0],perch[1]+seat,perch[2]),plus(a,-14,perch[1]+66,-520),plus(a,120,1300,-1700),plus(a,240,4400,-2500)],
    [[0,5],[.04,55]],[0,'three-horns',.17],[.54,'glass-call',.39]),
  leg('void',[plus(b,0,-3420,2560),plus(b,0,-1900,2170),plus(b,0,-45,520),plus(b,0,seat,0)],
    [[0,55],[.96,55],[1,8]],[.15,'star-crown',.26],[.74,'drums',.13]),
])
