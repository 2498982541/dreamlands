import { leg, plus } from '../path.ts'
import { passage } from '../places.ts'
import { brink } from '../../terrain/field.ts'
import { berth } from '../../regions/moon-city/plan.ts'
import type { Vec3 } from '../../core/frames.ts'

export const route = passage('black-galley','dylath-leen','moon-city','aboard',(a,b,find,terrain) => {
  let ridge = b[1]
  if (terrain) for (let dx=590; dx<=920; dx+=4)
    ridge = Math.max(ridge,terrain.sample('moon',b[0]+dx,b[2]).height)
  const height = ridge-b[1]
  const [x,,z] = find('basalt-pillars')
  const lip: Vec3 = [brink(z),2,z]
  // The faster keel describes a shallower parabola than the water leaving the lip.
  const plunge = [lip,plus(lip,-1,0,0),...[12,26,43,72,108].map(d=>plus(lip,-d,-4.905*(d/42)**2,0)),
    plus(lip,-162,-79,0),plus(lip,-232,-172,0),plus(lip,-310,-294,0),plus(lip,-433,-483,0)]
  return [
    leg('surface',[plus(a,0,2,0),[-820,2,5430],[-1120,2,9200],[-1239,2,9900],[-1287,2,9948],[-1900,2,10150],
      [-3690,2,10670],[-10240,2,10450],[-14900,2,8440],[x+875,2,z+4],[x+394,2,z-65],[x,2,z],
      [x-349,2,z-15],[x-711,2,z+60],[x-1060,2,z-14],[x-1350,2,z+28],plus(lip,214,0,0),plus(lip,80,0,0),lip],
      [[0,2],[.003,20],[.035,20],[.065,40],[.79,40],[.84,20],[.86,20],[.927,26],[.98,35],[1,42]],[0,'sail',.07],[.74,'thunder',.23],[.896,'singing',.31]),
    leg('surface',plunge,[[0,42],[.27,49],[1,54]],[0,'breaker',.62],[.25,'silence',0]),
    leg('void',[[2200,2000,0],[1990,1720,0],[1480,800,0],[0,174,0],[-3100,120,0],[-3640,45,0]],
      [[0,54],[.32,55],[1,36]],[0,'ether',0],[.82,'lunar-rim',.23]),
    leg('moon',[plus(b,960,height+82,0),plus(b,832,height+53,8),plus(b,708,height+17,39),plus(b,641,31,64),
      plus(b,549,-7,99),plus(b,504,-10.76,107),plus(b,465,-10.46,111),plus(b,414,-10.55,99),
      plus(b,347,-10.5,43),plus(b,278,-10.67,-27),plus(b,215,-10.55,-66),plus(b,171,-10.64,-61),
      // She stays on the water and comes round to lie along the quay, in the basin before it.
      plus(b,133,-10.7,-45),plus(b,86,-10.7,-40),plus(b,52,-10.7,-36),plus(b,30,-10.74,-30),
      plus(b,20.5,-10.76,-19),plus(b,berth[0],berth[1],-6),plus(b,...berth)],
      [[0,36],[.7,20],[.95,11],[1,2]],[.435,'oil-swell',.05]),
  ]
},false,['basalt-pillars','outer-void'])
