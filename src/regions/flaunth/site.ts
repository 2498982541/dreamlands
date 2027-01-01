import { flank } from './plan.ts'
import { below, ember, patch } from '../pnath/plan.ts'

export const site=below('flaunth',[1349.856,1228,-2160.132],925,'lava',ember,[
  {name:'vent',eye:[-74,130,112],target:[0,59,0],fov:59},
],2600)
site.matter={'':'lava'}
site.climate={damp:0,moss:0,dust:.5,soot:.7}
site.terrain=patch(site,[-915,-915,915,915],32,flank,'basalt')
