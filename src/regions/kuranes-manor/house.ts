import { Piece, body, half, pi, pose, sides, type Yard, type P } from '../_kit-wayside/model.ts'
import { arch, chair, gable, lamp, oak, slate, stack, stone, stoneCat } from '../_kit-wayside/joinery.ts'

const grey=0xb6b1ac, timber=0x61392b

function casement(f:Piece,r:number,h:number,paint=false) {
  const glass=paint?0x47748c:0x34303a
  // The right-hand casement has no depth, even where the paint is coming off.
  if(paint) {
    f.of('plasterPale',()=>{
      f.box(glass,0,0,0,2*r,h,.04)
      for(const x of [-r,-r/3,r/3,r]) f.box(0xd7c6a6,x,0,.02,.085,h,.024)
      for(const y of [0,h*.64,h]) f.box(0xd7c6a6,0,y,.025,2*r+.1,.085,.022)
      for(let i=0;i<14;i++) {
        const x=r-.14-f.rand()*.57,y=.07+f.rand()*.56
        f.face(grey,[x,y,.042],[x+.14,y+.04,.042],[x+.1,y+.18,.042])
      }
    })
    return
  }
  f.of('trim',()=>{
    for(const s of sides) f.block(stone,s*(r+.07),-.03,.045,.22,h+.18,.35)
    f.block(stone,0,-.19,.075,2*r+.58,.20,.56)
    f.block(stone,0,h,.04,2*r+.59,.19,.42)
    for(const x of [-r/3,r/3]) f.block(0xdacfb9,x,0,-.12,.106,h,.27)
    f.box(stone,0,h*.59,-.12,2*r,.12,.30)
    for(let i=-1;i<=1;i++) arch(f,i*r*2/3,h-.53,-.06,r/3,.52,.06)
    arch(f,0,h+.09,.11,r+.14,.91,.12)
    f.hoop(stone,0,h+.41,.08,.24,.06,10)
  })
}

function ivy(w:Yard) {
  const f=w.part('ivy'),r=f.rand
  for(const [x,z,h] of [[-10.8,7.56,7.1],[-5.26,7.56,11.1],[5.03,6.56,4.1],[10.8,6.56,2.3]]) {
    for(let j=0;j<7;j++) {
      const q=r()-.5
      let a:P=[x+q*.7,0,z]
      for(let k=1;k<13;k++) {
        const y=h*(1-Math.abs(q)*.92)*k/12
        const u=x+q*(1+y*.42)+.31*Math.sin(j+k*.65)+.31*Math.sin(y*1.47)
        const b:P=[u,y,z+.05*Math.cos(k)]
        f.rod(0x5a5534,a,b,.042,.031,4)
        a=b
        for(let t=0;t<6;t++){
          const scale=.16+r()*.17, l=r()-.5, v=y+r()*.51
          const c=[0x567839,0x5c802e,0x29492a,0x748936][Math.floor(4*r())]
          const m=pose(u+l,v,z+.12+r()*.14,l*1.3,scale)
          f.at(m,()=>{
            f.face(c,[0,-1,.35],[.87,.3,0],[.53,.84,.20],[0,.53,.28])
            f.face(c,[0,-1,.35],[0,.53,.28],[-.57,.87,0],[-.91,0,.18])
          })
        }
      }
    }
  }
}

