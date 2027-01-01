import type { FrameId, Pose } from './frames.ts'
import type { Choice, Profile } from './quality.ts'

export interface Settings {
  hints?: boolean
  language: 'zh' | 'en'
  narration: { voice: boolean; text: boolean; automatic: boolean }
  travel: { free: boolean; arm?: number; shipArm?: number }
  quality: Choice
  controls?: { master: number; speech: number; music: number; ambience: number; speed: number; invert: boolean }
}

// Version 3 distinguishes an explicit High setting from the original default.
// Version 4: earlier ones took an 8 GB laptop card for a smaller one and kept that ceiling.
const version = 4

export interface SaveState {
  version: number
  frame: FrameId
  pose: Pose
  travel?: import('../travel/simulation.ts').TravelSave
  hours: number
  savedAt?: number
  place?: string
  visited: Set<string>
  scenes: Set<number>
  heard: Set<string>
  cooldown?: number
  // The chapter of the story this dream stands in.
  chapter?: string
  ice?: boolean
  graphics?: Profile
  settings: Settings
}

export function newGame(frame: FrameId, pose: Pose): SaveState {
  return {
    version, frame, pose, hours: 8, visited: new Set(), scenes: new Set(), heard: new Set(),
    settings: {
      hints: true, language: 'zh', narration: { voice: true, text: true, automatic: true },
      travel: { free: false }, quality: 'auto',
    },
  }
}

export const slots=Array.from({length:8},(_,i)=>i)
export function activeSlot() {
  return Number(localStorage.getItem('dreamlands-slot')??0)
}
// The story mode has a dream of its own. Which of the two this page holds is settled when it loads,
// so that nothing written on the way out can land in the other.
export const telling=!!globalThis.sessionStorage?.getItem('dreamlands-story')
// Slot zero keeps both original keys in place.
export function slotKey(slot?:number,base='dreamlands') {
  if(slot===undefined && telling) return base+'-story'
  slot??=activeSlot()
  return slot ? base+'-'+(slot+1) : base
}

export function erase(slot:number) {
  localStorage.removeItem(slotKey(slot))
  localStorage.removeItem(slotKey(slot,'dreamlands-chart'))
}

// A dream begun in an empty slot keeps the player's language, volume and picture.
export function fresh(state:SaveState) {
  const settings=sessionStorage.getItem('dreamlands-settings')
  if(settings) state.settings=JSON.parse(settings)
  return state
}

// pagehide also takes a snapshot. Never write the outgoing game into the incoming slot.
export let writing=true
function reopen() {
  writing=false
  location.reload()
}
export function selectSlot(slot:number,play:boolean,settings:Settings) {
  localStorage.setItem('dreamlands-slot',String(slot))
  sessionStorage.setItem('dreamlands-settings',JSON.stringify(settings))
  if(play) sessionStorage.setItem('dreamlands-play','1')
  reopen()
}

// The story takes the language, volume and picture of the dream it was entered from.
export function tell(handover:{settings:Settings;graphics?:Profile;restart:boolean}) {
  sessionStorage.setItem('dreamlands-story','1')
  sessionStorage.setItem('dreamlands-handover',JSON.stringify(handover))
  sessionStorage.setItem('dreamlands-play','1')
  reopen()
}
export function handover():Parameters<typeof tell>[0]|undefined {
  const data=sessionStorage.getItem('dreamlands-handover')
  sessionStorage.removeItem('dreamlands-handover')
  return data ? JSON.parse(data) : undefined
}
export function leaveStory() {
  sessionStorage.removeItem('dreamlands-story')
}
export function toTitle() {
  leaveStory()
  reopen()
}

// A save that cannot be read starts a new dream, and the title says so.
export let damaged = false
export function save(state: SaveState) {
  if(!writing) return
  state.savedAt=Date.now()
  localStorage.setItem(slotKey(), JSON.stringify(state, (_, value) => value instanceof Set ? [...value] : value))
}

export function load(slot?:number): SaveState | null {
  const data = localStorage.getItem(slotKey(slot))
  if (data === null) return null
  let state: SaveState
  try {
    state = JSON.parse(data, (name, value) =>
      ['visited', 'scenes', 'heard'].includes(name) ? new Set(value) : value)
    // What parses but lacks these is not a save either.
    if (!state.pose?.position || !state.settings?.travel) throw new TypeError('Damaged save')
  } catch (error) {
    if (!(error instanceof SyntaxError || error instanceof TypeError)) throw error
    console.warn(error)
    if(slot===undefined || slot===activeSlot()) damaged = true
    return null
  }
  if (state.version < 3) state.settings.quality = 'auto'
  if (state.version < 4) state.graphics = undefined
  // An earlier package saved its ships and mounts differently: they go home, the traveller stays where they stood.
  if (state.version < 2) state.travel = undefined
  state.version = version
  return state
}
