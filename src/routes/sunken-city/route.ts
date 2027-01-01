import { leg, plus } from '../path.ts'
import { passage } from '../places.ts'

export const route = passage('sunken-city','sunken-city','sunken-city','dive',(a,b,_,terrain) => {
  const floor = terrain ? terrain.sample('surface',b[0],b[2]-48).height : b[1]
  const depth = a[1]-floor
  // Round the ship's flank, then face the temple across the two landing stones.
  return [
    leg('surface',[plus(a,0,2,0),plus(a,6,-depth*.22,-4),plus(a,11,-depth*.52,-24),
      plus(a,9,-depth*.86,-44),plus(a,0,-depth,-48)],
      [[0,2],[.18,4.35],[.83,4.15],[1,2]],[0,'plunge',.08],[.57,'dolphins',.17]),
  ]
},true)
