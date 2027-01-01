import { blue, brass, gilt, ivory, shade, sides, tau, Model, type P } from './model.ts'
import { arch, band, column, fan, flutes, rail, ring, spike, steps } from './ornament.ts'
import { arcade } from './towers.ts'
import { sizes, type PartName } from './parts.ts'

const { PI, cos, sin } = Math

function parapet(b: Model, w: number, y: number, z: number, n: number) {
  b.box(ivory,0,y+.13,z,w,.26,.59)
  b.box(ivory,0,y+1.35,z,w,.18,.55)
  b.box(gilt,0,y+1.45,z,w,.09,.55)
  for (let i=0;i<n;i++) {
    const x = (i/n-.5)*w
    b.box(ivory,x+.062,y+.65,z,.17,.83,.29)
    if (i===n-1) b.box(ivory,w/2-.062,y+.65,z,.17,.83,.29)
    b.at(x+w/(2*n),y,z,0,() => arch(b,.91,w/(2*n),.35,1.32,.27,.081,6))
  }
}

function panels(b: Model, w: number) {
  const n = Math.round(w/4)
  b.box(ivory,0,1,0,w,2,.65)
  b.box(gilt,0,2.08,0,w,.16,.66)
  b.box(ivory,0,2.28,0,w,.24,.56)
  for (let i=0;i<n;i++) {
    const x = w*((i+.5)/n-.5)
    b.box(shade,x,6.11,.036,w/n-.42,7.42,.16)
    b.box(ivory,x,6.11,.04,w/n-.67,7.14,.21)
    for (const s of sides) {
      b.box(ivory,x+s*(.5*w/n-.19),6.11,.082,.17,7.52,.16)
      b.box(ivory,x,6.11+s*3.68,.11,w/n-.3,.19,.14)
    }
  }
  b.box(ivory,0,10.08,0,w,.51,.49)
  band(b,w,10.38,.21,1.31)
  b.box(ivory,0,11.93,0,w,.41,.53)
  b.box(ivory,0,12.29,0,w,.32,.69)
}

export function wall(b: Model, name: PartName) {
  if (name==='wall-tower') {
    b.turn(ivory,0,0,[[0,5.5],[1,5.5],[1.1,5.14],[2.45,5.14],[2.62,4.91],[2.83,4.91]],36)
    b.disc(gilt,0,2.8,0,4.91,.16,36)
    flutes(b,2.9,14.66,4.71,4.71,44)
    ring(b,17.22,4.88,1.48,17)
    b.disc(ivory,0,18.78,0,5.21,.66,40)
    arcade(b,19.44,4.69,6.09,12)
    for (let i=0;i<12;i++) b.at(0,0,0,i*PI/6,() => b.repeat(spike,0,25.6,4.86,1.4))
    return
  }
  const [w,d] = sizes[name], stair = name==='wall-stair', corner = name==='wall-corner'
  b.box(ivory,0,6.19,stair ? 1.95 : 0,w,12.38,stair ? .32 : d-.74)
  for (let i=0;i<(corner ? 4 : stair ? 1 : 2);i++) b.at(0,0,0,i*(corner ? PI/2 : PI),() => {
    b.at(0,0,d/2-.38,0,() => panels(b,w))
    parapet(b,w,12.45,d/2-.4,Math.round(w/1.24))
  })
  if (stair) {
    for (const s of sides) b.at(0,s>0 ? 6.2 : 0,s*1.04-.31,s*PI/2,() => steps(b,1.98,6.2,10.36,32))
    b.box(ivory,-5.59,3.1,-.3,.82,6.2,4.23)
    b.box(ivory,5.59,6.2,.75,.82,12.4,2.03)
    for (let i=0;i<30;i++) {
      const x=5.1-i*.35
      b.turn(ivory,x,-2.39,[[6.2*i/30,.091],[6.2*i/30+.8,.065]],10)
    }
    b.rod(gilt,[5.24,.74,-2.39],[-5.32,6.95,-2.39],.075,8)
  } else {
    b.box(ivory,0,12.4,0,w,.12,d-.68)
    const n = corner ? 1 : 3
    for (let i=0;i<n;i++) {
      const x = w*((i+.5)/n-.5)
      b.box(ivory,x,6.21,2.21,1,12.42,.54)
      b.box(ivory,x,11.12,2.23,1.28,1.95,.49)
      b.box(blue,x,11.12,2.491,1,1.36,.05)
      b.repeat(fan,x,10.61,2.53,1)
    }
  }
}

