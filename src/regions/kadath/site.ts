import type { SiteDef } from '../../core/site.ts'
import { core, court, edge, hall, nave, origin, outer, perch, prow, tiers, round } from './plan.ts'

// Under the terraces the native rock gives way, and beside them it stays behind
// the built cliff, whose gullies cut deep.
const reach=1664
const top=(x:number,z:number)=>{
  const a=Math.atan2(x,z), r=Math.hypot(x,z)
  for(const t of [tiers[2],tiers[1],tiers[0]]) if(r<edge(t,a)) return t.y
  let low=0, high=4600
  for(let i=0;i<12;i++) { const h=(low+high)/2; if(core(a,h)<r) low=h; else high=h }
  return -130-high-40-.06*high+4000*Math.max(0,Math.max(Math.abs(x),Math.abs(z))/reach-.93)
}
export const site:SiteDef={
  id:'kadath',scene:22,owns:{kadath:'pin'},frame:'surface',zone:'clouds',origin,yaw:0,radius:1250,
  realm:{id:'carved',inks:[0x6c7080,0xa9adba,0xf4f2f6],paper:0xb9bcff,shadowFloor:.036},
  look:'print',
  matter:{
    crag:['strata',3],donjon:'onyx','tower-':'onyx','rampart-':'cyclopean','wall-ward':'cyclopean',
    'floor-forecourt':['flagstones',2.4],'stair-giants':['basalt',1],
    'hall-':['onyx','polishedOnyx'],'throne-':'polishedOnyx','floor-dais':['onyx',['polishedOnyx',2],['polishedOnyx',2]],
    bearer:['wool','bronze','onyx','plain'],
  },
  climate:{damp:.1,moss:0,dust:.75,snow:0,soot:.25},
  light:{name:'Under the crown of stars',time:{mode:'fixed',hour:23},sky:true,sun:false,
    direct:0,ambient:0x454b5e,horizon:0x0c0e17,hazeDistance:9000},
  anchors:{
    pin:{position:[0,0,0],landmark:'donjon'},
    nightfall:{position:[0,0,0]},
    forecourt:{position:[0,court,prow.end-60]},
    portal:{position:[0,court,340]},
    'dark-hall':{position:[0,hall,(nave.from+nave.to)/2]},
    throne:{position:[0,round,0]},
    perch:{position:perch},
  },
  terrain:{bounds:[-reach,-reach,reach,reach],priority:26,feather:0,
    sample(x,z,h) {
      const inside=Math.hypot(x,z)<outer-2 || Math.abs(x)<nave.half+5 && z>0 && z<326
      return {height:Math.min(h,top(x,z)-5),ground:'basalt',wetness:0,excluded:inside}
    }},
  views:[
    {name:'kadath-approach',eye:[-1500,-1450,2500],target:[0,-300,0],fov:58,reveal:{target:'crag',minShare:.03}},
    {name:'onyx-castle',eye:[-560,120,1150],target:[0,250,0],fov:62,reveal:{target:'donjon',minShare:.012}},
    {name:'empty-throne-room',eye:[2.5,round+2.2,42],target:[-6,round+17,-60],fov:66,reveal:{target:'throne-1',minShare:.004}},
    {name:'forecourt',eye:[4,court+2.4,596],target:[0,court+46,430],fov:66},
    {name:'courtyard',eye:[-18,court+2.2,424],target:[6,court+30,330],fov:66},
    {name:'giants-stair',eye:[-6,court+2.2,319],target:[8,hall-2,262],fov:66},
    {name:'dark-hall',eye:[3,hall+2.2,249],target:[0,hall+9,100],fov:62},
    {name:'averted',eye:[-20,round+2.2,-20],target:[-55,hall+13,-55],fov:62},
    {name:'window-within',eye:[14,round+2,-34],target:[-40,hall+160,70],fov:74},
    {name:'perch',eye:[10,hall+2.4,-128],target:[-3,hall+5,-190],fov:62},
    {name:'from-the-north',eye:[520,300,-1100],target:[0,180,0],fov:62},
    {name:'from-the-east',eye:[1250,60,240],target:[0,150,0],fov:60},
    {name:'from-above',eye:[-420,900,620],target:[0,120,40],fov:64},
    {name:'terraces',eye:[-330,40,330],target:[-150,10,60],fov:66},
    {name:'files',eye:[1.6,round+2.1,9],target:[-1,round+5,-30],fov:62},
    {name:'herald',eye:[1.1,round+1.9,1.2],target:[0,round+1.95,-2.6],fov:50,reveal:{target:'herald',minShare:.006}},
  ],
  must:[
    {evidence:'view',view:'kadath-approach',text:'High clouds are only a fringe for the foothills'},
    {evidence:'geometry',name:'donjon',text:'One lit window, high in the loftiest tower'},
    {evidence:'geometry',name:'stair-giants',text:'A stair not made for men'},
    {evidence:'count',names:['throne-0','throne-1','throne-2'],count:3,text:'A round of thrones, all of them empty'},
    {evidence:'view',view:'averted',text:'One seat turned away'},
    {evidence:'sequence',events:['first-blast','second-blast','third-blast','fanfare','torches','herald','speech','gift'],text:'Three blasts, then he comes'},
  ],
}