function library(w:Yard,lights:Piece) {
  const f=w.part('library'),r=f.rand
  f.of('flagstones',()=>f.block(0xd2c5af,0,-.58,0,23,1.12,9.94))
  w.solid(0,-.6,0,23,1.14,9.94)
  f.of('oak',()=>{
    f.block(timber,0,5.01,0,23,.23,9.86)
    for(let x=-10;x<12;x+=2.7) f.block(oak,x,4.63,0,.33,.39,9.81)
    for(const a of [0,2.75,5.5,8.25]) f.block(timber,a,.54,-4.02,.16,3.74,.58)
    for(let i=0;i<10;i++) f.box(oak,4.14,.54+.41*i,-4.02,8.36,.076,.54)
  })
  const calf=[0x6e3322,0x54301f,0x7d4a2b,0x33424e,0x3a4f41,0x8d6a35,0x4a2626]
  for(let i=0;i<9;i++) for(let j=0;j<3;j++) {
    let x=.12+j*2.75,dye=calf[0]!,rest=0,tall=0
    // Sets of the same binding stand together, with a gap here and there.
    while(x<2.6+j*2.75) {
      if(rest--<=0) { dye=calf[Math.floor(r()*calf.length)]!; rest=Math.floor(r()*7); tall=.2+r()*.11; if(r()<.1) x+=.14+r()*.2 }
      const wide=.058+r()*.062
      f.of('leather',()=>f.box(dye,x+wide/2,.62+i*.41,-4.02,wide,tall+r()*.018,.5+r()*.05))
      x+=wide+.007
    }
  }
  w.solid(4.1,.54,-4.03,8.5,3.8,.62)
  f.of('wool',()=>f.box(0xb12f27,1,.55,0,12,.045,4))
  f.at(pose(9.36,.54,.57,half),()=>chair(f,timber))
  w.solid(9.36,.54,.57,.62,.77,.62)
  f.of('oak',()=>{
    f.turn(oak,9.58,-.58,[[.54,.34],[.62,.34],[.71,.11],[1.19,.08],[1.26,.46],[1.35,.46],[1.35,0]],16)
    f.block(0xa7462a,9.58,1.35,-.67,.34,.07,.45)
  })
  for(const x of [4.6,-5.1]){
    f.of('bronze',()=>f.rod(0xb88843,[x,3.83,0],[x,5,0],.042))
    lamp(f,lights,x,3.16,0,1.32)
  }
  // Its pointed tail goes into the table, so that the lantern stands on its foot.
  lamp(f,lights,9.52,1.61,-.33,.91)
  for(const s of sides) {
    f.of('trim',()=>f.block(stone,-10.29,.53,1.48*s,.95,2.29,.49))
  }
  f.block(stone,-10.23,2.82,0,1.31,.43,3.64)
  f.of('brick',()=>f.block(0x5d3021,-10.97,.56,0,.45,2.26,2.9))
  for(let i=0;i<9;i++) lights.turn(0xf28235,-10.45+r()*.34,-.74+r()*1.5,[[.56,.2],[.88,.18],[.96+r()*.71,0]],6)
  w.solid(-10.46,.54,0,1.52,2.68,3.6)
}

