import { type Matrix4 } from 'three'
import { distance, streets } from './plan.ts'
import { random } from '../../core/random.ts'
import type { Vec3 } from '../../core/frames.ts'
import { materials } from '../../render/material-layout.ts'
import { Body, Carving, cloth, dark, iron } from '../_kit-basalt/carving.ts'
import { at, Units } from '../_kit-basalt/units.ts'
import { circle, Form, pose, tau, type Knot } from './form.ts'

export function beast(detail:boolean) {
  const f=new Form(), rnd=random('not even approximately men')
  const {cos,sin}=Math
  const side=detail?12:6
  // One uninterrupted bag of flesh, from the rump to the blind snout.
  const sections=[
    [-1.94,1.16,.16,.14],[-1.84,1.17,.68,.46],[-1.55,1.24,1.15,.81],
    [-1.11,1.29,1.42,1.04],[-.54,1.33,1.64,1.22],[0,1.36,1.58,1.23],
    [.55,1.39,1.39,1.07],[.8,1.48,1.32,1.02],[1.25,1.59,1.21,.84],
    [1.64,1.57,1.06,.59],[1.91,1.58,.76,.48],[2.04,1.56,.43,.33],[2.09,1.55,.08,.13],
  ]
  f.skin('fungus',.99,sections.map(([z,y,w,h])=>circle(2*side,a=>{
    const fold=1+.021*sin(9*a-1.8*z)+.014*cos(5*a+z)
    return [w*fold*sin(a),y-h*fold*cos(a),z]
  })),.33)
  f.bulb('fungus',.83,0,1.14,1.14,1.05,.62,.97,side)
  for(const k of [-1,1]) {
    f.bulb('fungus',.98,k*1.39,.91,-.84,.74,.86,1.04,side)
    f.tube('fungus',.84,[[k*1.58,.73,-.21,.44],[k*1.8,.43,-.67,.42],
      [k*1.99,.31,-1.23,.29],[k*2.14,.19,-1.55,.18]],side)
    f.tube('fungus',.84,[[k*2.14,.19,-1.55,.18],[k*2.08,.12,-.62,.14]],side)
    f.tube('fungus',.94,[[k*1.04,1.59,.77,.5],[k*1.52,1.15,.54,.42],[k*1.8,.81,.55,.32],
      [k*1.86,.64,.87,.32],[k*1.8,.57,1.14,.36],[k*1.65,.41,1.5,.27],[k*1.48,.19,1.92,.18]],side)
    f.bulb('fungus',.9,k*1.49,.154,1.97,.39,.16,.35,side)
    if(!detail) continue
    for(let i=-2;i<=2;i++) {
      const x=k*(1.52+i*.13), d=2.83-.13*Math.abs(i)
      f.tube('fungus',.97,[[x,.17,2,.096],[x+.09*i,.12,2.32,.08],
        [x+.15*i,.16,d-.24,.061],[x+.19*i,.044,d,.057]])
      f.bulb('fungus',.99,x+.19*i,.06,d,.09,.059,.13,8)
      f.tube('fungus',.76,[[k*2.06,.15,-.71,.12],[k*(2.17+i*.18),.075,-.32,.086],
        [k*(2.33+i*.22),.056,.21-.06*Math.abs(i),.056]])
    }
    for(let i=0;i<5;i++) {
      const x=k*(1.54+.075*i)
      f.tube('fungus',.76,[[x*.77,1.89-.061*i,.11,.081],[x,1.52-.068*i,-.37,.093],
        [x*1.04,1.34-.074*i,-.81,.075],[x*.78,1.02,-1.44,.037]],8)
    }
  }
  if(detail) for(let j=0;j<74;j++) {
    const [z,y,w,h]=sections[2+Math.floor(rnd()*6)],a=rnd()*2.7-1.35,r=.036+.116*rnd()
    f.bulb('fungus',.89,w*sin(a),y+h*cos(a)-r*.57,z+rnd()*.27,r,r,r*1.26,7)
  }
  f.mark=1
  for(let i=0;i<(detail?41:16);i++) {
    const a=i*2.39996,r=Math.sqrt((i+.5)/(detail?41:16)), x=.62*r*cos(a),y=1.55+.33*r*sin(a)
    const roll=rnd()*tau, reach=.34+rnd()*.5
    const path:Knot[]=Array.from({length:detail?10:5},(_,j)=>{
      const t=j/(detail?9:4)
      return [x*(1+.58*t)+.11*t*sin(roll+t*5),y-.41*t*t+.15*t*cos(roll+t*5),1.88+reach*t,.103-.082*t]
    })
    f.tube('fungus',.74,path,detail?8:5)
  }
  return f.geometry()
}

