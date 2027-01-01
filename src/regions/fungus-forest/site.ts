import { below, cold, patch } from '../pnath/plan.ts'

export const site=below('fungus-forest',[-2279.688,192,2879.688],220,'milk-caps',cold,[
  {name:'canopy',eye:[.7,2.2,28],target:[0,6.8,2],fov:65},
],360)
site.terrain=patch(site,[-268,-295,268,295],122,()=>0,'silt')