// Two leaves stand open against the walls of the passage for ever.
export const leaf = { width:6.9, height:10.1, hinge:7.18, front:-4.3,
  yaw:(side: number) => side>0 ? 1.13 : PI-1.13 }

function lunette(b: Model) {
  const spring = 10.72, r = 7.36
  b.patch(brass,40,1,(u,v) => [-r*cos(PI*u),spring+(v ? r*sin(PI*u) : -.04),.245],0x884721)
  b.box(brass,0,10.42,.2,2*r,.62,.8,0x9c5526)
  for (const y of [10.16,10.7]) b.box(gilt,0,y,.3,2*r,.09,.9)
  for (let i=-8;i<=8;i++) {
    const a = i*PI/16.8, len=i%2 ? 5.1 : 6.52
    const point = (t: number, d: number, z: number): P =>
      [t*sin(a)+d*cos(a),spring+t*cos(a)-d*sin(a),z]
    b.quad(gilt,point(.61,.31,.31),point(len,.049,.31),point(len,0,.36),point(.61,0,.79))
    b.quad(gilt,point(.61,0,.79),point(len,0,.36),point(len,-.049,.31),point(.61,-.31,.31))
  }
  b.oval(gilt,0,spring,.61,1.38,1.38,.65,32)
  b.oval(brass,0,spring,.87,1.17,1.17,.53,28)
  b.oval(gilt,0,spring,1.1,.76,.76,.47,26)
  for (let i=0;i<19;i++) {
    const a = i*PI/18
    b.oval(gilt,1.04*cos(a),spring+1.04*sin(a),1.19,.083,.083,.086,6)
    b.oval(gilt,6.99*cos(a),spring+6.99*sin(a),.33,.112,.112,.116,6)
  }
}

// A leaf hangs from x=0 and reaches towards -x. Both faces carry the ships.
function door(b: Model) {
  const { width: w, height: h } = leaf
  b.box(brass,-w/2,h/2,0,w,h-.12,.3,0x8f4c22)
  b.rod(gilt,[.02,0,0],[.02,h+.2,0],.21,10)
  for (const y of [.9,h*.5,h-.9]) b.turn(brass,.02,0,[[y-.4,.24],[y-.36,.3],[y+.36,.3],[y+.4,.24]],10)
  for (const side of [0,PI]) b.at(side ? -w : 0,0,0,side,() => {
    for (const y of [.3,h*.5,h-.3]) b.box(gilt,-w/2,y,.19,w-.1,.2,.1)
    for (const x of [-.25,-w+.25]) b.box(gilt,x,h/2,.19,.2,h-.3,.1)
    for (let i=0;i<2;i++) {
      const y = i*h*.5
      for (let j=0;j<11;j++) for (const x of [-.55,-w+.55]) b.oval(gilt,x,y+.62+j*.4,.2,.1,.1,.09,6)
      for (let j=0;j<4;j++) b.patch(brass,20,4,(u,v) => {
        const x = -.8-u*(w-1.6)
        return [x,y+.8+.3*j+.2*sin(x*2.1+j*.6)-.13*v,.17+.16*sin(PI*v)]
      },j%2 ? 0xdd853a : 0xb76028)
      b.at(-w/2,y+1.9,.2,0,() => {
        b.rod(gilt,[0,0,0],[0,2.5,0],.059)
        b.quad(brass,[-1,0,0],[1,0,0],[1.59,.53,0],[-1.59,.53,0],0xffb745)
        b.patch(brass,8,8,(u,v) => [1.7*(v-.62)*(1-.63*u),2.4-u*1.8,.1+.34*sin(v*PI)*sin(u*PI)],0xffbf62)
      })
    }
  })
}

