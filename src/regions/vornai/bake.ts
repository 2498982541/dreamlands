import { at, build, frame, matrix, solid, type Frame, type P, type Works } from '../_kit-rim/model.ts'
import { bay, chimney } from '../_kit-rim/house.ts'
import { pi, sides } from '../_kit-rim/plan.ts'
import { cottages } from './site.ts'
export { inputs } from '../_kit-rim/model.ts'

function gable(w:Works,f:Frame,b:number,d:number,h:number,rise:number,i:number) {
  const straw=w.part('architecture-roof-thatch')
  const wood=w.part('architecture-cottages-timber')
  const c=[0x927157,0x62483e,0x755d56][i%3]
  const end=(u:number,s:number)=>s*(b+.82)*(1-u)+Math.sin(pi*u)*(i%3-1)*.56
  for(const s of sides) {
    const row=(u:number,z:number):P=>{
      const y=h-.43+rise*(.1+.9*u)**1.41-.29*Math.sin(u*pi)
      return f(end(u,s),y+(z<0?.13:0)*u,z)
    }
    for(let j=0;j<6;j++) {
      const a=row(j/6,.92),b=row(j/6,-d-1),e=row((j+1)/6,-d-1),g=row((j+1)/6,.92)
      const q=s>0?[a,b,e,g]:[b,a,g,e]
      const underside=q.map(([x,y,z]):P=>[x,y-.43,z])
      straw.band(c,underside,q)
    }
    const corner=f(s*(b+.71),h-.59,.94),ridge=f(0,h+rise-.41,.94)
    wood.rod(0x392723,corner,ridge,.156,7)
    wood.rod(0x8f7151,f(s*b,h+.06,.18),f(s*.21,h+rise-.72,.18),.13,6)
  }
  for(const s of sides) {
    const g=frame(f,0,0,s===1?0:-d,s===1?0:pi)
    wood.face(0x493530,[g(-b,h,0),g(b,h,0),g(0,h+rise-.48,0)])
    wood.block(0x261c21,0,h-.25,0,2*b+.4,.25,.45,g)
    wood.block(0x815f44,0,h,0,.34,rise-.53,.36,g)
  }
  wood.block(0x593b32,0,h+rise-.5,-d/2,.64,.39,d+2.16,f)
  w.sky.face(c,[f(-b,h,0),f(b,h,0),f(0,h+rise,0)])
  for(const s of sides) {
    const a=f(-s*b,h,-d),e=f(-s*b,h,0)
    const u=f(0,h+rise,0),v=f(0,h+rise,-d)
    w.sky.face(c,s===1?[a,e,u,v]:[e,a,v,u])
  }
}

