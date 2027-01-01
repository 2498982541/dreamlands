import { terrace } from '../../terrain/decks.ts'
import { seat } from '../../creatures/shantak/clip.ts'
import { leg, plus } from '../path.ts'
import { passage } from '../places.ts'

export const route = passage('leap','outer-void','sunset-city','carried',a => [
  leg('void',[plus(a,0,seat,0),plus(a,0,seat+1.4,-9),plus(a,0,-98,-53),plus(a,0,-900,-190)],
    [[0,4],[.21,52]],[0,'leap',.52]),
  leg('sunset',[plus(terrace,0,1050,320),plus(terrace,0,92,115),plus(terrace,0,4,28),terrace],
    [[0,52],[.85,32],[1,2]],[.49,'evening',.12]),
])