export function gate(b: Model) {
  arch(b,10.72,7.46,7.46,20.7,14,1.53,40,blue)
  b.box(ivory,0,21.25,0,33.75,1.12,16.3)
  b.box(gilt,0,21.8,0,34,.14,16.59)
  b.box(ivory,0,22.12,0,34,.5,17)
  b.box('timber',0,10.6,0,14.72,.24,9.68)
  for (const s of sides) b.at(s*leaf.hinge,0,leaf.front,leaf.yaw(s),() => door(b))
  b.patch(brass,40,1,(u,v) => [-7.36*cos(PI*u),10.72+7.36*sin(PI*u),(1-2*v)*4.84])
  for (const s of sides) {
    b.box(ivory,12.18*s,10.36,0,9.44,20.72,13.89)
    b.box(ivory,12.18*s,1.46,0,9.48,2.92,16.88)
    b.box(ivory,7.84*s,5.39,0,.86,10.78,15.08)
    b.at(0,0,0,s>0 ? 0 : PI,() => {
      b.at(0,0,4.84,0,() => lunette(b))
      for (const side of sides) {
        for (const t of [10.36,14.4]) b.at(side*t,2.94,7.09,0,() => {
          flutes(b,.52,14.91,1.29,1.14,20)
          b.turn(gilt,0,0,[[0,1.45],[.22,1.49],[.37,1.36],[.61,1.34],[.72,1.27]],32)
          b.turn(gilt,0,0,[[15.26,1.2],[15.55,1.32],[15.66,1.18],[16.58,1.58],[16.87,1.65]],32)
          b.box(ivory,0,17.28,0,3.49,.83,2.76)
        })
        b.repeat(fan,side*6.03,17.48,7.15,2.51)
        for (const t of [10.36,14.4]) b.repeat(spike,side*t,23.69,7.03,1.71)
      }
      parapet(b,32.1,22.35,7.05,21)
      for (let i=-23;i<=23;i++) b.box(ivory,i*.69,20.65,8,.32,.52,.55)
      for (let i=-6;i<=6;i++) b.rod(gilt,[0,23.62,6.96],[4.13*sin(.22*i),23.62+2.38*cos(.22*i),7],.23,8,.025)
    })
  }
}

export function civic(b: Model, name: PartName) {
  if (name==='street-arch') {
    arch(b,8,5.26,5.4,14.23,4.16,.8,28,blue)
    for (const s of sides) {
      b.box(ivory,s*7.11,7,0,3.72,14,4.12)
      for (const t of sides) column(b,7.2*s,0,t*1.82,13.68,.43,20)
      b.box(ivory,s*7.12,.6,0,3.76,1.2,5)
    }
    b.box(ivory,0,14.2,0,18,.47,5)
    for (const s of sides) parapet(b,17.82,14.44,s*2.1,13)
  } else if (name==='exedra') {
    for (let i=-4;i<=4;i++) b.at(0,0,4,-i*PI/9+PI,() => {
      b.box(ivory,0,2.46,8.31,2.94,4.92,.93)
      b.box(ivory,0,.48,7.33,2.8,.9,1.4)
      b.at(0,0,7.9,PI,() => band(b,2.89,3.92,.11,.72))
      column(b,-1.33,0,7.17,6.88,.39,16)
      b.at(0,0,7.17,0,() => arch(b,6.84,1.32,1.43,8.7,.81,.28))
      b.box(ivory,0,8.79,7.46,3,.42,2.06)
      if (i===-4) column(b,1.33,0,7.17,6.88,.39,16)
    })
  } else {
    for (const z of [-1.91,1.91]) b.at(0,0,z,0,() => {
      b.box(ivory,0,.64,0,2.76,1.28,2.76)
      b.turn(ivory,0,0,[[1.28,1.39],[1.45,1.39],[1.67,1.02],[1.92,.94],[2.01,1.06],[2.19,.92]],40)
      b.disc(gilt,0,1.56,0,1.16,.21,40)
      flutes(b,2.12,8.83,.94,.8,25)
      b.turn(gilt,0,0,[[10.87,.85],[10.98,.98],[11.12,.92],[11.17,1],[11.34,.89]],40)
      b.turn(blue,0,0,[[11.28,.91],[11.69,.98],[12.18,1.18],[12.6,1.51]],48)
      for (let i=0;i<12;i++) b.at(0,11.29,0,i*tau/12,() => {
        b.patch(blue,6,6,(u,v) => {
          const r=.94+.64*u*u+.14*sin(v*PI)*u
          return [r*sin((.5-v)*.53),u*1.37+.15*u*sin(v*PI),r*cos((.5-v)*.53)]
        })
        b.rod(gilt,[0,0,.953],[0,.74,1.31],.045,6)
        b.repeat(fan,0,.61,1.476,.79)
      })
      b.disc(gilt,0,12.72,0,1.58,.23,36)
      b.box(ivory,0,13.09,0,3.23,.34,3.15)
    })
    b.box(ivory,0,13.88,0,6,1.32,6.57)
    b.box(ivory,0,14.75,0,6,.5,7)
    for (const s of sides) b.at(0,0,0,s<0 ? PI : 0,() => band(b,6,13.59,3.35,.86))
    rail(b,6,0,-3.12,1.08,13)
  }
}