function cabin(w:Works,i:number) {
  const [x,z,width,d]=cottages[i],b=width/2
  const f=at(x,0,z),wood=w.part('architecture-cottages-timber')
  const open=i===5
  const h=open?4.18:3.12+i%3*.26,rise=(3.9+i*5%4*.76),c=i%2?0x937058:0x795949
  bay(w,f,wood,c,width*.4,open?4.18:h,open?'walk':'door')
  for(const s of sides) {
    bay(w,frame(f,s*width*.35,0,0),wood,c,width*.3,h,'light')
    const end=frame(f,s*b,0,-d/2,s*pi/2)
    bay(w,end,wood,c,d,h,'light')
    w.part('architecture-base-dryStone').block(0x513c38,s*b,-.61,-d/2,.55,1,d+.6,f)
    wood.block(0x4e3426,s*(open?2.17:b*.22),-.25,0,.33,h+.41,.54,f)
    w.part('architecture-base-dryStone').block(0x756255,s*width*.35,-.54,.07,.3*width,.99,.47,f)
    for(const z of [-d,0]) wood.block(0x403332,s*b,-.19,z,.39,h+.31,.48,f)
    if(open) solid(w.body,s*(b+1.8)/2,-.31,0,b-1.8,3.9,.68,f)
  }
  if(i%3===2 || open) {
    const awning=frame(f,0,h-.24,0)
    const reach=open?3.91:2.55
    for(const s of sides) {
      pierPost(w,frame(f,s*reach,0,2.32),h)
      wood.rod(0x593323,f(reach*s,1.91,2.32),f(reach*s,h-.16,.17),.17)
    }
    wood.block(0x673f35,0,-.07,1.31,2*reach+.56,.23,2.74,awning)
    wood.block(0x8d563a,0,-.29,2.43,2*reach+.7,.24,.52,awning)
  }
  wood.block(c,0,-.38,-d,width,h+.38,.77,f)
  if(open) {
    solid(w.body,0,-.55,-d,width,h+.55,.77,f)
    for(const s of sides) solid(w.body,s*b,-.55,-d/2,.65,h+.55,d,f)
    w.floor('architecture-floor-oak',0x835e45,0,-.49,-d/2,width,.56,d,f)
  } else solid(w.body,0,-.37,-d/2,width,h+.37,d,f)
  const bed=frame(f,b*.51,0,1.85-d)
  w.put('architecture-bed-oak',matrix(bed),p=>{
    p.block(0x51392e,0,.19,0,1.73,.27,3.16)
    p.block(0x4a302d,0,.14,-1.48,1.77,1.17,.23)
    for(const s of sides) for(const u of sides) p.block(0x50382d,s*.76,0,1.39*u,.18,.68,.21)
  })
  w.put('cloth-bed-wool',matrix(bed),p=>{
    p.block(0x927964,0,.46,.29,1.75,.27,2.56)
    p.block(0xd9c5ab,0,.46,-1.1,1.43,.37,.69)
  })
  solid(w.body,0,.08,0,1.71,.57,3.1,bed)
  gable(w,f,b,d,h,rise,i)
  chimney(w,frame(f,-b*.52,h-1,-d*.72),rise+.62)
  w.sky.box(c,0,-1,-d/2,width,h+1,d,f)
}

function pierPost(w:Works,f:Frame,h:number) {
  w.put('architecture-post-oak',matrix(f),p=>{
    p.lathe(0x69402e,0,0,[[-.42,.23],[.36,.26],[.49,.19],[3.04,.18]],8)
  })
  w.part('architecture-cottages-timber').block(0x4b342e,0,2.9,0,.44,h-2.9,.53,f)
  solid(w.body,0,0,0,.41,h,.41,f)
}

function bells(w:Works,a:P,b:P) {
  const rope=w.part('cloth-alarm-wool')
  rope.cable(0xc49d70,a,b,.82,.068)
  const f=at((a[0]+b[0])/2,(a[1]+b[1])/2-.82,(a[2]+b[2])/2)
  w.put('architecture-bell-bronze',matrix(f),p=>{
    p.lathe(0xdba354,0,0,[[-.23,.12],[.09,.109],[.14,.069]],7)
    p.hollow(0xd49b45,0,0,[[-.92,.42],[-.84,.49],[-.8,.44],[-.58,.29],[-.33,.25],[-.21,.14],
      [-.18,.06],[-.34,.07],[-.7,.2],[-.92,.37],[-.92,.42]],12)
    p.lathe(0x71442e,0,0,[[-1.08,.07],[-.98,.12],[-.93,.06],[-.41,.05]],8)
  })
}

export const bake=build(w=>{
  const wood=w.part('architecture-cottages-timber')
  function post(x:number,h:number,z:number):P {
    wood.lathe(0x84664d,x,z,[[-.74,.29],[.63,.23],[h+.28,.16]],8)
    solid(w.body,x,-.41,z,.39,h+.63,.39)
    return [x,h,z]
  }
  const poles=cottages.map(([x,z],i):P=>{
    cabin(w,i)
    const u=x+cottages[i][2]*.42
    const h=5.46+i%3*.46
    const pole=post(u,h,Math.max(z+1.6,i<4?-19:i<8?.61:22.85))
    wood.rod(0x624634,[u,3,z],[u,h-.69,pole[2]],.16)
    return pole
  })
  for(const [i,j] of [[0,1],[2,3],[4,5],[5,6],[6,7],[8,9],[9,10]])
    bells(w,poles[i],poles[j])
  const link=post(4.3,6.15,-22)
  bells(w,link,poles[1])
  bells(w,link,poles[2])
  const flank=[3,7,10].map(i=>post(37.6,6.34,poles[i][2]))
  for(const [i,j] of [3,7,10].entries()) bells(w,poles[j],flank[i])
  bells(w,flank[0],flank[1])
  bells(w,flank[1],flank[2])
})