export function bearer() {
  const wrap=new Carving()
  new Units(wrap,new Body()).stranger(at([0,0,0]))
  const g=wrap.geometry().scale(.94,.92,.94)
  const {color,uv,inkTone}=g.attributes
  for(let i=0;i<color.count;i++) {
    const k=Math.floor(uv.getY(i)), value=k===dark?.03:k===cloth?.47:.93
    color.setXYZ(i,value,value,value)
    inkTone.setX(i,materials[k===iron?'leather':'wool'].layer)
  }
  return g
}

export function torch(far:boolean) {
  const f=new Form()
  if(far) {
    f.turn('iron',.42,0,0,[[-.1,.11],[2.24,.12],[2.59,.29]],6)
  } else {
    f.turn('iron',.7,0,0,[[-.16,.29],[.28,.29],[.35,.21],[.4,.16],[.53,.12],[.63,.078],
      [2.14,.091],[2.21,.17],[2.25,.16],[2.27,.23],[2.58,.28],[2.62,.26],[2.63,.19]])
    for(let i=0;i<6;i++) {
      const a=i*tau/6,x=Math.cos(a),z=Math.sin(a)
      f.tube('iron',.85,[[.13*x,2.15,.13*z,.045],[.28*x,2.42,.28*z,.053],[.32*x,2.8,.32*z,.024]],5)
    }
  }
  return f.geometry()
}

export function procession() {
  const torches:Matrix4[]=[],bearers:Matrix4[]=[], lamps:Vec3[]=[]
  const beasts=[pose(47,.04,-57.18,-1.16,.92),pose(27,.04,53.1,2.84),pose(-85,.04,-50.84,1.91,.88),
    pose(-107.2,.04,19,-.12,.77),pose(-52.3,.04,-104.9,2.89,.97)]
  function light(x:number,z:number,angle:number,man:boolean) {
    if(distance(x,z,streets)<1.35 || beasts.some(m=>Math.hypot(x-m.elements[12],z-m.elements[14])<3.1)) return
    const s=man?.8:1
    torches.push(pose(x,.04,z,angle,s))
    lamps.push([x,.04+s*2.85,z])
    if(man) bearers.push(pose(x-.34*Math.sin(angle),.04,z-.34*Math.cos(angle),angle))
  }
  for(const side of [-1,1]) {
    light(-4.67,side*2.62,0,false)
    for(let i=0;i<11;i++) light(-60+side*3.6,-7.2-i*9.6,-side*Math.PI*.5,i%3!==2)
    for(let i=0;i<7;i++) light(-12-i*8.3,side*3.86,side>0?Math.PI:0,i%3===2)
    for(const z of [-54,50]) {
      for(let i=0;i<12;i++) light(-143+i*14,z+side*3.9,side>0?Math.PI:0,false)
      for(let i=0;i<4;i++) light(21+i*15,z+side*5,side>0?Math.PI:0,i===2 && side>0)
    }
    for(const x of [-144,-104,-12]) for(let i=0;i<7;i++) light(x+side*3.9,-97+i*31,-side*Math.PI*.5,false)
    for(const x of [-137,-115,-89,-67,-46,-25,-3]) light(x,side*103,0,false)
  }
  return {torches,bearers,beasts,lamps}
}

// Only the direct red light is stored. Height falloff is evaluated on the actual face.
export function embers(lamps:Vec3[]) {
  const side=480, data=new Uint8Array(side*side*4)
  for(let i=0;i<lamps.length;i++) {
    const [x,y,z]=lamps[i]
    const cx=2*(x+156),cz=2*(z+120)
    for(let v=Math.ceil(cz-18);v<cz+18;v++) for(let u=Math.ceil(cx-18);u<cx+18;u++) {
      const dx=cx-u-.5,dz=cz-v-.5,d=Math.hypot(dx,dz)
      const k=(v*side+u)*4
      const glow=255*(1-d/12)**2
      if(d>=12||glow<=data[k]) continue
      data[k]=glow
      data[k+1]=128+7*dx
      data[k+2]=128+7*dz
      data[k+3]=y*64
    }
  }
  return data
}
