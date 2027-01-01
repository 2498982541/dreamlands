import type { Quarter } from './plan.ts'
import type { PartName } from './kit/parts.ts'

// Shared by the bake, which sets the furniture, and by life.ts, which seats
// and occupies it. Port metres, clear of every course in verify/celephais/walk.ts.
export type Spot=readonly [x:number,z:number,yaw?:number]
type Dressing={ y:number } & Partial<Record<PartName,readonly Spot[]>>

const row=(x0:number,x1:number,step:number,z:number,yaw=0):Spot[]=>
  Array.from({length:Math.floor((x1-x0)/step+1.001)},(_,i)=>[x0+i*step,z,yaw])
const both=(spots:readonly Spot[]):Spot[]=>spots.flatMap(([x,z,yaw=0]):Spot[]=>[[x,z,yaw],[-x,z,-yaw]])
const half=Math.PI/2

export const furniture:Record<Quarter,Dressing[]>={
  celephais:[{
    y:23,
    // Bazaar lanes on both sides of the fountains.
    'stall-brass':[[-45,-66.5],[-63.5,-66.5],[-54,-55,Math.PI],[-72.5,-55,Math.PI],[69,-66],[79,-55,Math.PI]],
    'stall-spice':[[-51.2,-66.5],[-69.7,-66.5],[-60.2,-55,Math.PI],[75,-66],[85,-55,Math.PI]],
    'stall-cloth':[[-57.4,-66.5],[-76,-66.5],[-47.8,-55,Math.PI],[81,-66],[73,-55,Math.PI]],
    'stall-fruit':[[-66.4,-55,Math.PI],[-78.7,-55,Math.PI],[87,-66],[67,-55,Math.PI]],
    carpet:[[18,-50.4],[29,-50.4,.1],[42,-50.4],[-45,-50.3],[-17,-68,.08]],
    'game-table':[[47,-62,.4],[51,-59,1.2],[-41.7,-66.5,1.1],[-9,-49.7,.5],[36,-50.2,1.4]],
    'tub-tree':[...both([[8,-79.6]]),[50,-66],[70,-49.9],[80,-49.9],[90,-60],[-84,-60.5],[-84,-50],[-62,-50],[-72,-50],[-52,-50],[52,-49.9],[8,-50],
      [-54,-93.2],[-72,-93.2],[-90,-93.2]],
    cart:[[54.5,-63.8,2.3],[-86,-70,1.4],[91,-52,.4]],
    sacks:[[-60.5,-63.8,.4],[72,-63.3],[23.5,-66.2,.3],[-69.4,-57.9,2.8]],
    casks:[[-79.5,-63.6],[78,-63.2,.6],[-41,-50.4]],
    basin:[[-95,-88.3],[78,-60.5]],
    lamp:[[14,-55.6],[37,-55.6],[56,-56],[-14,-57.5],[-34,-57.5],[-88,-78.5],[-63,-87.6],[-81,-87.6]],
  }],
  'celephais-quays':[{
    y:5,
    'stall-spice':[[-66,-15],[73,-15]],
    'stall-brass':[[-71.5,-15]],
    'stall-fruit':[[-77,-15],[67.5,-15],[90.5,-14]],
    'stall-cloth':[[78.5,-15],[-90.5,-14]],
    casks:[[-24,-2.3,.4],[40,-2.2,.1],[72,-2.3,.7],[-88,-2.2],[96,-20],[-62,-22,.5]],
    sacks:[[-26.8,-2.3],[24,-2.2],[69,-2.2,1],[-70,-2.2,.3],[93,-20.4],[-81,-2.3],[13,-21]],
    nets:[[-37,-2.4],[34.5,-2.4,.08],[86.5,-2.4],[-98,-2.5,-.1]],
    crates:[[21,-2.2,.2],[-40.6,-2.2],[82,-2.2],[-67,-2.3],[-94,-20,.2]],
    cart:[[62,-19,1.9],[-46,-17.5,-1.2],[14.5,-16.5,.7]],
    'game-table':[[64,-24,.5],[-27,-24,.7],[29,-23.5],[-64,-26.5,1.5]],
    'tub-tree':[...both([[12,-13],[45.5,-13],[59,-13],[84,-13],[97,-13],[35,-24]])],
    carpet:[[-36,-22.8],[69,-22,.1],[-101,-15,half]],
  }],
  'celephais-orchards':[{
    y:23,
    'stall-fruit':[[-134,-91.2],[-176,-91.2]],
    'stall-spice':[[-140,-91.2]],
    'stall-brass':[[-182,-91.2]],
    'tub-tree':[...row(-203,-119,14,-79.6),[-128,-91.6],[-147,-91.6],[-170,-91.6],[-189,-91.6],[-203,-92]],
    'game-table':[[-195,-90.8,.8],[-144,-79.8,1.5]],
    basin:[[-158,-91]],
    lamp:[[-132,-81],[-160,-81],[-190,-79.5]],
    cart:[[-124,-79.8,1.6],[-352,-91,.4]],
    sacks:[[-353.5,-79.5],[-172,-79.6]],
    carpet:[[-164.5,-80,.05]],
  }],
  'celephais-east':[{
    y:23,
    'stall-cloth':[[118,-88.4],[156,-88.4]],
    'stall-spice':[[124.5,-88.4]],
    'stall-fruit':[[162.5,-88.4]],
    'tub-tree':[...row(114,150,9,-76.3),[131,-89],[149,-89]],
    basin:[[140,-87.5]],
    lamp:[[114,-78.6],[136,-78.6],[163,-86]],
    'game-table':[[134.5,-88,.6]],
    carpet:[[145.6,-76.6]],
    cart:[[168.4,-86.5,.2]],
  }],
  'celephais-gardens':[{
    y:44,
    'tub-tree':[...row(-160,-105,11,-234.8),...row(-75,-15,10,-234.8),...row(20,60,10,-234.8),...row(80,125,11,-250.4),...row(155,175,10,-234.8)],
    carpet:[[-31,-247.5],[50,-247.4,.1],[100,-237],[-122,-238]],
    'game-table':[[-24,-246.8,.4],[62,-247.4,1.2],[108,-236.6,.3],[-114,-238,1]],
    basin:[[82,-246.8],[-140,-238.5]],
    'stall-fruit':[[160,-248.6]],
    'stall-cloth':[[166.5,-248.6]],
    lamp:[-150,-105,-72,-30,18,52,98,152].map(x=>[x,-239.6] as const),
  },{
    y:65,
    basin:[[-90,-302],[-40,-302]],
    'tub-tree':[[-70,-296.5],[-70,-303],[-49,-296.5],[-49,-303],[-96,-296],[-33,-296.5]],
    carpet:[[-82,-297]],
    lamp:[[-78,-303],[-52,-306],[-26,-296]],
    'game-table':[[-33,-300.5,.4]],
  }],
}

// Silk, flowers and lamps overhead: [x, z, yaw, height of the hooks above the sea].
export const garlands:Partial<Record<Quarter,readonly (readonly [number,number,number,number])[]>>={
  celephais:[...[-137,-101].map(z=>[-.6,z,0,30.2] as const),
    ...[-54,-72.5].map(x=>[x,-60.8,half,28.2] as const),...[76].map(x=>[x,-60.5,half,28.2] as const)],
  'celephais-east':[124,154].map(x=>[x,-82,half,29.4] as const),
  'celephais-orchards':[-137,-179].map(x=>[x,-85.5,half,29.6] as const),
}
