import { Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import type { Vec3 } from '../../core/frames.ts'
import { pose, tau } from '../hatheg-kla/paint.ts'
import { clay, cream, dark, gilt, Mason, soot, trade, wood } from './workshop.ts'
import type { Town } from './plan.ts'

function temple(g:Mason,shell:Mason,glass:Mason,far:Mason){
  const {tile,wall,dust}=trade.ilarnek
  for(const z of [-8.6,8.6]){
    const end=new Mason()
    end.arch(0,6.7,0,9.5,4.7,.97,2,wall,21)
    end.arch(0,6.7,1.9,9.4,4.7,.34,.33,tile,21)
    for(const s of [-1,1]){
      const x=s*7.5
      const left=x-2.73,right=x+2.73
      end.quad([right,.93,-1.9],[left,.93,-1.9],[left,10.8,-1.9],[right,10.8,-1.9],dust)
      for(const side of [-1,1]){
        const u=x+side*2.73
        end.quad([u,.93,.1+2*side],[u,.93,.1-2*side],[u,10.8,.1-2*side],[u,10.8,.1+2*side],dust)
      }
      for(let i=0;i<5;i++){
        const u=x+(i-2)*1.26
        end.quad([u-.21,.93,2.1],[u+.21,.93,2.1],[u+.21,10.8,2.1],[u-.21,10.8,2.1],dust)
        if(i<4)end.box(u+.63,.93,2.22,.84,9.87,.28,wall)
      }
      for(const [y,h,w,col] of [[0,.58,6,wood],[.55,.38,5.8,gilt],[10.8,.8,5.7,tile],[11.6,.58,6,cream],[12.13,.45,6.46,gilt]]){
        end.box(x,y,0,w,h,4.8,col)
      }
      for(let i=-2;i<=2;i++)end.box(x+i*1.26,12.57,.01,.81,1.28,4.32,wall)
      shell.box(x,-1,z,5.46,13.5,4,dust)
    }
    g.add(end,pose(0,0,z,z>0?0:Math.PI))
  }
  for(const s of [-1,1])for(let j=-1;j<=1;j++){
    const x=s*8.3,z=j*4.8
    g.turn(x,z,[[0,1.29],[.46,1.29,dust],[.79,1.04,gilt],[1.09,.84,tile],[7.7,.71,wall],
      [8.1,.82,gilt],[8.8,1.27,tile],[9.1,1.3,gilt],[9.4,1.16,cream]],12)
    g.box(x,9.32,z,2.57,.62,2.76,wood)
    shell.rod([x,0,z],[x,10,z],1.1,.86,wall,8)
    for(let i=0;i<8;i++){
      const a=tau*i/8,u=x+.76*Math.sin(a),v=z+.76*Math.cos(a)
      g.rod([u,1.08,v],[u,7.88,v],.09,.083,dust,5)
    }
  }
  for(let i=-3;i<=3;i++)g.box(0,9.85,i*2.57,18.6,.51,.47,wood)
  g.box(0,10.36,0,19.47,.55,20.1,dark)
  g.box(0,10.91,0,19.93,.62,20.3,tile)
  g.box(0,11.53,0,20.33,.53,20.9,gilt)
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    g.box(i*3.02,10.22,j*2.57,2.75,.22,1.97,tile)
    g.oval(i*3.02,10.16,j*2.57,.57,.15,.57,gilt,7,3)
  }
  for(const [j,[y,w,h]] of [[12,14.7,5.6],[17.6,10.3,5.9],[23.5,7.3,5.4]].entries()){
    g.box(0,y,0,w,h-.8,w,dust)
    g.box(0,y+h-.8,0,w+.53,.36,w+.53,tile)
    g.box(0,y+h-.44,0,w+.81,.32,w+.81,gilt)
    g.box(0,y+h-.12,0,w+1,.24,w+1,cream)
    far.box(0,y,0,w,h+.1,w,tile)
    const face=new Mason(),flame=new Mason()
    for(let i=-2+j;i<=2-j;i++) {
      const x=i*2.73
      face.window(x,y+.94,w/2,1.4,2.82,cream)
      flame.box(x,y+1,w/2+.079,1.38,2,.034,gilt)
    }
    for(const s of [-1,1])face.box(s*(w/2-.52),y+.04,w/2,.84,h-.88,.89,wall)
    for(let k=0;k<4;k++){
      const m=pose(0,0,0,k*tau/4)
      g.add(face,m)
      glass.add(flame,m)
    }
  }
  const cap=[[28.92,3.66],[29.5,3.63,wood],[29.7,3.94,gilt],[30.1,3.42,tile],
    [32.5,2.61,tile],[33.85,1.27,tile],[34.31,.47,gilt],[35.37,0,gilt]]
  g.turn(0,0,cap,16)
  far.turn(0,0,cap,8)
  for(const side of [-1,1]){
    g.box(side*5.9,0,0,1.9,.4,7.3,dust)
    g.box(side*5.9,.4,0,1.65,.66,6.7,tile)
    g.box(side*5.9,1.06,0,1.88,.21,6.98,cream)
    shell.box(side*5.9,0,0,1.84,1.26,7.25,dust)
    const paper=0xffe2a2
    for(let i=-4;i<=4;i++){
      const x=side*5.9,z=.725*i,y=1.47
      if(i===0){
        // The roll spills over the lip of the table.
        for(const t of [-1,1])g.rod([x-.82,1.4,z+.32*t],[x+.82,1.4,z+.32*t],.13,.13,paper,12)
        const curve=[[.83,1.317],[-.72,1.317],[-.94,1.263],[-1.05,1.06],[-1.1,.69],[-1.19,.61],[-1.32,.68]]
        for(let j=1;j<curve.length;j++){
          const [a,b]=curve[j-1],[c,d]=curve[j]
          g.quad([x+a*side,b,-side*.33],[x+c*side,d,-side*.33],[x+c*side,d,side*.33],[x+a*side,b,side*.33],paper)
        }
      }else{
        const w=.65+.17*Math.sin(7*i)
        g.rod([x-w,y,z],[x+w,y,z],.205,.205,paper,13)
        for(const t of [-1,1]){
          g.rod([x+t*w,y,z],[x+t*(w+.13),y,z],.071,.071,gilt,9)
          g.rod([x+t*.27,y,z],[x+t*.34,y,z],.22,.22,tile,12)
          g.rod([x+t*.34,y,z],[x+t*.38,y,z],.22,.22,gilt,12)
        }
      }
    }
  }
}

