import { cliffs } from '../_kit-rock/cliff.ts'
import { live } from '../_kit-west/live.ts'
export const attach=live([{kind:'raven',action:'glide',count:4,path:[[-23,49,1],[20,54,-20],[-34,55,-32]]}],rt=>cliffs(rt,'escarpment',2))
