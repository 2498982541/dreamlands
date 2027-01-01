import data from '../../content/story/chapters.json' with { type:'json' }
import type { FrameId, Vec3 } from '../core/frames.ts'

export type End =
  | { on:'arrival'|'departure'; of:string }
  | { on:'board'; of:string }
  | { on:'metres'; of:string; at:number }
  | { on:'gone' }

export interface Chapter {
  id:string
  place:string
  frame:FrameId
  // Where the traveller stands and what they look at, in frame metres.
  at:Vec3
  look:Vec3
  pitch?:number
  hour:number
  day?:number
  vehicle?:string
  // A mount left beside the traveller: where it stands and how it heads.
  mount?:{ id:string; at:Vec3; yaw:number }
  // A passage taken up this many seconds after casting off.
  passage?:{ route:string; seconds:number }
  // Passages told again however often the chapter is played.
  narration:string[]
  // Besides the key, what leads on.
  end?:End
  title:[zh:string,en:string]
  line:[zh:string,en:string]
  hint:[zh:string,en:string]
}

export const chapters=data as unknown as Chapter[]
