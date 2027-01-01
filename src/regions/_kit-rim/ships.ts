import { Matrix4 } from 'three'
import { at, frame, matrix, solid, type Form, type Frame, type P, type Works } from './model.ts'
import { sides } from './plan.ts'

export function hull(p:Form) {
  const edge=(i:number,k:number):P=>{
    const t=i/9,sheer=t*t*(.94+1.37*t*t)
    const [u,y]=[[-.23,-1.57],[-.76,-1.09],[-1,-.03],[-1.03,1.52],[-1.08,1.74],
      [-1.09,1.99],[-1.02,2.06],[1.02,2.06],[1.09,1.99],[1.08,1.74],[1.03,1.52],
      [1,-.03],[.76,-1.09],[.23,-1.57]][k]
    return [u*(2.64-2.52*Math.abs(t)**2.35),y+sheer,10.2*t]
  }
  for(let i=-9;i<9;i++) for(let j=0;j<14;j++) {
    const k=(j+1)%14,a=edge(i,j),b=edge(i+1,j),c=edge(i+1,k),d=edge(i,k)
    const col=j===6?0x855e42:j===4||j===8?0xc78f57:j===3||j===9?0x563c36:0x886e56
    p.face(col,[a,b,c])
    p.face(col,[c,d,a])
  }
  for(const s of sides) {
    p.rod(0x5a3324,[0,.3,s*9.4],[0,5.6,s*11.1],.29)
    p.rod(0x876045,[0,5.6,s*11.1],[0,6.47,s*10.68],.26)
    p.rod(0x97603b,[0,6.47,s*10.68],[0,6.16,s*10.05],.22)
    for(let i=-7;i<=7;i+=2) {
      const [x,y,z]=edge(i,s===1?7:6)
      p.block(0x573729,x,y-.08,z,.2,.85,.25)
      const b=edge(i+2,s===1?7:6)
      p.rod(0x965f39,[x,y+.68,z],[b[0],b[1]+.68,b[2]],.106)
    }
  }
  p.block(0x654232,0,1.96,3.69,3.51,1.9,3.24)
  p.block(0x392939,0,3.86,3.69,3.92,.37,3.71)
  p.lathe(0x634632,0,-1,[[1.81,.43],[3,.38],[15.1,.21],[17.61,.14]],8)
  p.rod(0x64402e,[-7,13.05,-1],[7,13.05,-1],.19)
  for(const s of sides) {
    p.cable(0x594843,[0,16,-1],[0,4.3,s*10],.61,.07)
    p.cable(0x594843,[s*6.9,13,-1],[0,16,-1],.22,.07)
    for(const z of [-4,0,5.5]) p.cable(0x514438,[s*2.36,2.41,z],[0,14,-1],.58,.061)
  }
}

function drape(p:Form) {
  for(let i=-6;i<6;i++) {
    const row=(j:number):P[]=>{
      const y=12.81-.51*Math.cos(j*.94)**2
      return [[.33,.31],[.71,-.4],[.46,-.86],[-.26,-1.21],[-.49,-.56],[-.42,.16]]
        .map(([z,h])=>[j,y+h,-1+z])
    }
    p.band(0xf0dab1,row(i),row(i+1),false)
    if(i%2===0) p.rod(0x846553,[i,13.16,-.54],[i,11.33,-.69],.082)
  }
}

export function vessel(w:Works,f:Frame,lamps:Form,ice:boolean) {
  w.put('architecture-hull-timber',matrix(f),hull)
  w.put('cloth-sail-wool',matrix(f),drape)
  for(const s of sides) {
    lamps.lathe(0xffac46,0,7.51*s,[[3.31,.38],[3.43,.43],[4.28,.39]],8,f)
    w.put('architecture-lamp-bronze',matrix(frame(f,0,3.27,s*7.51)),p=>{
      p.lathe(0x865636,0,0,[[-.72,.21],[-.02,.45],[.14,.49]],8)
      p.lathe(0x905637,0,0,[[1,.57],[1.11,.55],[1.51,.12]],8)
    })
  }
  w.sky.lathe(0x79553e,0,-1,[[-1,.34],[17,.21]],6,f)
  w.sky.box(0x462b25,0,-1,0,4.47,3.86,18.2,f)
  w.sky.box(0xbda279,0,11.7,-1,13,1.36,.86,f)
  for(const j of [-2,-1,0,1,2]) solid(w.body,0,-1.52,j*4,5.36-.72*j*j,3.66+.22*j*j,4,f)
  if(!ice) return
  const coat=w.part('ice-snow')
  coat.block(0xcddbdd,0,4.21,3.69,3.93,.26,3.72,f)
  for(const s of sides) {
    coat.block(0xdde8e7,0,2.04,1.17*s,4.97,.23,2.31,f)
    coat.block(0xd5e3df,3.45*s,13.16,-1,6.81,.22,.43,f)
  }
}

export function inverted(x:number,z:number,yaw:number,size:number):Frame {
  const m=matrix(at(x,-5.3,z,yaw)).multiply(new Matrix4().makeRotationZ(Math.PI))
  return (u,h,v)=>[m.elements[0]*u*size+m.elements[8]*v*size+x,-5.3-h*size,m.elements[2]*u*size+m.elements[10]*v*size+z]
}
