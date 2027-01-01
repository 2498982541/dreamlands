import type { PassageSource, Recording } from '../core/passages.ts'
import type { SiteDef } from '../core/site.ts'
import type { FrameId, Vec3 } from '../core/frames.ts'

export interface Player {
  frame: FrameId
  zone: string
  position: Vec3
  camera: {
    eye: Vec3
    forward: Vec3
    up: Vec3
    visibleShare: (site: string, target: string, fresh?: boolean) => number
    requestSight: () => void
    occluded: (point: Vec3) => boolean
  }
  sites: readonly SiteDef[]
  route?: { id: string; fraction: number }
  // Set with route: which leg the journey is on, and how far along it.
  passage?: { leg: number; along: number }
  bright: number
  nightfall: number
  motion?: { ground:string; mode:string; speed:number; time:number; stride:number; wind:number; black:boolean; airborne:boolean }
}
export type Passage = PassageSource & Recording
// Its own sound is ambience/places/<id>. With wind, that sound falls silent when the wind does.
export type Region = { family: string; theme: Theme; sounds: string[]; wind?: true }
export interface Clip {
  audio:string
  seconds:number
  bytes:number
  origin:string
  regions:string[]
}
// How a recording of content/ambience/scenes.txt is cut: takes in slots of equal length, or one loop.
export interface Cut { seconds:number; takes:number; vary:number; turn:boolean }
export interface Scene { cut:Cut; buffer?:AudioBuffer }
export interface Library {
  passages: Passage[]
  clips: Clip[]
  regions: Record<string,Region>
  scenes: Record<string,Cut>
}
export const stems = ['bed','melody','rhythm'] as const
// Trim in dB towards -24 LUFS.
export const themes = {
  celephais: -4, sentinels: 2, enchanted_wood: 0, ulthar_skai: 0, black_ports: 0, thran_oukranos: 0,
  lost_cities: 0, north: 0, underworld: 0, kadath_void: 0, sunset_city: 0,
}
export type Theme = keyof typeof themes
