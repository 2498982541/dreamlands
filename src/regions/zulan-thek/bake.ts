import { Vector3 } from 'three'
import { at, build, Form, frame, matrix, solid, type Frame, type Works } from '../_kit-rim/model.ts'
import { arch, bay, hip, pier } from '../_kit-rim/house.ts'
import { pi, sides } from '../_kit-rim/plan.ts'
import { inputs as kit } from '../_kit-rim/model.ts'
import { inputs as yard,furnish,landOf,planted,strewn } from '../_kit-west/yard.ts'
export const inputs=[...kit,...yard]

function crypt(w:Works,f:Frame,i:number,lamps:Form) {
  const stone=w.part('tomb-porphyry'),roof=w.part('lid-slate')
  const central=!i,d=central?11:7+i%3,h=central?10.4:4.6+(i*7%11)*.4,b=central?5.3:3.7+(i%4)*.33
  const c=[0x906858,0x896865,0x795353,0xa9806d][i%4]
  const centre=frame(f,0,0,-d/2)
  bay(w,f,stone,c,b*2,h,central?'walk':'door',1)
  stone.block(c,0,-.5,-d+.42,2*b,h+.5,.84,f)
  for(const s of sides) {
    stone.block(c,s*(b-.48),-.48,-d/2,.96,h+.48,d-1.9,f)
    stone.block(0x664547,s*(b-.34),-.42,-d/2,.98,.96,d+.26,f)
    stone.block(0x785251,s*(b*.5+.53),-.3,.15,b-1.36,.84,.54,f)
    for(const z of [-.21,1-d]) {
      const m=matrix(frame(f,s*(b-.38),0,z))
      w.put('buttress-porphyry',m.scale(new Vector3(1,h/6,1)),p=>{
        p.block(0x683a40,0,-.24,0,1.47,.94,1.85)
        p.band(0x965a52,[[-.6,.78],[.6,.78],[.6,-.78],[-.6,-.78]].map(([x,z])=>[x,.7,z]),
          [[-.42,.49],[.42,.49],[.42,-.49],[-.42,-.49]].map(([x,z])=>[x,5.64,z]))
        p.block(0xb99472,0,5.64,0,1.23,.36,1.46)
      })
    }
  }
  stone.block(0xac8067,0,h-.43,-d/2,2*b+.47,.48,d+.6,f)
  hip(roof,centre,central?0x403546:i%2?0x483945:0x57434d,h, b+.68,d/2+.7,central?5.9:1.77+i%3,b*.67)
  if(i%3===1 || central) {
    const lid=central?5.9:1.77+i%3
    for(const s of sides) {
      roof.block(0x593d42,s*(b+.46),h-.62,-d/2,.71,2.46,d+1.2,f)
      for(const z of [-.23,-d+.23]) {
        const x=s*(b-.35)
        stone.lathe(0x986554,x,z,[[h,1.04],[h+1.88,1.06],[h+2.09,1.2],[h+2.25,1.12],
          [h+lid*.6+3,.44],[h+lid+3.25,.25]],4,f)
        stone.lathe(0xbc8a66,x,z,[[h+1.77,1.22],[h+2.17,1.27]],4,f)
      }
    }
  } else if(i%3===2) {
    for(const s of sides) stone.block(0xb17d63,0,h+.29,s===1?.41:-d-.41,2*b+1.7,.62,.81,f)
  }
  // The slits are set back inside the tall false walls of the vault.
  for(const s of sides) {
    for(const z of [-d*.29,-d*.63]) {
      const side=frame(f,s*b,0,z,s*pi/2)
      w.put('slit-porphyry',matrix(side),p=>{
        for(const k of sides) p.block(0x693c42,k*.76,-.39,.13,.69,4.26,.77)
        p.block(0xb58778,0,3.83,.18,2.45,.45,.86)
        p.block(0x67474a,0,-.42,.19,1.29,2.09,.53)
        p.block(0x2b1a2b,0,1.66,.043,.93,2.17,.11)
      })
    }
    const x=s*(central?2.69:1.65),y=central?3.3:2.22
    stone.block(0x473643,x,y-.28,.38,.7,.26,.82,f)
    w.put('lantern-bronze',matrix(frame(f,x,y,.55)),p=>{
      p.lathe(0x513736,0,0,[[-.07,.33],[.11,.32],[.15,.23]],8)
      p.lathe(0x74513f,0,0,[[.73,.33],[.84,.35],[1.13,.08]],8)
      for(const s of sides) for(const t of sides) p.rod(0x49332c,[s*.18,.12,t*.18],[s*.19,.76,t*.19],.04)
    })
    const lit=central || (i+s)%3===0
    const glass=lit?lamps:stone
    glass.lathe(lit?0xffb44b:0x382935,x,.55,[[y+.13,.23],[y+.74,.25]],8,f)
  }
  if(central) {
    for(const s of sides) {
      solid(w.body,s*3.57,-.45,-d/2,3.54,h,d,f)
      pier(w,frame(f,s*3.34,0,4.5),'tomb-porphyry',c,6.3,1.63)
      arch(stone,frame(f,s*3.34,0,2.35,pi/2),c,1.68,4.23,.69,.66)
      stone.block(c,s*3.34,6.23,2.4,1.84,.52,5.9,f)
    }
    arch(stone,frame(f,0,0,4.5),0xc19a7e,2.58,5.67,1,.87)
    stone.block(0x4a3038,0,8.26,4.5,1.08,1.49,1.94,f)
    w.floor('bier-marble',0xd5ac8d,0,0,-1.67,4.9,1.24,2.6,f)
    hip(stone,frame(f,0,0,-1.67),0xae8877,1.24,2.61,1.41,.98,1.84)
    solid(w.body,0,0,-d/2,2*b,h,d-.66,f)
    for(const s of sides) {
      stone.lathe(0x71443d,1.18*s,-1.21,[[1.23,.41],[1.78,.36],[1.9,.42]],9,f)
    }
    const door=new Form()
    door.block(0x513338,0,.045,-.12,3.6,3.67,.27,f)
    for(const y of [.56,2.96]) door.block(0xa07b4c,0,y,.037,3.37,.18,.11,f)
    door.lathe(0xc69853,1.36,.16,[[1.26,.16],[1.49,.17]],8,f)
    w.effect('evening-oak',door,f(-1.8,0,0))
  } else solid(w.body,0,-.4,-d/2,b*2,h+.4,d,f)
  w.sky.box(c,0,-1,-d/2,b*2,h+1,d,f)
  hip(w.sky,centre,0x4a3544,h,b+.68,d/2+.7,central?5.9:1.77+i%3,b*.67)
}

