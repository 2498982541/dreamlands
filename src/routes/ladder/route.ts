import { brink, foot } from '../../regions/pnath/plan.ts'
import { leg, plus, type Places } from '../path.ts'
import { passage } from '../places.ts'

// The bearings of the map pins differ. Unfold two equal pitches of rope
// in total darkness, with 320 rungs to the join on each side.
const climb=passage('ladder','pnath','ghoul-crag','walk',(a,b)=>[
  leg('underworld',[plus(a,0,0,foot+.48),plus(a,0,115.2,foot+.44)],
    [[0,1.2],[.04,2.6]],[.07,'meeping',.24]),
  leg('underworld',[plus(b,0,-115.2,brink+3.04),plus(b,0,-2,brink+3),
    plus(b,0,.06,brink+2.63),plus(b,0,.05,brink+1.41),plus(b,0,.03,brink-2.7)],
    [[0,2.6],[.95,2.6],[.98,1.4]],[.86,'meeping',.1]),
],true)

// The coarse heightfield spans the cliff edge. Only the shelf and the
// bone floor give the actual bearing heights at the ends of the rope.
export const route={...climb,fit:(find:Places)=>climb.fit(find)}
