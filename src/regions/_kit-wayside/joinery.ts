import { half, pose, sides, type Piece, type P } from './model.ts'

export const stone=0xcec6bc, slate=0x677083, oak=0x935834, iron=0x49414a, brass=0xf3b453
export function gable(f:Piece,w:number,d:number,y:number,rise:number,wall:number,roof=slate) {
  const edge=w/2+.36, top=y+rise
  for(const s of sides) {
    const z=s*d/2
    f.face(wall,[-w/2*s,y-.03,z],[w/2*s,y-.03,z],[0,top-.12,z])
    f.face(wall,[w/2*s,y-.03,z-s*.2],[-w/2*s,y-.03,z-s*.2],[0,top-.12,z-s*.2])
    const a=Math.atan2(rise+.1,edge),l=Math.hypot(rise+.1,edge)
    f.of('slate',()=>f.at(pose(0,top,0).multiply(rotation(-s*a)),()=>{
      f.block(roof,s*l/2,-.23,0,l+.22,.28,d+.86)
    }))
    f.of('trim',()=>{
      f.beam(stone,[s*edge,y-.21,z+.32*s],[0,top+.12,z+.32*s],.25,.31)
      f.beam(stone,[-s*edge,y-.21,z+.32*s],[0,top+.12,z+.32*s],.25,.31)
      f.block(stone,s*w/2,y-.37,0,.47,.32,d+.35)
    })
  }
  f.of('slate',()=>f.rod(roof,[0,top, -d/2-.43],[0,top,d/2+.43],.19,.19,8))
}
const rotation=(a:number)=>pose(0,0,0).makeRotationZ(a)

export function stack(f:Piece,x:number,y:number,z:number,h:number,n=2) {
  const width=.46*n+.42
  f.of('brick',()=>{
    f.block(0xc6876b,x,y,z,width,h,.85)
    for(const at of [h-.54,h-.17]) f.box(0xc59579,x,y+at,z,width+.19,.18,1.03)
  })
  f.of('terracotta',()=>{
    for(let i=0;i<n;i++) f.turn(0xdf9067,x+.46*(i-(n-1)/2),z,[[y+h,.22],[y+h+.55,.17],[y+h+.61,.22],[y+h+.74,.22],[y+h+.74,.11],[y+h+.23,.11]],10)
  })
}

// A pair of arcs meet above the spring. The reveal and the drip mould have different radii.
export function arch(f:Piece,x:number,y:number,z:number,r:number,h:number,b:number,c=stone) {
  for(const s of sides) {
    const path=Array.from({length:11},(_,i):P=>{
      const t=i/10
      return [x+s*r*(1-t*t),y+h*t*(1.44-.44*t),z]
    })
    f.tube(c,path,()=>b,8)
  }
}
export function lamp(f:Piece,wick:Piece,x:number,y:number,z:number,k=1) {
  const m=pose(x,y,z,0,k)
  f.of('bronze',()=>f.at(m,()=>{
    f.turn(brass,0,0,[[-.39,.03],[-.29,.21],[-.22,.23],[-.18,.15]],8)
    f.turn(0xbc8236,0,0,[[.19,.28],[.25,.29],[.39,.10],[.44,.06]],8)
    for(let i=0;i<4;i++) f.at(pose(0,0,0,(i+.5)*half),()=>f.rod(0xac7141,[0,-.23,.19],[0,.23,.25],.032))
    f.hoop(brass,0,.49,0,.096,.03,10)
  }))
  wick.at(m,()=>wick.turn(0xffba55,0,0,[[-.235,.17],[.215,.238]],8))
}

export function chair(f:Piece,colour=0x935839) {
  f.of('oak',()=>{
    f.block(colour,0,.39,0,.64,.09,.63,.035)
    for(const s of sides) {
      for(const t of sides) f.beam(colour,[s*.285,0,t*.27],[s*.24,.42,t*.23],.078)
      f.beam(colour,[s*.264,.45,-.25],[s*.30,1.19,-.36],.09)
      f.rod(colour,[s*.26,.18,-.25],[s*.26,.18,.25],.036)
      f.turn(colour,s*.30,-.36,[[1.14,.06],[1.21,.08],[1.28,.041]],8)
    }
    f.block(colour,0,1,-.338,.61,.17,.10)
    f.beam(colour,[0,.46,-.24],[0,1,-.34],.15,.076)
  })
}

export function stoneCat(f:Piece,x:number,z:number) {
  f.of('granite',()=>f.at(pose(x,0,z),()=>{
    f.block(stone,0,-.24,0,1.12,.44,1.12)
    f.block(stone,0,.19,0,.87,.62,.87)
    f.block(stone,0,.79,0,1.02,.17,1.02)
    f.oval(0xa29c99,0,1.29,-.08,.33,.38,.36,12)
    f.oval(stone,0,1.58,.1,.255,.4,.245,12)
    for(const s of sides){
      f.rod(stone,[s*.13,1.61,.15],[s*.14,1,.29],.106,.081,9)
      f.oval(stone,s*.14,1,.31,.09,.063,.125)
      f.rod(stone,[s*.14,2,.12],[s*.20,2.24,.1],.118,.012,9)
      f.oval(0x554644,s*.088,1.97,.332,.052,.033,.036)
    }
    f.oval(stone,0,1.94,.14,.264,.219,.222,12)
    f.oval(0xc1b3a2,0,1.90,.35,.118,.07,.066)
    f.tube(stone,[[.3,1.33,-.13],[.37,1.11,.02],[.31,1.03,.27],[.04,1.03,.34],[-.24,1.07,.19]],()=>.066,8)
  }))
}

export function table(f:Piece,width:number,depth:number) {
  f.of('oak',()=>{
    f.block(0xb47a4c,0,.79,0,width,.14,depth)
    for(const s of sides){
      const u=s*(width/2-.31)
      f.block(oak,u,.11,0,.19,.55,.28)
      f.block(oak,u,.01,0,.25,.16,depth*.88)
      for(const t of sides) f.beam(oak,[u,.34,.08*t],[u,.79,depth*.38*t],.14)
    }
    f.block(oak,0,.29,0,width-.32,.13,.14)
  })
}

export function pot(f:Piece,x:number,y:number,z:number,k:number,c:number) {
  f.of('terracotta',()=>f.at(pose(x,y,z,0,k),()=>{
    f.turn(c,0,0,[[0,.24],[.08,.28],[.13,.23],[.34,.33],[.69,.42],[.86,.43],[.95,.39],[1.13,.18],
      [1.31,.17],[1.34,.24],[1.4,.24],[1.42,.13],[1.22,.12],[1.02,.19],[.84,.36],[.71,.36],[.69,0]],16)
    for(const s of sides) f.tube(c,[[s*.16,1.25,0],[s*.35,1.26,0],[s*.46,1.17,0],[s*.47,1.025,0],[s*.36,.88,0]],()=>.052,7)
  }))
}
export function post(f:Piece,x:number,y:number,z:number,h:number,r:number,c=stone) {
  f.turn(c,x,z,[[y-.47,r*1.58],[y+.26,r*1.58],[y+.32,r*1.32],[y+.44,r*1.3],[y+.52,r],[y+h-.54,r*.79],
    [y+h-.45,r],[y+h-.39,r],[y+h-.33,r*.91],[y+h-.14,r*1.49],[y+h,r*1.49],[y+h,0]],12)
}