export const bake=build(w=>{
  const lamps=new Form()
  crypt(w,at(0,0,-4),0,lamps)
  let i=1
  for(const s of sides) {
    for(const z of [-17,-4,13,26]) crypt(w,at(s*(z<0?12:6),0,z,-s*pi/2),i++,lamps)
    for(const x of [6,19]) crypt(w,at(s*x,0,-27),i++,lamps)
    for(const z of [12,26]) crypt(w,at(25*s,0,z,-s*pi/2),i++,lamps)
  }
  for(let j=0;j<20;j++) w.put('paving-flagstones',matrix(at(0,0,-2+2.15*j)),p=>{
    p.block(0x776166,0,-.23,0,4.52,.29,2.15)
  })
  w.effect('oil-flames',lamps)
  const level=landOf(w.ctx)
  planted(w.ctx,level,[...sides.flatMap(s=>[['cypress',s*7,49,.9],['cypress',s*7.6,57,1],['cypress',s*7,65,.82],['cypress',s*38,-8,1.05],['cypress',s*40,6,.9]] as const),
    ['thorn',-34,40,1],['thorn',41,31,.9],['thorn',-15,-41,1],['sedge',-9,45],['sedge',10,42],['sedge',-33,20],['sedge',33,-20]])
  furnish(w.ctx,level,[['cart',-8,40,.7],['bench',4.6,36,-Math.PI/2],['bench',-4.6,24,Math.PI/2],['tub',3.4,45],['tub',-3.4,45]])
  strewn(w.ctx,level,w.rng,34,()=>{ const a=6.283*w.rng(),r=46+44*w.rng(); return [r*Math.sin(a),r*Math.cos(a)] },x=>Math.abs(x)>4,.5)
})
