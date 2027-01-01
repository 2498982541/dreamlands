import { smooth } from '../../terrain/field.ts'

export interface Streets {
  z:number // the axis of the caravan street, which runs east and west
  south:number
  north:number
  fork?:(z:number)=>number // the axis of the way that leaves southwards
  land:(z:number)=>number // how the country falls off behind the last houses
  sunk?:(z:number)=>number // 1 where the slabs lie on the country itself, because caravans walk on it
}
export const half=5.8,wide=68,reach=84

export const selarn:Streets={z:0,south:51,north:-51,land:()=>0}
export const quarryFork:Streets={z:32,south:60,north:5,fork:z=>-.143*z,land:z=>-.208*Math.max(0,z-61),
  sunk:z=>smooth((z-51)/10)}
