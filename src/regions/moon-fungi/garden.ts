import type { Matrix4 } from 'three'
import { random } from '../../core/random.ts'
import { circle, Form, pose, tau } from '../moon-city/form.ts'
import { distance, ground, paths, type Point } from '../moon-city/plan.ts'

const {cos,sin,hypot}=Math

export function mushroom(type:number,level:number) {
  const f=new Form(),n=[40,16,8,5][level]
  const profile=[
    [[-.36,.16],[.09,.18],[.27,.112],[.75,.088],[.85,.12],[.91,.26],[.884,.48],[.76,.69],
      [.83,.678],[1,.62],[1.16,.5],[1.265,.31],[1.29,.11]],
    [[-.36,.128],[.17,.12],[.52,.084],[.78,.143],[.87,.26],[.91,.34],[1.05,.58],[1.26,.71],
      [1.3,.69],[1.18,.52],[1.06,.3],[.94,.145],[.89,.061]],
    [[-.25,.14],[.13,.24],[.36,.14],[.59,.12],[.64,.235],[.59,.34],[.52,.39],[.49,.48],
      [.69,.44],[.96,.36],[1.16,.23],[1.32,.12],[1.36,.05]],
  ][type]
  const rows=profile.map(([h,r],i)=>circle(n,(a,j)=>{
    const fold=.042*sin(5*a+type)+.017*cos(3*a-4*r)+.009*cos(9*a+type)
    const plate=Math.min(1,r*2.35)
    const gill=i>3&&i<8&&level===0&&j%2
    const w=r*(1+plate*fold)+(gill?.023:0)
    return [w*sin(a)+.146*sin(3*h+type),h+plate*(.084*sin(a)+fold)-(gill?.054:0),w*cos(a)]
  }))
  f.skin('fungus',.92,level===3?[rows[0],rows[3]]:rows.slice(0,4),.6)
  f.mark=1
  if(level<2) f.skin('fungus',.81,rows.slice(3,8),.68)
  else f.skin('fungus',.67,[rows[3],rows[7]],.4)
  f.skin('fungus',1,level<2?rows.slice(7):level===2?[rows[7],rows[10],rows[12]]:[rows[7],rows[12]],.49)
  f.cap('fungus',1,rows[12])
  return f.geometry()
}

export function tree(level:number) {
  const rnd=random('gourd of moon wine')
  const tree=new Form()
  const sides=[13,8,6][level]
  const t='deadBark'
  tree.tube(t,1,[[0,-5,0,1.9],[-.11,.34,0,1.5],[.13,1.95,.14,.84],[.59,3.8,.38,.69],
    [.19,5.2,.24,.63],[-.27,6.4,.15,.89]],sides)
  for(let i=0;i<9;i++) {
    const a=tau*i/9+1.1,dx=sin(a),dz=cos(a)
    if(level<2) tree.tube(t,.96,[[dx*4.33,-1.94,dz*4.22,.24],[3.64*dx,-.16,3.64*dz,.31],
      [dx*2.24,.17,dz*2.12,.52],[dx*.78+.23,1.16,dz*.67,.57],[dx*.43+.35,3.6,dz*.51+.3,.26]],sides-2)
    const h=6.44+rnd()*1.35
    const x=dx*3.42-.18,z=dz*3.35+.18
    tree.tube(t,1,[[.34,3.56,.38,.48],[-.29+.55*dx,5.8,dz*.6,.49],
      [x*.52,h-.78,z*.52,.41],[x*.86,h-.3,z*.73,.3],[x,h+.53,z,.22]],sides)
    for(const k of [-1,1]) {
      const b=a+.63*k, r=1.51+1.65*rnd()
      const u=x+r*sin(b),v=z+r*cos(b),y=h+1.6+rnd()
      tree.tube(t,1,[[x*.92,h-.03,z*.86,.26],[x,h+.51,z,.24],
        [u-.86*sin(b),y-.89,v-.76*cos(b),.173],[u,y,v,.109]],level===2?4:6)
      if(level===2) continue
      for(const s of [-1,0,1]) {
        const c=b+s*1.1,xx=u+1.24*sin(c),zz=v+1.32*cos(c)
        const tip=y+.87+.37*rnd()
        tree.tube(t,.99,[[u-.34*sin(b),y-.34,v-.29*cos(b),.13],[u,y,v,.121],
          [xx-.34*sin(c),tip-.56,zz-.29*cos(c),.083],[xx,tip,zz,.041]],5)
        if(level===0) for(const sign of [-1,1]) {
          const d=c+.9*sign
          tree.tube(t,.94,[[xx-.35*sin(c),tip-.54,zz-.31*cos(c),.069],
            [xx+.46*sin(d),tip+.14,zz+.46*cos(d),.044],[xx+.62*sin(d),tip+.64,zz+.62*cos(d),.028]],4)
        }
      }
    }
  }
  return tree.geometry()
}

