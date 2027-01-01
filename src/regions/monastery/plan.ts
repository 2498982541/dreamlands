import type { Point } from '../leng/stone.ts'

export const ways=[
  [20,10,11,21,31,30,40,41,42,32,33,23,24,14,4],
  [10,0,1,2],[11,12,22,21],[12,13,3],[42,43,44,34,24],
]
export const cell=(k:number):Point=>[6+7.5*Math.floor(k/10),(k%10-2)*7.5]
export const gateway:Point=[21,-23]
export const hallWay:Point[]=[[6,15],[-1.5,15],[-9,15],[-9,9]]
export const paving=19
export const pages=11
