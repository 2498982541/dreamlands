import type { SiteDef } from '../../core/site.ts'
import { night } from '../_kit-onyx/palette.ts'
import { court, crown, origin, quay, shrine, temple, terrain, yaw } from './plan.ts'

export const site: SiteDef={
  id:'inganok',scene:18,owns:{inganok:'inganok'},frame:'surface',zone:'ground',
  origin,yaw,radius:330,terrain,...night,
  anchors:{
    inganok:{position:[0,0,0],landmark:'city-gate'},
    temple:{position:[0,shrine,temple],landmark:'temple-polishedOnyx'},
    palace:{position:[95,shrine,-57],landmark:'palace-polishedOnyx'},
    'palace-garden':{position:[95,shrine,-21]},
    'temple-plaza':{position:[0,0,court]},
    caravans:{position:[100.22,shrine,-105],landmark:'caravan-gate'},
    harbour:{position:[0,quay,184],landmark:'floor-flagstones-quay'},
  },
  views:[
    {name:'high-street',eye:[.4,crown+2.1,68],target:[0,12,-77],fov:62},
    {name:'arrival',eye:[0,1.6,230],target:[0,15,-24],fov:48},
    {name:'onyx-city',eye:[-58,quay+7,296],target:[0,24,-20],fov:52,reveal:{target:'onyx-upper',minShare:.003}},
    {name:'god-gate',eye:[0,quay+2.1,144],target:[0,quay+9,130],fov:62},
    {name:'onyx-house',eye:[.7,crown+2.1,73],target:[11,16.5,69],fov:62},
    {name:'seven-files',eye:[1,2,2],target:[-2,6,-36],fov:62},
    {name:'temple-plaza',eye:[20,2.1,-26],target:[0,26,temple],fov:62},
    {name:'palace-garden',eye:[95,16.5,4],target:[95,21,-42],fov:62},
    {name:'dome',eye:[89,16.5,-19],target:[95,34,-57],fov:62},
    {name:'wharf',eye:[0,quay+2.1,191],target:[0,1,111],fov:62},
  ],
  must:[
    {evidence:'view',text:'Bulbous domes and fantastic spires rise above the grey harbour',view:'arrival'},
    {evidence:'geometry',text:'The city gate bears a carved god head',name:'city-gate'},
    {evidence:'geometry',text:'The sixteen-sided Temple of the Elder Ones',name:'temple-polishedOnyx'},
    {evidence:'count',text:'Seven lodge gates receive the files',names:['lodge-inlaidOnyx'],count:7},
    {evidence:'count',text:'Seven doors of the temple',names:['seven-doors'],count:7},
    {evidence:'sequence',text:'At the bell the seven hooded files descend',events:['bell','priests-moving','stain']},
    {evidence:'geometry',text:'The Veiled King palace and its garden',name:'palace-polishedOnyx'},
    {evidence:'geometry',text:'The great sealed dome',name:'shantak-dome-polishedOnyx'},
    {evidence:'absence',text:'There are no cats in Inganok',name:'cat'},
  ],
}
