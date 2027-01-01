import { live } from '../_kit-west/live.ts'
import { ember, night } from '../_kit-west/night/index.ts'

export const attach=live([],async rt=>{
  const field=rt.root.getObjectByName('steps')!
  // One great fire in the middle of the empty floor. The drums stand round it as if they waited.
  const dark=night(rt,{lamps:[{at:[0,1.5,0],as:'fire',ink:ember,foot:0,size:2.6,power:16,reach:62}]})
  const off=rt.events.on('tick',({clock})=>{
    field.visible=clock.hour>=5.5 && clock.hour<12
    field.rotation.y=Math.floor(clock.hours/24)*2.39
  })
  return ()=>{dark();off()}
})
