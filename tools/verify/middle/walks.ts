import { racks,beach } from '../../../src/regions/mtal/site.ts'
import { pier as gorge,housesByWater } from '../../../src/regions/nithy-vash/site.ts'
import { bridge,groves } from '../../../src/regions/hazuth-kleg/site.ts'
import { spans } from '../../../src/regions/yuth/site.ts'
import { grottoes } from '../../../src/regions/caves-of-life/site.ts'
import { pier as quay,riverfront } from '../../../src/regions/rinar/site.ts'
import { halls } from '../../../src/regions/mfunhoo/site.ts'
import { trails } from '../../../src/regions/darkwood/site.ts'
import { way as forge } from '../../../src/regions/mt-dlareth/site.ts'
import { town } from '../../../src/regions/thorabon/site.ts'
import { stream,banks } from '../../../src/regions/drinen/site.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { path as ascent } from '../../../src/regions/mt-thurai/site.ts'
import { lots as parg } from '../../../src/regions/parg/site.ts'
import { pier as island,lots as islandLots } from '../../../src/regions/andahad/site.ts'
import { pier as market,lots as onyx,blocks } from '../../../src/regions/ogrothan/site.ts'
import { huts } from '../../../src/regions/nkraal/site.ts'

type Walk=Vec3[]
type Lot=readonly [number,number,number,number,number?,number?]
const entries=(lots:readonly Lot[])=>lots.map(([x,z,a,,,d=1])=>
  [2.34,.6].map((r):Vec3=>[x+(4*d+r)*Math.sin(a),0,z+(4*d+r)*Math.cos(a)]))
const pier=(p:typeof market,level:number):Walk=>[[0,1.15-level,p.dock-4.2],[0,1.15-level,p.end],[0,0,40]]
export const walks:Record<string,Walk[]>={
  'mt-thurai':[ascent,[[-1,-20.82,49],[-1,-20.82,41],[1,-20.82,41],[1,-20.82,47]]],
  parg:[[[33,0,0],[-32,0,0]],[[0,0,-12],[-4,0,6],[-4,0,19],[0,0,24]],
    [[0,0,52],[0,0,28],[22,0,29],[30,0,26],[30,0,0],[22,0,0]],...entries(parg)],
  andahad:[[...pier(island,12),[0,.12,39],[0,0,-43]],
    ...[-3.74,3.74].map((x):Walk=>[[x,0,42],[x,0,-41]]),
    ...entries(islandLots)],
  ogrothan:[[...pier(market,15),[0,0,-33]],[[-12,0,22],[-12,0,-26]],[[12,0,22],[12,0,-26]],
    ...blocks.map(([x,z]):Walk=>[[0,0,z],[x-Math.sign(x)*1.92,0,z]]),...entries(onyx)],
  'sacred-fount':[[[0,0,68],[0,0,13],[7,0,7],[8,0,-5],[0,0,-12],[0,0,-53]],
    [[0,0,8],[-7,0,7],[-7,0,-7],[0,0,-8]],[[0,0,9],[0,.2,5.45]]],
  nkraal:[[[0,-18,83],[0,-18,76],[0,.18,27],[0,0,3]],
    Array.from({length:17},(_,i):Vec3=>[10*Math.sin(i*Math.PI/8),0,10*Math.cos(i*Math.PI/8)]),
    ...huts.map(({x,z,a,size})=>[2.17,.74].map((d):Vec3=>[x+(3.45*size+d)*Math.sin(a),0,z+(3.45*size+d)*Math.cos(a)]))],
  mfunhoo:[[[0,0,53],[0,0,25],[-7,0,16],[-7,0,-8],[0,0,-16],[0,0,-49]],
    [[-40,0,-2],[-8,0,-2],[3,0,-6],[10,0,-5],[29,0,-3],[38,0,-3]],
    ...halls.map(([x,z,a])=>[7.1,5.82].map((r):Vec3=>[x+r*Math.sin(a),0,z+r*Math.cos(a)]))],
  darkwood:[trails[0].map(([x,z])=>[x-1.7,0,z]),trails[1].map(([x,z])=>[x,0,z])],
  yeiroth:[[[0,0,72],[0,0,52],[0,10,24],[0,20,-4],[0,30,-32],[0,40,-60],[0,40,-65],[0,40.18,-67]],
    [[0,0,15],[0,0,-53]]],
  'mt-dlareth':[forge,[[0,-44,56],[0,-44,50],[-2,-44,49],[0,-44,47]]],
  thorabon:[[[0,.13,39],[0,0,-6]],[[0,0,-2],[9,0,-1],[9,0,-15],[5,0,-15],[-13,0,-14],[-13,0,-3],[-1,0,-3]],
    [[-37,0,27],[36,0,27]],[[33,0,34],[22,0,32],[0,0,31],[-33,0,32]],...entries(town)],
  drinen:[[[0,0,58],[-3,0,24],[-4,0,-40]],[[20,0,51],[26,0,24],[26,0,-10],[21,0,-27],[21,0,-35]],
    ...[0,24,-26].map((z):Walk=>[[0,z===-26?.16:0,z],[stream(z),.16,z],[stream(z)+10,.16,z]]),...entries(banks)],
  mtal:[[[0,0,-7],[0,0,9],[0,beach(0,26),26]],...[-38,38].map((x):Walk=>[[x,0,10],[-x,0,10]]),
    [[-36,beach(-36,23),23],[34,beach(34,23),23]],
    ...racks.map(([x,z,a])=>[2.36,1.38].map((r):Vec3=>[x+r*Math.cos(a),0,z-r*Math.sin(a)]))],
  'nithy-vash':[[...pier(gorge,16),[0,0,3],[0,0,-12]],...entries(housesByWater),
    [[-31,0,-55],[-15.65,0,-28.51],[-10,0,-20.53],[-3.91,0,-15.11],[2.82,0,-12.26],[10.13,0,-11.96],[18,0,-14.22],[26.47,0,-19.05],[48,0,-34]],
    ...[-15.9,15.9].map((x):Walk=>[[x,0,-10],[x,0,42]])],
  'hazuth-kleg':[[[51,-23,64],[78.5,-11.5,64]],[[.36,0,113],...bridge.slice().reverse(),[.36,0,22],[1.1,0,0],[3.36,0,-31.65],[7,0,-70]],
    [[-15,0,12],[-15,0,-14],[14,0,-14],[14,0,11],[-15,0,12]],...entries(groves)],
  yuth:[[[44,-56,0],[101,-23,0]],[[.59,-23,102],...spans[1].slice().reverse(),[.59,0,12],[.59,.12,5],[.59,.12,-5],[.59,0,-12],...spans[0],[.59,-23,-104]],
    ...[-1,1].flatMap(k=>[[[5*k,.12,7],[5*k,.12,-7]],[[5*k,0,10],[11*k,0,9],[11*k,0,-9],[4*k,0,-9]]] as Walk[])],
  'caves-of-life':[[[-35,0,19],[36,0,19]],...grottoes.flatMap(([x])=>
    [-1,1].map((k):Walk=>[[x,0,38],[x,0,1],[x+4.81*k,0,-3],[x+4.81*k,0,-8],[x,0,-13]]))],
  rinar:[[...pier(quay,20),[0,0,-41]],[[-24,-18.83,quay.end+3],[24,-18.83,quay.end+3]],...[-1,1].flatMap(k=>[[[7*k,0,26],[7*k,0,-23]],
    [[3*k,0,17],[10*k,0,17],[10*k,0,-13],[0,0,-13]]] as Walk[]),...entries(riverfront)],
}
