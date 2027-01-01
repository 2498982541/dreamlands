import { Vector3 } from 'three'
import { places, streets } from '../../../src/regions/ulthar/plan.ts'
import { seat } from '../../../src/regions/ulthar/inn.ts'
import { tower } from '../../../src/regions/_kit-ulthar/temple.ts'

// Every street and every way in, as [x, z, height of the first step] in town metres.
export type Way=readonly (readonly number[])[]
const street=(name:string)=>streets.find(s=>s.name===name)!.nodes
const hill=street('inn')
const temple=(a:number,r:number)=>[places[1][0]+r*Math.sin(a),places[1][1]+r*Math.cos(a)]
const {door}=tower
export const ways:Record<string,Way>={
  'bridge from Nir':[[0,-220,-2.8],[0,-160],[0,-104],[0,-50],[0,0]],
  'road from Hatheg':[[-228,-28.6,20.6],[-150,-18.8],[-112,-14],[-74,-9.3],[0,0]],
  high:street('high'),
  'Dylath-Leen road':[[-3.8,118,-12.7],[30,118.9],[64,115.7],[140,108.6],[240,99.5],[340,90.3]],
  weavers:street('weavers'), dyers:street('dyers'), cobblers:street('cobblers'), ropewalk:street('ropewalk'),
  // As the journey comes in, to the anchor of the place and out again by the high street.
  journey:[[.8,-67.2,.9],[0,0],[20,3],[0,0],[-3.4,95],[-2.8,103.1],[-.4,109.5],[3.8,114.3],[9.9,117.5],[17.8,119],[27.5,118.9],[311.8,93]],
  market:[[0,8],[14,8.5],[25,9.5],[28,9]],
  'river yard':[[80,-52],[80,-60],[90,-59.8],[95.5,-61.6]],
  'steep street':[...hill.slice(0,8),temple(door,9)],
  'cat steps':street('steps').map((n,i)=>i?n:[-49.4,26,23.6]),
}
// Off the street, through the arch and out over the roofs.
const seen=(x:number,z:number)=>{ const p=new Vector3(x,0,z).applyMatrix4(seat); return [p.x,p.z] }
export const balcony:Way=[hill[3],hill[4].map((q,i)=>(q+hill[3][i])/2),seen(4.6,2.7),seen(4.6,.2),seen(4.6,-9.6),seen(-1,-10),seen(-8.6,-10)]
// In at the temple door, once round with the stair and up to the patriarch.
const top=door+.5+.88*Math.PI*2
export const tour:Way=[temple(door,9.5),temple(door,6),temple(door,5.2),
  ...Array.from({length:23},(_,i)=>temple(door+.5+.88*Math.PI*2*Math.min(1,i/22+.004),5.65)),temple(top+.25,5.4),temple(top+.5,3.6)]
