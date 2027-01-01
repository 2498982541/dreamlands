import { localToFrame, mapToFrame } from '../core/coordinates.ts'
import { middle } from '../regions/ulthar-farms/land.ts'
import { town } from '../regions/ulthar/plan.ts'
import catalog from '../../docs/world/locations.json' with { type:'json' }

// Tilled country round the towns of the plain: centre and reach in metres.
const reaches:Record<string,number>={ulthar:1050,nir:760,hatheg:760,parg:620,oukranos:900}
export const tilled=Object.entries(reaches).map(([id,r])=>{
  const {u,v}=catalog.locations.find(l=>l.id===id)!, [x,,z]=mapToFrame('surface',u!,v!)
  return [x,z,r] as const
})
// The farms by the river have laid out their own fields.
const [fx,,fz]=localToFrame(town,middle), farms=175
const wide=124, deep=88, c=Math.cos(.44), s=Math.sin(.44)
export const crops={pasture:.36,hay:.58,wheat:.72,stubble:.82,plough:.92,copse:1}
export type Crop=keyof typeof crops

const bits=(a:number,b:number,k:number)=>{
  let h=(Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(k,83492791))>>>0
  h=Math.imul(h^h>>>13,1274126177)>>>0
  h=Math.imul(h^h>>>15,2246822519)>>>0
  return ((h^h>>>16)>>>0)/4294967296
}
export const chance=bits
const warp=(x:number,z:number)=>[x+17*Math.sin(z/97+x/211),z+15*Math.sin(x/113-z/239)] as const
const unwarp=(u:number,w:number)=>{
  let x=u,z=w
  for(let i=0;i<5;i++) { const [a,b]=warp(x,z); x+=u-a; z+=w-b }
  return [x,z] as const
}
export interface Parcel { column:number; row:number; crop:Crop; border:'hedge'|'wall'|'open' }
export function parcel(column:number,row:number):Parcel|undefined {
  const u=(column+.5-bits(row,7,1))*wide, w=(row+.5)*deep, x=c*u-s*w, z=s*u+c*w
  let share=0
  for(const [a,b,r] of tilled) share=Math.max(share,1-Math.max(0,Math.min(1,(Math.hypot(x-a,z-b)-r*.62)/(r*.38))))
  if(bits(column,row,2)>=share||Math.hypot(x-fx,z-fz)<farms) return
  const k=bits(column,row,3), b=bits(column,row,4)
  return {column,row,crop:(Object.keys(crops) as Crop[]).find(n=>k<crops[n])!,border:b<.62?'hedge':b<.86?'wall':'open'}
}
export function parcelAt(x:number,z:number) {
  const [a,b]=warp(x,z), u=c*a+s*b, w=-s*a+c*b, row=Math.floor(w/deep)
  return parcel(Math.floor(u/wide+bits(row,7,1)),row)
}
// The west and north sides, in steps. Each side belongs to one field only.
export function* sides({column,row}:Parcel,gap:number) {
  const left=(column-bits(row,7,1))*wide, top=row*deep
  for(let k=0;k<2;k++) for(let t=gap/2;t<(k?wide:deep);t+=gap) {
    // A gate in the middle.
    if(Math.abs(t-(k?wide:deep)*.42)<2.6) continue
    const u=left+(k?t:0), w=top+(k?0:t), [x,z]=unwarp(c*u-s*w,s*u+c*w)
    yield [x,z,k?-.44:-.44+Math.PI/2] as const
  }
}

export const fieldsGLSL=`
float chance(int a,int b,int k) {
  uint h=uint(a)*73856093u^uint(b)*19349663u^uint(k)*83492791u;
  h=(h^(h>>13u))*1274126177u;
  h=(h^(h>>15u))*2246822519u;
  return float((h^(h>>16u))>>8u)/16777216.;
}
// Crop as its share of the draw, distance to the border, and the bearing's chart. x<0 is open land.
vec4 parcelAt(vec2 p) {
  float share=0.;
  ${tilled.map(([x,z,r])=>`share=max(share,1.-clamp((distance(p,vec2(${x.toFixed(1)},${z.toFixed(1)}))-${(r*.62).toFixed(1)})/${(r*.38).toFixed(1)},0.,1.));`).join('\n  ')}
  if(share<=0.) return vec4(-1.,0.,0.,0.);
  vec2 a=p+vec2(17.,15.)*sin(vec2(p.y/97.+p.x/211.,p.x/113.-p.y/239.));
  vec2 q=vec2(${c.toFixed(8)}*a.x+${s.toFixed(8)}*a.y,${(-s).toFixed(8)}*a.x+${c.toFixed(8)}*a.y);
  int row=int(floor(q.y/${deep}.));
  float along=q.x/${wide}.+chance(row,7,1);
  int column=int(floor(along));
  vec2 m=vec2((float(column)+.5-chance(row,7,1))*${wide}.,(float(row)+.5)*${deep}.);
  vec2 centre=vec2(${c.toFixed(8)}*m.x-${s.toFixed(8)}*m.y,${s.toFixed(8)}*m.x+${c.toFixed(8)}*m.y);
  share=0.;
  ${tilled.map(([x,z,r])=>`share=max(share,1.-clamp((distance(centre,vec2(${x.toFixed(1)},${z.toFixed(1)}))-${(r*.62).toFixed(1)})/${(r*.38).toFixed(1)},0.,1.));`).join('\n  ')}
  if(chance(column,row,2)>=share || distance(centre,vec2(${fx.toFixed(1)},${fz.toFixed(1)}))<${farms}.) return vec4(-1.,0.,0.,0.);
  vec2 f=vec2(fract(along)*${wide}.,q.y-float(row)*${deep}.);
  float rim=min(min(f.x,${wide}.-f.x),min(f.y,${deep}.-f.y));
  return vec4(chance(column,row,3),rim,f);
}
`
