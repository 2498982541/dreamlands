import { brink, smooth } from '../terrain/field.ts'
import type { Theme } from './types.ts'

// A passage under way is scored by where the journey is, not by the last town it passes. For each
// route, each of its legs: from which share of the leg which theme plays.
type Leg=readonly (readonly [from:number,theme:Theme])[]
const all=(theme:Theme):Leg=>[[0,theme]]
export const journeys:Record<string,readonly Leg[]>={
  // Black ports, the lost cities down to the pillars and over the edge, the void, the moon.
  'black-galley':[[[0,'black_ports'],[.3,'lost_cities']],all('lost_cities'),[[0,'kadath_void'],[.82,'underworld']],all('underworld')],
  'celephais-serannian':[all('celephais'),all('celephais')],
  cats:[all('underworld'),all('kadath_void'),all('black_ports')],
  kadath:[all('kadath_void'),all('kadath_void')],
  leap:[all('kadath_void'),all('sunset_city')],
  'night-gaunts':[all('sentinels'),all('underworld')],
  'leng-slide':[all('north')],
  'leng-well':[all('north'),all('underworld')],
  'sunken-city':[all('black_ports')],
  sarkomand:[all('north'),all('underworld')],
  koth:[all('underworld'),all('enchanted_wood')],
  ladder:[all('underworld'),all('underworld')],
}
export const underWay=(route:string,leg:number,along:number)=>journeys[route][leg].findLast(([from])=>along>=from)![1]

// Within three kilometres of the edge of the world, whatever town happens to be nearest.
export const edge=(x:number,z:number)=>x-brink(z)<3000

// Night beyond the crest takes all sound with it, but not from a passage under way nor inside the castle.
export const silence=(nightfall:number,underway:boolean,fromKadath:number)=>
  underway ? 0 : nightfall*smooth((fromKadath-700)/500)
