import { below, city, ember, patch } from '../pnath/plan.ts'

export const site=below('gug-city',city,820,'round-towers',ember,[
  {name:'round-towers',eye:[-2,2.15,39],target:[7,10,-6],fov:63,
    reveal:{target:'round-towers',minShare:.012}},
  {name:'monoliths',eye:[-9,2.25,148],target:[0,7,62],fov:60},
  {name:'sleeper',eye:[4,2.32,-60],target:[13,2.7,-64],fov:60},
],440)
site.terrain=patch(site,[-356,-950,556,525],155,()=>0,'basalt')
site.matter={'':['cyclopean',1.35],'floor-flag':['monastery',1.15],'black-fur':'wool',claws:'bone','hearth-':'granite'}
site.climate={damp:.45,moss:.25,dust:.4,soot:.75}
site.must=[
  {evidence:'geometry',name:'lichened-slabs',text:'A forest of lichened monoliths before the streets'},
  {evidence:'geometry',name:'round-towers',text:'Circular towers with thirty-foot doors'},
  {evidence:'geometry',name:'claws',text:'One great taloned paw across a threshold'},
  {evidence:'sequence',events:['breath','silence'],text:'One sleeper falls silent at Koth'},
]