function vinegar(g:Mason,shell:Mason,glass:Mason,far:Mason){
  const {wall,dust,tile,wool}=trade.thraa
  for(const side of [-1,1]){
    for(const z of [-9,-3,3,9]){
      const x=side*8.37
      g.box(x,-.7,z,1.32,1.77,1.33,dust)
      g.box(x,1,z,1.49,.4,1.49,cream)
      g.box(x,1.4,z,.72,6.39,.8,wood)
      g.box(x,6.83,z,1.17,.45,1.24,tile)
      g.rod([x,5.42,z],[x-side*2.6,7.62,z],.26,.23,wood,5)
      g.box(x*.5,7.29,z,9.1,.53,.59,wood)
      shell.box(x,0,z,1.07,7.8,1.07,wood)
    }
    const p=(u:number,v:number,h=0):Vec3=>[side*10.74*(1-v),8.07+5.68*v-.37*Math.sin(Math.PI*v)+h,u*22-11]
    for(const shape of [g,far]){
      shape.grid(1,9,(u,v)=>p(side===1?1-u:u,v),tile)
      shape.grid(1,9,(u,v)=>p(side===1?u:1-u,v,-.32),wood)
    }
    g.grid(1,1,(u,v)=>p(side===1?1-u:u,0,(v-1)*.32),dark)
    for(let i=0;i<=22;i++){
      for(let j=0;j<3;j++)g.rod(p(i/22,j/3),p(i/22,(j+1)/3),.102,.102,clay,5)
    }
    for(const u of [0,1]){
      g.grid(9,1,(v,t)=>p(u,side===2*u-1?v:1-v,(t-1)*.32),dark)
    }
    for(const z of [-9,-3,3,9]){
      g.rod([side*9.7,7.81,z],[0,13.19,z],.29,.34,dark)
      g.rod([side*3.7,7.65,z],[side*3.7,11.13,z],.18,.23,wood)
    }
    for(const j of [-1,1]){
      const x=side*4.96,z=3.1*j
      g.box(x,0,z,1.19,.48,2.68,wood)
      for(const k of [-1,0,1])g.jar(x,.48,z+.79*k,1.02+.22*Math.sin(side*6+k*7),k===0?wall:tile)
      shell.box(x,0,z,1.18,1.44,2.68,dust)
    }
    for(const z of [-6,0,6]){
      const x=side*6.17
      const h=z===0?5.37:4.21+side*z*.06
      g.jar(x,0,z,h,z===0?tile:clay)
      g.turn(x,z,[[h-.18,1.27],[h+.41,1.02,wool],[h+.49,0,cream]],12)
      shell.rod([x,-.3,z],[x,h,z],1.4,1.51,clay,10)
      for(const t of [-1,1]){
        const high=h*.36
        g.box(x+t*1.17,0,z,.27,high,1.88,wood)
        g.box(x+t*1.17,high-.32,z,.32,.31,2.19,dark)
      }
    }
    const end=new Mason(),light=new Mason()
    for(const t of [-1,1]){
      end.tri([-10*t,7.69,0],[10*t,7.69,0],[0,13.49,0],t===1?wall:clay)
      end.rod([10.22*t,7.92,0],[0,13.22,0],.26,.43,dark)
      end.rod([3.61*t,7.72,.23],[3.61*t,11.25,.23],.25,.21,wood)
      end.box(6.96*t,6.9,.23,.41,1.03,.54,wood)
    }
    end.box(0,7.42,0,20.87,.51,.52,wood)
    end.window(0,8.41,0,2.36,3.22,cream)
    light.box(0,8.48,.078,2.31,1.88,.018,wool)
    end.awning(0,7.44,-.72,12.3,2.7,wool)
    const m=pose(0,0,side*10,side>0?0:Math.PI)
    g.add(end,m)
    glass.add(light,m)
    const z=side*4.6
    g.box(0,11,z,3.7,4.31,3.74,wall)
    g.box(0,15.31,z,3.91,.94,4,soot)
    for(const t of [-1,1])for(const u of [-1,1])g.box(t*1.74,15.31,z+u*1.72,.42,1,.56,dust)
    g.box(0,16.24,z,4.64,.34,4.71,tile)
  }
}

