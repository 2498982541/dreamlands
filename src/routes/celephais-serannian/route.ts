import { localToFrame } from '../../core/coordinates.ts'
import { port } from '../../regions/celephais/plan.ts'
import { cloud } from '../../terrain/decks.ts'
import { leg, plus } from '../path.ts'
import { passage } from '../places.ts'

const channel = (x:number,z:number) => localToFrame(port,[x,2,z])

export const route = passage('celephais-serannian','celephais','serannian','aboard',a => {
  const lip = channel(411,338)
  // Clear the jetty before swinging the stern past the quay. The wind takes
  // the ship east of the lamp, then curls north over Aran and the valley.
  return [
    leg('surface',[plus(a,0,2,0),channel(22,66),channel(31,67),channel(42,80),channel(42,104),channel(39,131),
      channel(57,167),channel(129,199),channel(330,298),lip],
      [[0,2],[.029,10],[.13,12],[.28,27],[.64,43],[1,46]],[0,'sail',.14]),
    // Out to where sea and sky are one, far from the last roof. There she
    // leaves the water and turns back over the coast she came from.
    leg('surface',[lip,channel(529,386),[1700,2,2500],[1960,2.2,2545],[2160,6,2535],[2340,44,2440],
      [2420,330,2210],[2200,1130,1750],[1750,2400,1170],[990,4640,510],
      plus(cloud,-85,-1740,15),plus(cloud,-374,-586,319),plus(cloud,-269,-140,520),
      plus(cloud,-54,-13,342),plus(cloud,-3,-1.8,188),plus(cloud,0,-.38,131),cloud],
      [[0,46],[.044,55.8],[.965,55.8],[.986,40],[.998,14],[1,2]],
      [.104,'waves-cease',.08],[.17,'west-wind',.32],[.78,'rose-clouds',.18]),
  ]
},true)
