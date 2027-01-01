import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'
import { at, Cut, flame, gold, hem, ivory, ring, silk, slab, soot, stain, stone } from '../leng/stone.ts'
import { centre, deck } from './site.ts'

export const seat=deck+.9
export const throneZ=-8.58
export const neck:Vec3=[centre,seat+1.55,throneZ+.14]
export const guide:Vec3=[-6.21,deck,-1.52]

// A train puddled on the dais. The lobes over the knees divide the fall of the silk.
function habit(g:Cut) {
  const profile=[
    [.02,1.45,1.26,.33],[.13,1.38,1.18,.36],[.26,1.13,1.08,.32],[.55,1.04,1,.31],
    [.87,.95,1,.27],[1.07,.94,.86,.2],[1.23,1,.68,.16],[1.52,.86,.59,.13],[1.78,.52,.45,.08],[1.91,.32,.32,.04],
  ]
  const rings=profile.map(([y,w,r,z],i)=>ring(80,a=>{
    const s=Math.sin(a),c=Math.cos(a)
    const wave=12*a+1.4*y+.64*Math.sin(9*a-y)
    const fold=(.077+.029*Math.sin(a*3))*(.36*Math.cos(2*wave)+Math.sin(wave))
    const legs=Math.max(0,c)*Math.sin(3.2*a)**2
    const lift=i<2 ? .042*Math.sin(6*a) : .14*Math.sin(y*2.1)*legs
    return [(w+fold)*s,y+lift,(r+fold+.26*legs)*c+z]
  }))
  for(let i=1;i<rings.length;i++) g.join(rings[i-1],rings[i],i===2?hem:silk,.92)
  g.cap(rings.at(-1)!,silk,.86)
  for(const s of [-1,1]){
    const l=at(.83*s,1.34,.52)
    g.loft([[.27,.252,0],[.09,.341,.044],[-.15,.33,.161],[-.31,.319,.228],[-.43,.38,.305],[-.47,.312,.39]]
      .map(([y,r,z])=>ring(32,a=>{
        const w=r*(1+.096*Math.sin(a*8+y*5))
        return l(w*Math.sin(a),y,w*Math.cos(a)+z)
      })),silk,.84)
  }
}

function mask(ctx:BakeContext) {
  const g=new Cut()
  // The blank under-face is only visible when a corner of the mask rides up.
  g.oval(0,.395,0,.368,.449,.328,ivory,.76,24)
  for(let j=0;j<4;j++){
    const x=.052+.066*j
    g.rod([x,.26,.34],[x+.028,.019,.48-.17*x],.058,.033,ivory,.69,9)
  }
  const silkRows=[[.913,.072,.063],[.88,.242,.245],[.798,.34,.341],[.642,.396,.398],
    [.411,.42,.448],[.216,.436,.493],[.082,.464,.563],[-.04,.49,.636],[-.10,.536,.673]]
  const hood=silkRows.map(([y,r,d])=>ring(60,a=>{
    const c=Math.cos(a),s=Math.sin(a)
    const folds=(.019+.021*(1-y))*Math.cos(11*a+Math.sin(6*a)+1.6*y)*(.8-.38*c)
    return [(r+folds)*s,y+.049*Math.cos(5*a)*(1-y),c*(d+folds)+.1*y]
  }))
  g.cap(hood[0],silk,.99)
  for(let i=1;i<hood.length;i++) g.join(hood[i-1],hood[i],i===hood.length-1?gold:silk,1)
  g.emit(ctx,'yellow-mask')
}

function flute(ctx:BakeContext){
  const g=new Cut()
  const pipe=(t:number):Vec3=>[-.79+.9*t,-.97+1.15*t,1.53-1.02*t]
  g.rod(pipe(0),pipe(1),.086,.057,ivory,1,16)
  g.rod(pipe(-.009),pipe(.01),.061,.061,soot,1,12)
  for(const t of [0,.033,.113,.19,.482,.52,.817,.929])
    g.rod(pipe(t),pipe(t+.021),.099-.026*t,.104-.026*t,gold,.88,12)
  for(let i=0;i<8;i++){
    const [x,y,z]=pipe(.2+i*.084)
    g.oval(x+.032,y+.018,z+.057,.022,.031,.019,soot,.81,8)
  }
  for(const s of [-1,1]) {
    const [x,y,z]=pipe(s>0?.726:.354)
    g.rod([s*.824,-.45,.766],[x+.086*s,y-.063,z-.06],.262,.142,silk,.87,18)
    g.oval(x+.076*s,y-.066,z-.072,.174,.169,.155,silk,.89,14)
    for(let k=0;k<4;k++){
      const [x,y,z]=pipe((s>0?.657:.277)+.044*k)
      g.rod([x+.16*s,y-.029,z],[x-.038*s,y+.044,z+.057],.036,.042,silk,.98,10)
    }
  }
  g.emit(ctx,'ivory')
}

