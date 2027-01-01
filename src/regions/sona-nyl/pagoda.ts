import { Form, pose, sides, tau, type P } from '../_kit-coast/form.ts'

const eaves=0x295164, pearl=0xffedd2, apricot=0xd88a54, lacquer=0x8f4841, gold=0xf4be6b

function roof(m:Form,inlay:Form,y:number,w:number,top:boolean,ink:number) {
  const h=top?4.5:2.5, r=top?.31:w*.5
  const at=(u:number,v:number):P=>{
    const x=u*2-1,z=w+(r-w)*v
    return [x*z,y+1.63*Math.pow(x,6)*(1-v)+h*(.09*v+.91*v*v),z]
  }
  for(let i=0;i<4;i++) {
    const side=pose(0,0,0,i*tau/4)
    m.at(side,()=>{
      m.patch(ink,10,5,at,.5)
      m.patch(apricot,10,1,(u,v)=>{
        const [x,b,z]=at(u,0)
        return [x,b-.42*(1-v),z]
      })
      m.patch(lacquer,10,3,(u,v)=>{
        const [x,b,z]=at(1-u,v)
        return [x,b-.42,z]
      })
      m.rod(gold,at(0,0),at(0,1),.16,.088)
    })
    inlay.at(side,()=>{
      for(let j=1;j<18;j++) inlay.tube(0x52878a,Array.from({length:6},(_,k)=>at(j/18,k/5)),()=>.047,4)
      inlay.tube(gold,Array.from({length:17},(_,k)=>at(k/16,0)),()=>.072,5)
      inlay.tube(gold,[[w-.9,y+.54,w-.86],[w,y+1.63,w],[w+.35,y+2.29,w+.36]],t=>.21-.16*t,7)
      for(let j=-3;j<=3;j++) {
        const x=w*j/5
        inlay.box(apricot,x,y-1.02,w*.6,.25,.29,w*.49)
        inlay.box(lacquer,x,y-1.38,w*.57,.42,.36,w*.34)
      }
    })
  }
}

export function pagoda(high:boolean) {
  const shell=new Form('silk'), detail=new Form('eave bells'), body=new Form('pavilion')
  const w=high?10:8
  const ink=high?0x346884:eaves
  const n=high?3:2
  shell.box(0xb5a3a4,0,-1.55,0,1.63*w,1.655,1.63*w)
  body.box(0,0,-1.55,0,1.63*w,1.655,1.63*w)
  for(let i=0;i<n;i++) {
    const r=w*(1-.149*i), y=6.21+4.16*i
    roof(shell,detail,y,r,i===n-1,ink)
    shell.box(lacquer,0,y-1.46,0,r*1.31,.71,r*1.31)
    shell.box(pearl,0,y-.78,0,r*1.29,.89,r*1.29)
    if(i) shell.box(0x35384c,0,y-4.03,0,r*.94,3.79,r*.94)
    for(let j=0;j<4;j++) {
      const turn=pose(0,0,0,tau*j/4)
      shell.at(turn,()=>{
        if(!i) for(const x of [-w*.6,0]) {
          if((high||!(j%2)) && x===0) continue
          shell.turn(lacquer,x,w*.6,[[.105,.49],[.76,.41],[1,.29],[4,.27],[4.81,.49]],8)
          shell.turn(apricot,x,w*.6,[[.105,.51],[.48,.54],[.74,.46]],8)
          body.at(turn,()=>body.rod(0,[x,.105,w*.6],[x,4.97,w*.6],.38,.26))
        }
        else for(let k=-3;k<=3;k++) {
          const x=k*r*.143
          shell.box(k%2?lacquer:pearl,x,y-3.29,r*.487,.16,1.88,.31)
        }
        shell.box(apricot,0,y-1.08,r*.66,1.42*r,.24,.29)
      })
      detail.at(turn,()=>{
        for(const s of sides) for(let j=0;j<4;j++)
          detail.box(gold,s*r*.534,y-1.42-j*.18,r*.59,1.59-j*.32,.18,.57)
      })
    }
  }
  const y=6.21+4.16*(n-1)+4.22
  shell.turn(gold,0,0,[[y,.46],[y+.48,.78],[y+1.32,.31],[y+1.51,.54],[y+2,.22],[y+3.4,.053]],9)
  body.box(0,0,4.75,0,1.26*w,1.64,1.26*w)
  return {shell,detail,body}
}