// Each fall consists of two large bedded fragments and their smaller chips.
export function rubble(k:number,level:number) {
  const rnd=random('ejecta'+k)
  const f=new Form()
  for(let j=0;j<(level===0?11:level===1?4:2);j++) {
    const r=j===0?1:j===1?.53:.09+.18*rnd()
    const x=j?rnd()*3-1.5:0,z=j?rnd()*2.8-1.4:0
    const angle=rnd()*5, tall=.61+.78*rnd()
    const rows=[[-1,.72],[.06,.98],[.26,1],[.47,.93],[.54,.78],[.79,.71],[.87,.56],[.92,.31]]
    const shape=rows.map(([v,w],i)=>circle([14,9,6][level],a=>{
      const rough=.074*sin(3*a+angle)+.086*cos(5*a-angle)+.06*sin(7*a+2*v)
      const b=w+rough+.062*sin(i*.71+3*a)
      return [x+r*(b*sin(a)+.3*v),r*tall*(v+.19*rough+.117*sin(a+angle)),z+.81*r*b*cos(a)]
    }))
    f.skin('granite',.7,level===0&&j<3?shape:[shape[0],shape[2],shape[5],shape[7]],.33)
    f.cap('granite',.62,shape.at(-1)!)
  }
  return f.geometry()
}

export function scatter(homes:Point[]) {
  const rnd=random('crops of the far side')
  const fungi:Matrix4[][]=[[],[],[]],rocks:Matrix4[][]=Array.from({length:5},()=>[])
  const trees:Matrix4[]=[],trunks:Point[]=[]
  const free=(x:number,z:number,r:number)=>!homes.some(([a,b])=>hypot(x-a,z-b)<r+7.4)
  const nearCrest=(x:number,z:number)=>hypot(x-104,z+334)<64
  const place=(x:number,z:number,s:number)=>pose(x-780,ground(x,z)-80,z+620,rnd()*tau,s,s*(.78+.5*rnd()))
  for(const [x,z,s] of [[67,-381,2.2],[146,-386,2.6],[53,-364,1.6],[159,-329,1.8],[3,-193,1.9],[65,-210,1.8]]) {
    trees.push(place(x,z,s))
    trunks.push([x,z])
  }
  for(let i=0;i<285;i++) {
    const x=rnd()*967-60,z=-161-rnd()*500
    if(distance(x,z)<13||!free(x,z,5)||nearCrest(x,z)||ground(x,z)<9) continue
    if(trunks.some(([a,b])=>hypot(x-a,z-b)<21)) continue
    trees.push(place(x,z,.8+1.4*rnd()))
    trunks.push([x,z])
  }
  for(let i=0;i<1120;i++) {
    const x=rnd()*968-55,z=rnd()*-576-124
    const d=distance(x,z),r=.38+rnd()**3*(d<26?2.8:8.2)
    if(d<r*2+3.4||!free(x,z,r)||nearCrest(x,z)||ground(x,z)<-.8) continue
    rocks[i%5].push(place(x,z,r))
  }
  function patch(x:number,z:number,size:number,n:number) {
    if(nearCrest(x,z)||!free(x,z,0)||ground(x,z)<2) return
    const kind=Math.floor(rnd()*3)
    for(let j=0;j<n;j++) {
      const a=tau*rnd(),d=j===0?0:rnd()*size*2.3
      const u=x+sin(a)*d,v=z+cos(a)*d
      const s=j?size*(.17+.47*rnd()):size
      if(distance(u,v)<1.22*s) continue
      fungi[kind].push(place(u,v,s))
    }
  }
  for(const path of paths) for(let i=1;i<path.length;i++) {
    const [a,b]=path[i-1], dx=path[i][0]-a,dz=path[i][1]-b
    const length=hypot(dx,dz)
    for(const sign of [-1,1]) for(let d=0;d<length;d+=1.12+1.6*rnd()) {
      const lateral=sign*(2.66+8*rnd()**2)
      patch(a+(dx*d+dz*lateral)/length,b+(dz*d-dx*lateral)/length,.43+1.69*rnd()**2,5)
    }
  }
  for(let i=0;i<1850;i++) {
    const x=rnd()*921-45,z=-163-rnd()*501
    if(distance(x,z)<65) patch(x,z,.69+2.3*rnd()**2,5)
  }
  for(const [x,z] of [[25,-198],[77,-188],[34,-261],[703,43],[747,69],[772,-618],[804,-652]]) {
    for(let i=0;i<109;i++) patch(x+68*rnd()-34,z+56*rnd()-28,.55+1.44*rnd(),4)
  }
  return {trees,trunks,rocks,fungi}
}
