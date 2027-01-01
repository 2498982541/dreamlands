import { below, cold, patch } from '../pnath/plan.ts'

export const site=below('underground-sea',[-3870,-110,-2550.288],890,'sea-arch',cold,[
  {name:'erosion',eye:[-21,126,344],target:[0,163,-120],fov:52},
],1330)
site.matter={'':'granite'}
site.climate={damp:.9,moss:.1,dust:0,soot:.2}
site.terrain=patch(site,[-167,139,167,845],106,(_x,z)=>
  112+.43*(Math.max(0,z-341)+Math.min(0,z-309)),'basalt')
