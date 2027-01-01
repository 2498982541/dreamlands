import { leg, plus } from '../path.ts'
import { passage } from '../places.ts'

export const route = passage('cats','moon-city','dylath-leen','carried',(a,b) => [
  // Clear the quay before the long camera arm swings down behind the climb.
  leg('moon',[a,plus(a,0,2,-9),plus(a,0,68,-51),plus(a,0,546,-316)],
    [[0,3],[.04,22],[1,48]],[0,'purr',.08],[.02,'leap',.35]),
  leg('void',[[0,-846,2000],[0,90,1450],[0,580,0],[0,0,-1360],[0,-1050,-2000]],
    [[0,48],[.3,55],[1,52]],[.38,'earthrise',.03]),
  leg('surface',[plus(b,-12,880,-580),plus(b,-12,60,-72),plus(b,-12,4,-17),plus(b,-12,0,-7),plus(b,-12,0,0)],
    [[0,52],[.86,32],[.98,7],[1,2]],[.83,'rooftops',.34],[.99,'inn',.02]),
])