export function priest(ctx:BakeContext,body:Cut) {
  const g=new Cut()
  body.map=g.map=at(centre,deck,0)
  for(let i=0;i<5;i++){
    const z=-5.91-i*.414,d=i===4?2.77:.414,w=6.76-.35*i
    body.box(0,.18*i,z-d/2,w,.18,d)
    g.box(0,.18*i,z-d/2,w,.18,d,slab,.97,.02)
    g.box(0,.18*i+.124,z,w-.1,.044,.061,gold,.72,.009)
  }
  g.map=body.map=at(centre,seat,throneZ)
  body.box(0,0,-.06,2.99,1.57,2.31)
  body.box(0,0,-.92,3.41,3.53,.55)
  g.box(0,0,-.37,3.48,.27,2.49,slab,.95,.068)
  g.box(0,.27,-.41,3.2,.45,2.21,gold,.92,.073)
  g.box(0,.68,-.361,3.24,.16,2.26,gold,.92,.044)
  g.box(0,.82,-.874,3.38,1.67,.51,stone,.88)
  g.oval(0,2.39,-.91,1.65,1.61,.37,gold,.83,32)
  for(const s of [-1,1]) {
    const x=1.437*s
    g.box(x,.84,-.14,.41,.56,1.62,slab,.94,.05)
    g.box(x,1.4,-.14,.49,.127,1.69,gold,.92,.034)
    for(const z of [-.53,.52]){
      const h=z<0?2.53:1.37
      g.rod([x,.64,z],[x,h,z],.16,.143,gold,1,12)
      g.oval(x,h+.14,z,.165,.241,.173,gold,.94,12)
      for(const v of [.84,h-.14,h]) g.rod([x,v,z],[x,v+.069,z],.204,.202,gold,.81,12)
    }
  }
  for(let i=0;i<28;i++) {
    const p=(k:number,r:number,z:number):Vec3=>[Math.cos(k*Math.PI/28)*r,2.37+Math.sin(k*Math.PI/28)*r,z]
    g.rod(p(i,1.49,-.543),p(i+1,1.49,-.543),.115,.115,gold,.95,8)
    g.rod(p(i,1.25,-.49),p(i+1,1.25,-.49),.046,.046,gold,.86,6)
    g.rod(p(i,.46,-.48),p(i,1.19,-.494),.052,.012,gold,.78,6)
    g.oval(...p(i+.5,1.46,-.439),.063,.067,.052,gold,.92,7)
  }
  g.emit(ctx,'throne')
  const cloak=new Cut()
  cloak.map=at(centre,seat,throneZ)
  habit(cloak)
  cloak.emit(ctx,'figured-silk')
  mask(ctx)
  flute(ctx)
}

export function lamp(ctx:BakeContext) {
  const g=new Cut()
  g.rod([0,-.076,0],[0,.033,0],.081,.138,stain,.86,16)
  g.rod([0,.03,0],[0,.06,0],.14,.134,gold,.93,16)
  for(let i=0;i<10;i++){
    const hook=(a:number):Vec3=>[.13*Math.cos(a),.04+.25*Math.sin(a),.076]
    g.rod(hook(i*Math.PI/10),hook((i+1)*Math.PI/10),.015,.015,gold,.81,6)
  }
  g.oval(.025,.132,.01,.042,.109,.048,flame,.87)
  g.rod([.02,.16,0],[.044,.29,0],.037,.005,flame,.72,6)
  g.emit(ctx,'clay-lamp')
}

export function merchant(ctx:BakeContext) {
  const g=new Cut()
  g.loft([[.005,.33],[.13,.34],[.86,.195],[1.17,.245],[1.29,.246],[1.38,.132]].map(([y,w])=>
    ring(28,a=>[Math.sin(a)*w,y,Math.cos(a)*(.88*w+.019*Math.sin(6*a))])),stone,.61)
  g.oval(0,1.466,.025,.121,.168,.155,stain,.97,12)
  for(let i=0;i<3;i++) g.oval(0,1.548+.051*i,0,.167-.018*i,.085,.171-i*.013,slab,.88)
  g.oval(0,1.412,.144,.102,.066,.042,soot)
  for(const s of [-1,1]){
    g.rod([.153*s,1.241,0],[.312*s,1.01,.184],.123,.109,stone,.8)
    g.rod([.312*s,1.01,.184],[.152*s,1.32,.34],.102,.085,stone,.83)
    g.oval(.16*s,1.38,.36,.061,.097,.042,stain)
    for(const t of [0,.27]) g.rod([.15*s,1.43,.36],[(.16+t*.23)*s,1.52,.39],.019,.014,stain)
  }
  g.emit(ctx,'guide')
}
