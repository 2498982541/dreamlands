import type { BakeContext } from '../../core/site.ts'
import { Onyx, gold, glass, light, ivory, ink, range, sides, pose, emit, tau } from '../_kit-onyx/carving.ts'
import { count, files } from './ritual.ts'

export function priests(ctx:BakeContext) {
  const body=new Onyx(1),leg=new Onyx(),stain=new Onyx()
  body.turn(ink,0,0,[[.26,.364],[.32,.386],[.64,.309],[.974,.284],[1.16,.226],[1.354,.312],[1.482,.256],[1.54,.169]],9)
  body.turn(glass,0,-.034,[[1.32,.294],[1.424,.326],[1.57,.191],[1.79,.175],[1.932,.018]],10)
  body.oval(ivory,0,1.636,.093,.129,.152,.094,8)
  body.ring(gold,0,.314,0,.393,.054,12)
  body.ring(gold,0,1.061,0,.272,.061,12)
  body.lotus(0,.459,.347,.221)
  for(const s of sides) {
    body.oval(glass,.056*s,1.679,.181,.048,.023,.019,5)
    body.rod(ink,[s*.248,1.391,0],[s*.268,1.213,.387],.142,.116,7)
    body.rod(glass,[s*.268,1.213,.347],[s*.161,1.235,.659],.102,.081,7)
    body.oval(gold,s*.167,1.232,.68,.079,.064,.142,6)
  }
  body.turn(gold,0,.747,[[1.136,.173],[1.189,.197],[1.246,.116],[1.308,.292],[1.458,.367],[1.496,.38],[1.46,.323],[1.381,0]],14)
  body.ring(light,0,1.411,.747,.383,.061,14)
  leg.turn(glass,0,0,[[-.885,.074],[-.792,.119],[-.713,.097],[-.26,.126],[.042,.132]],7)
  leg.oval(ink,0,-.847,.076,.102,.084,.21,6)
  const poses=range(files.length*count,()=>pose(0,0,0))
  for(const [name,m,n] of [['masked-priest',body,1],['stiff-gait',leg,2]] as const) {
    const geometry=m.geometry()
    ctx.mesh({name,position:[0,0,0],geometry,coarse:[geometry,geometry,geometry],ink:0,tone:1},{repeated:true})
    ctx.place(name,n===1?poses:[...poses,...poses])
  }
  for(let i=0;i<13;i++) {
    const a=tau*i/13,r=i?.031+.076*stain.rand():.254
    stain.oval(i===0?glass:0x340e26,i?.28*Math.sin(a):0,.016,i?.353*Math.cos(a):0,r,.018,r*1.42,8)
  }
  emit(ctx,'stain',stain,[-3.85,.009,-6])
}
