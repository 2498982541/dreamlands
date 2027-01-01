import { avenue, roads } from '../../regions/gug-city/avenue.ts'
import { leg, plus } from '../path.ts'
import { passage } from '../places.ts'

export const route = passage('koth','gug-city','enchanted-wood','walk',(a,b,find) => {
  const tower = find('koth')
  // Veer towards the sleeping hand on the second threshold.
  const street=roads.slice(1,-1).map(z=>plus(a,z===-64?3.9:avenue(z),.055,z))
  return [
    leg('underworld',[a,...street,plus(tower,0,.055,41),plus(tower,0,.055,14),
      plus(tower,0,.055,8),plus(tower,0,1.55,6),plus(tower,0,6.05,0),
      plus(tower,0,33.05,-36),plus(tower,0,500,-485)],
      [[0,3.2],[.49,3.2],[.51,2.3]],[0,'gug-breath',.02],[.5,'koth-door',.1]),
    leg('surface',[plus(b,0,-60,72),plus(b,0,-4,16),plus(b,0,0,9),b],
      [[0,2.3],[1,3.2]],[.8,'iron-ring',.16]),
  ]
},false,['koth'])
