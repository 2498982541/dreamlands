import { frameToMap } from '../core/coordinates.ts'
import type { FrameId, Vec3 } from '../core/frames.ts'
import world from '../../docs/world/locations.json'
import en from '../../content/ui/en.json'
import zh from '../../content/ui/zh.json'

export const words = { en, zh }
export type Language = keyof typeof words
export type Sheet = FrameId | 'clouds' | 'seabed'
export type Point = readonly [number,number]
export interface ChartData {
  land: readonly Point[][]
  rivers: readonly Point[][]
  ridges: readonly Point[][]
  woods: readonly Point[]
  rim?: Point[]
}
export const places = new Map(world.locations.map(l => [l.id, l]))
export type Place = typeof world.locations[number]

export function sheetOf(l: Place): Sheet {
  if (l.id === 'serannian') return 'clouds'
  if (l.id === 'sunken-city') return 'seabed'
  return l.id === 'sunset-city' ? 'sunset' : l.layer as Sheet
}

export function mapPoint(sheet: Sheet, position: Vec3): Point {
  if (sheet === 'surface' || sheet === 'clouds' || sheet === 'seabed') return frameToMap('surface', position)
  if (sheet === 'underworld') return frameToMap(sheet,position)
  return [.5+position[0]/32000,.5+position[2]/23008]
}

const woods: Point[] = [[.479,.618],[.446,.74],[.453,.586],[.467,.55],[.569,.59],[.354,.682],[.322,.614],[.63,.545]]

export const below: ChartData = {
  land: [[[.12,.03],[.38,0],[.552,.082],[.663,.253],[.596,.477],[.7,.693],[.57,.89],[.286,.953],[.094,.85],[.031,.481],[.08,.313],[.199,.18]]],
  rivers: [[[.225,.223],[.305,.26],[.319,.45],[.222,.63],[.288,.723],[.19,.923]]],
  ridges: [[[.075,.311],[.113,.398],[.212,.47],[.36,.488],[.453,.388],[.494,.287],[.604,.195]],[[.371,.821],[.479,.768],[.522,.573],[.563,.67],[.63,.797]]],
  woods: [[.278,.882],[.295,.866],[.226,.772]],
}

interface Line {line:number[]; name:string}
export function chartData(shore:{land:Record<string,number[]>},relief:{ridges:Line[];nightfall:number[]},
  water:{rivers:Line[];lakes:{ring:number[]}[]}):ChartData {
  function points(values:number[],stride:number) {
    const line:Point[]=[]
    for(let i=0;i<values.length;i+=stride) line.push([values[i]/2000,values[i+1]/1438])
    return line
  }
  return {
    land:Object.values(shore.land).map(r=>points(r,2)),
    rivers:[...water.rivers.map(r=>points(r.line,3)),...water.lakes.map(l=>points([...l.ring,...l.ring.slice(0,2)],2))],
    ridges:relief.ridges.map(r=>points(r.line,3)),
    rim:points(relief.nightfall,3),
    woods,
  }
}

export function crest(rim:Point[],u:number) {
  for(let i=1;i<rim.length;i++) {
    const [a,b]=rim[i-1], [x,y]=rim[i]
    if(u<=x) return b+(y-b)*Math.max(0,(u-a)/(x-a))
  }
  return rim.at(-1)![1]
}
