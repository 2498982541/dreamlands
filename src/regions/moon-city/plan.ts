import { clamp, mix, smooth, triangle } from '../../terrain/field.ts'
import type { LightProfile, RealmStyle } from '../../core/site.ts'
import type { Vec3 } from '../../core/frames.ts'

export const realm:RealmStyle={id:'carved',inks:[0xbcbcbc,0xf8f8f8,0xffffff],paper:0xffffff,shadowFloor:.074}
export const light:LightProfile={
  name:'far side',sky:true,sun:true,ambient:0xa4a4a4,direct:0xffffff,horizon:0x242424,
  hazeDistance:1750,time:{mode:'fixed',hour:9},
}
export const harbour:Vec3=[0,12,0], field:Vec3=[780,80,-620]
// Where the black galley comes to rest, in the city's own metres: her aisle at
// the gate, level with the deck. The landing lies along her port side.
export const berth:Vec3=[18,-10.76,8]
export type Point=readonly [number,number]
export const streets:Point[][]=[
  [[0,0],[-18,0],[-60,0],[-103,0],[-144,0]],
  [[-12,-106],[-12,-54],[-12,0],[-12,50],[-12,100]],
  [[-60,100],[-60,50],[-60,0],[-60,-54],[-60,-110]],
  [[-104,100],[-104,50],[-103,0],[-104,-54],[-104,-109]],
  [[-146,-54],[-104,-54],[-60,-54],[-12,-54]],
  [[-146,50],[-104,50],[-60,50],[-12,50]],
  [[-146,-108],[-104,-109],[-60,-110],[-12,-106],[10,-106]],
  [[-146,100],[-104,100],[-60,100],[-12,100],[10,100]],
  [[-146,-108],[-146,-54],[-144,0],[-146,50],[-146,100]],
  [[-12,-54],[35,-54],[68,-54]], [[-12,50],[35,50],[68,50]],
]
export const crest:Point=[104,-334]
export const road:Point[]=[[-60,-110],[-57,-131],[-24,-154],[13,-166],[30,-185],[29,-212],[50,-238],
  [85,-252],[106,-275],[104,-306],crest]
export const coast:Point[]=[[-12,-106],[10,-106],[42,-129],[63,-168],[94,-192],[132,-204],
  [150,-236],[137,-270],[104,-306]]
export const highRoad:Point[]=[crest,[166,-350],[215,-384],[289,-399],[351,-434],[420,-426],
  [472,-455],[529,-508],[594,-527],[670,-532],[734,-563],[780,-620]]
export const paths=[road,coast,highRoad]
export function distance(x:number,z:number,ways=paths) {
  let best=Infinity
  for(const way of ways) for(let i=1;i<way.length;i++) {
    const [a,b]=way[i-1],dx=way[i][0]-a,dz=way[i][1]-b
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz))
    best=Math.min(best,(x-a-t*dx)**2+(z-b-t*dz)**2)
  }
  return Math.sqrt(best)
}

const {sin,cos,hypot}=Math
export function heights(x:number,z:number) {
  const north=-z
  const hill=smooth((north-115)/192)
  const fold=sin(.034*x+.019*z)+.8*cos(.041*z-.029*x)+.41*sin(.087*x+.053*z)
  const outskirts=smooth(Math.max((-x-163)/81,(z-114)/72,(north-118)/76))
  const valley=smooth((158-hypot(x-780,z+620))/103)
  const d=hypot(x-104,z+334)
  const ring=Math.max(0,d-14)
  const shelf=smooth((112-d)/58)
  // The nearest ranks sit on the inner lip. The lip itself hides their descent.
  const ridge=60+Math.min(8,ring*.28)+.22*fold*smooth(ring/14)
    +smooth((d-14)/25)*2*sin((x-104)*.087+z*.06)
  const plateau=12+hill*(48+20*smooth((x-166)/500))+outskirts*(fold*1.54+.62*sin(.133*z-.083*x))
    +smooth((-x-163)/155)*(27+7*fold)+smooth((north-417)/205)*(8+3*fold)
  const moor=mix(mix(plateau,ridge,shelf),80,valley)
  const shore=6+smooth((north-80)/120)*(x+88+18*fold)+smooth((z-98)/95)*(29+10*fold)
  // Routes fit before the metre pages arrive. Keep all four 32 m samples under the dock level.
  const apron=10*smooth((40-Math.abs(z))/24)
  const basin=smooth((x-shore-apron)/(58-apron))*smooth((664-x+23*fold)/110)
  const ruins=14+47*smooth((113-hypot(x-820,z-86))/75)+8*fold
  const east=mix(moor,ruins,smooth((x-496)/204)*smooth((z+323)/172))
  // Dredged to the foot of the quay between the two galleries, so that she floats there.
  const dredged=smooth(x-6)*smooth((43-Math.abs(z+1))/4)
  const bed=mix(east,-15+fold*1.7,basin)
  return mix(bed,Math.min(bed,-7),dredged)
}

// Use the same quantisation and triangle diagonal as the walking field.
function vertex(x:number,z:number) { return Math.round(heights(x,z)*8)/8 }
export function ground(x:number,z:number) {
  const u=Math.floor(x), v=Math.floor(z)
  return triangle(vertex(u,v),vertex(u+1,v),vertex(u,v+1),vertex(u+1,v+1),x-u,z-v)
}
export function patch(x:number,z:number,y:number) {
  const h=heights(x,z)
  // An exact match to the old plateau inherits shoreline smoothing instead of the metre grid.
  return {height:h-y+.00001,ground:h<0?'blackMud':'lunarCrust',wetness:smooth((4-h)/5),excluded:false}
}
