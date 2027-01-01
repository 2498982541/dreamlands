import { below, cold, peaks } from '../pnath/plan.ts'

export const site=below('thok',peaks,1210,'granite-pinnacles',cold,[
  {name:'grey-pinnacles',eye:[574,427,1330],target:[-520,-398,0],fov:48,
    reveal:{target:'granite-pinnacles',minShare:.012}},
  {name:'pits',eye:[-300,-1087,720],target:[-950,-980,0],fov:61},
],4700)
site.must=[
  {evidence:'view',view:'grey-pinnacles',text:'The first thin lines of Thok in the death-fire'},
  {evidence:'geometry',name:'death-fire',text:'Phosphorescence clings to the upper ridges'},
]
