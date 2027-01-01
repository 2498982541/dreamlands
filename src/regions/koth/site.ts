import { below, ember, tower } from '../pnath/plan.ts'

export const site=below('koth',tower,223,'tower-basalt',ember,[
  {name:'sign',eye:[-8,2.23,41],target:[0,13.9,14],fov:63},
  {name:'steps',eye:[.4,2.2,9],target:[-2.1,5.6,-5],fov:62},
  {name:'knot',eye:[4,7,26],target:[0,16,16],fov:46},
],590)
site.matter={'':['cyclopean',1.6],'giant-stair':['basaltPaving',1.8],'giant-treads':['basaltPaving',1.8],'sign-of-koth':'granite','broken-stone-':'granite','stair-scree-':'granite','hearth-':'granite','arch-ribs':['cyclopean',.7]}
site.climate={damp:.4,moss:.1,dust:.5,soot:.8}
site.must=[
  {evidence:'geometry',name:'sign-of-koth',text:'The knotted sign in high relief over the door'},
  {evidence:'geometry',name:'giant-stair',text:'Yard-high steps for giants'},
  {evidence:'geometry',name:'rubble-ramp',text:'A worn way beside the giant treads'},
]