export function house(w:Yard,lights:Piece) {
  const f=w.part('carved-trim'),panes=w.part('lead-glass')
  w.actor('trevor-towers',shell=>{
    function wall(x:number,z:number,a:number,width:number,height:number,door=false) {
      const m=pose(x,0,z,a)
      shell.at(m,()=>{
        const side=(width-3.36)/2
        for(const s of sides) {
          shell.block(grey,s*(1.68+side/2),-.6,-.27,side+.04,height+.61,.54)
          shell.block(0xa39d97,s*(1.68+side/2),-.62,-.25,side+.1,1.48,.72)
        }
        if(!door) shell.box(grey,0,-.54,-.27,3.38,1.91,.54)
        shell.box(grey,0,4.24,-.27,3.39,1.54,.54)
        shell.box(grey,0,8.05,-.27,3.39,height-8.04,.54)
      })
      f.at(m,()=>{
        f.of('trim',()=>f.block(stone,0,4.82,0,width+.12,.22,.21))
        for(const y of [1.35,5.76]) {
          if(door&&y<2)continue
          const painted=x===8&&z>6&&y>5
          f.at(pose(0,y,0),()=>casement(f,1.68,y<2?2.91:2.33,painted))
          if(painted||x>11&&y<2) continue
          const pane=y>5&&z>0&&a===0?lights:panes
          pane.at(m,()=>pane.of('plain',()=>pane.box(pane===lights?0xffb55b:0x324054,0,y,-.37,3.42,y<2?2.94:2.36,.07)))
        }
      })
      if(door) {
        for(const s of sides) w.solids.push(body(s*(width+3.36)/4,-.61,-.27,(width-3.36)/2,10,.54).applyMatrix4(m))
      } else w.solids.push(body(0,-.61,-.27,width,height+.61,.54).applyMatrix4(m))
    }
    wall(0,5,0,9,9.65,true)
    wall(0,-5,pi,9,9.65)
    for(const s of sides){
      const end=s===1?6.5:7.5,h=s===1?9.48:10.16
      wall(s*8,end,0,7,h)
      wall(s*8,-5.04,pi,7,h)
      for(const z of [-2.5,2.5]) wall(s*11.5,z,s*half,5,h)
      for(const t of sides) {
        shell.block(grey,s*11.22,-.5,t===1?(end+5)/2:-4.8,.57,t===1?h+.5:h+.48,t===1?end-4.94:.6)
        f.of('trim',()=>f.block(stone,s*8+t*3.31,-.41,end,.49,h+.58,.53))
      }
      shell.block(grey,s*4.75,-.57,(end+5)/2,.53,h+.57,end-4.94)
      w.solid(s*8,-.5,(end+5)/2,7,1.02,end-5)
      for(const u of [4.75,11.22]) w.solid(s*u,0,(end+5)/2,.52,h,end-5)
      shell.at(pose(s*8,0,(end-5)/2),()=>gable(shell,7,5+end,h,4.08,grey))
      f.of('trim',()=>{
        f.hoop(stone,s*8,h+1.27,end+.075,.71,.129)
        for(const i of [0,1,2]) {
          const a=i*pi/3
          f.rod(stone,[s*8-.67*Math.cos(a),h+1.27-.67*Math.sin(a),end+.087],
            [s*8+.67*Math.cos(a),h+1.27+.67*Math.sin(a),end+.087],.062)
        }
      })
      panes.of('plain',()=>panes.oval(0x2c3945,s*8,h+1.27,end+.015,.68,.68,.075,12))
      stack(f,s*5.86,h-1.65,-1.44,6.64,s>0?2:3)
    }
    shell.at(pose(0,0,0,half),()=>gable(shell,10,9,9.65,3.54,grey))
    shell.turn(0xb1aeab,-11.18,-4.08,[[-1,2.08],[1.1,2.08],[1.35,1.86],[12.7,1.86],[13.2,2.14],[14.72,2.14],[14.93,2.39],[15.2,2.39]],8)
    shell.of('slate',()=>shell.turn(slate,-11.18,-4.08,[[15.1,2.5],[15.51,2.32],[19.43,.16],[19.67,0]],8))
    w.solid(-11.18,-.5,-4.08,3.66,16,3.68)
  })
  f.of('trim',()=>{
    for(const s of sides) {
      f.block(stone,s*1.88,.54,5.1,.36,3.03,.69)
      f.block(stone,s*1.88,3.32,5.12,.58,.3,.89)
      f.block(stone,s*1.88,.54,5.1,.63,.45,.88)
    }
    arch(f,0,3.58,5.09,1.89,1.84,.23)
    arch(f,0,3.52,5.14,1.65,1.58,.127)
  })
  for(const s of sides) {
    f.of('oak',()=>f.block(timber,s*1.59,.56,3.92,.18,3.61,1.67))
    f.of('bronze',()=>f.beam(0x946340,[s*2.96,3.81,5],[s*2.96,3.81,5.9],.105))
    lamp(f,lights,s*2.96,3.18,5.78,1.24)
    stoneCat(f,s*2.63,6.8)
    w.solid(s*2.63,0,6.8,1.01,1.8,1.01)
    f.of('flagstones',()=>f.block(0xd2c5af,s*8,-.6,s>0?5.6:6.1,6.96,1.14,s>0?1.46:2.46))
  }
  for(let i=0;i<3;i++){
    f.of('flagstones',()=>f.block(0xc6bcb7,0,-.43,6.22-i*.55,4.14,.61+.18*i,.59,.038))
  }
  // The capsule follows the line of the nosings across the three treads.
  const ramp=pose(0,.27,5.94).multiply(pose(0,0,0).makeRotationX(Math.atan2(.54,1.92)))
  w.solids.push(body(0,-.33,0,4.11,.33,2).applyMatrix4(ramp))
  library(w,lights)
  ivy(w)
  w.distant.box(grey,0,-1,0,23,11,11)
  for(const s of sides) {
    w.distant.at(pose(s*8,0,.5),()=>gablePreview(w))
    w.distant.box(0xb47c66,s*6,8,-2,1.7,7,.93)
  }
  w.distant.turn(grey,-11,-4,[[-1,2],[15,2],[19.7,0]],8)
}

function gablePreview(w:Yard) {
  for(const s of sides) w.distant.face(slate,[s*3.72,10,s*6.3],[s*3.72,10,-s*6.3],[0,14,-s*6.3],[0,14,s*6.3])
}