export function archive(ctx:BakeContext,centre:Matrix4){
  const roll=new Mason(),matrices=[]
  const bands=[[-.74,0],[-.74,.095,soot],[-.73,.29,trade.kadatheron.dust],[-.69,.405,clay]]
  for(const t of [-.49,-.31,.04,.22])bands.push([t,.41,clay],[t+.063,.438,trade.kadatheron.dust])
  roll.turn(0,0,[...bands,[.62,.414,clay]],12)
  for(const side of [-1,1])for(let i=-3;i<=3;i++)for(let j=0;j<4;j++){
    const x=side*(4.97+.13*Math.sin(i*2+j*7+side))
    const m=new Matrix4().makeRotationZ(-side*Math.PI/2).setPosition(x,.922+j*1.28,i*1.31)
    matrices.push(centre.clone().multiply(m))
  }
  roll.instances(ctx,'chronicles',matrices,32)
}

function library(g:Mason,shell:Mason,glass:Mason,far:Mason){
  const {tile,wall,dust}=trade.kadatheron
  for(const side of [-1,1]){
    const x=side*7.68
    g.box(x,-1,0,4.52,10.4,16,clay)
    g.box(x,8.9,0,4.83,.45,16.45,tile)
    g.box(x,9.35,0,5.06,.34,16.75,cream)
    shell.box(x,-1,0,4.52,10.4,16,clay)
    far.box(x,-1,0,4.72,10.7,16,clay)
    for(const z of [-8,8]){
      const h=z>0?20.2:15.5
      const profile=[[-1,3.22],[.84,3.18,dust],[1.29,3.38,wall],[1.8,3.18,tile],[h-5,2.61,clay],
        [h-4.8,2.92,gilt],[h-4.1,2.86,tile],[h-3.9,2.58,cream],[h-1.2,2.5,clay],[h-.9,2.71,tile],
        [h,2.93,wall],[h+.37,2.31,dust],[h+2.53,0,tile]]
      g.turn(x,z,profile,18)
      far.turn(x,z,[[-1,3.24],[h,2.68,clay],[h+2.53,0,tile]],8)
      for(let i=0;i<12;i++){
        const a=tau*i/12
        const m=pose(x,0,z,a)
        const face=new Mason(),lit=new Mason()
        face.window(0,h-3.6,2.53,.76,1.87,dust)
        lit.box(0,h-3.51,2.603,.7,1.31,.019,gilt)
        face.rod([0,2,3.07],[0,h-5,2.48],.158,.143,dust,6)
        g.add(face,m)
        glass.add(lit,m)
      }
      shell.rod([x,-1,z],[x,h,z],3.14,2.62,clay,12)
    }
    for(let j=0;j<4;j++)g.box(side*4.85,.334+j*1.28,0,1.13,.18,9.17,wood)
    shell.box(side*4.8,0,0,1.17,6,9.1,wood)
    for(const z of [-4.68,4.68])g.box(side*4.88,0,z,1.31,6,.33,wood)
  }
  g.arch(0,6.72,-8.7,10.9,6.54,1.3,20.3,dust,28)
  for(let j=-3;j<=3;j++){
    const z=j*2.9
    g.arch(0,6.72,z-.26,10.28,6.32,.67,.58,j%2?wall:tile,25)
  }
  g.arch(0,6.72,11.64,10.28,6.32,.67,.53,tile,25)
  far.arch(0,6.72,-9,10.9,6.54,1.45,20,tile,9)
}

export function hall(id:Town) {
  const g=new Mason(),glass=new Mason(),shell=new Mason(),far=new Mason()
  if(id==='ilarnek')temple(g,shell,glass,far)
  if(id==='thraa')vinegar(g,shell,glass,far)
  if(id==='kadatheron')library(g,shell,glass,far)
  const roof=id==='thraa'?7.48:id==='ilarnek'?10.36:12.9
  shell.box(0,roof,0,18,1,19,dark)
  for(const side of [-1,1]){
    const z=side*5
    g.rod([0,roof,z],[0,4.46,z],.051,.051,dark)
    g.turn(0,z,[[3.37,.04],[3.59,.47,gilt],[3.69,.45,wood],[4.41,.35,gilt],[4.55,.06,wood]],8)
    glass.rod([0,3.72,z],[0,4.34,z],.487,.42,gilt,8)
    for(let i=0;i<6;i++) {
      const a=i*tau/6
      g.rod([.51*Math.sin(a),3.61,z+.51*Math.cos(a)],[.46*Math.sin(a),4.36,z+.46*Math.cos(a)],.031,.031,dark,5)
    }
  }
  return {g,glass,shell,far}
}
