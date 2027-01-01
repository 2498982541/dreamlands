import { below, dim, patch } from '../pnath/plan.ts'

export const site=below('sterile-lake',[-4349.88,-110,3209.82],476,'salt-spines',dim,[
  {name:'bitter-salt',eye:[8,117,-206],target:[-6,126,7],fov:57},
],630)
site.matter={'':'granite','shore-':'granite','scree-':'granite'}
site.climate={damp:.8,moss:0,dust:.2,soot:.2}
site.terrain=patch(site,[-162,-656,162,-98],88,(_x,z)=>
  112+.48*(Math.max(0,-z-216)+Math.min(0,-z-196)),'silt')
