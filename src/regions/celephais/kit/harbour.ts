import { blue, brass, gilt, ivory, shade, sides, tau, Model } from './model.ts'
import { arch, band, column, fan, rail, spike, steps } from './ornament.ts'
import { windowBay } from './houses.ts'
import { sizes, type PartName } from './parts.ts'

const { PI, sin, cos } = Math

function bridge(b: Model, w: number, h: number) {
  const r=w/2-1.9, rise=h-9.2, y=h-1.2
  arch(b,4,r,rise,y-.78,14.87,1.76,64,blue)
  b.box(ivory,0,y-.55,0,w,1.1,16)
  for (const s of sides) {
    b.box(ivory,(w/2-.94)*s,(y-1)/2,0,1.88,y-1,14.88)
    b.box(ivory,(w/2-1.36)*s,2,0,2.72,4,15.66)
    b.at(0,0,0,s<0 ? PI : 0,() => {
      b.box(gilt,0,y-.78,7.97,w,.12,.06)
      rail(b,w,y,7.61,1.2,57)
      for (const t of sides) {
        for (let i=0;i<9;i++) {
          const a = .37+i*.113
          const len = (rise-1.84)*(1-sin(a))
          const size = Math.min(2.34,len*.39)
          const x = t*(r+.5)*cos(a), base = 5+(rise+1.81)*sin(a)
          b.repeat(fan,x,base,7.49,size)
          b.rod(gilt,[x,base+.33,7.53],[x+.74*t,base-.45,7.54],.055,6)
        }
        for (let j=0;j<4;j++) {
          const x=t*w*(j+.41)/8
          b.box(ivory,x,y+.56,7.61,.48,1.13,.6)
          b.repeat(spike,x,y+1.04,7.61,.69)
        }
      }
    })
  }
}

function pier(b: Model) {
  b.box(ivory,0,11.24,0,12.5,22.48,13.2)
  b.box(ivory,0,22.95,0,14,.9,16)
  for (const s of sides) b.at(0,0,0,s<0 ? PI : 0,() => {
    for (let j=0;j<5;j++) {
      const r = 6.85-j*.12, y = j*1.32
      for (const t of sides) b.patch(ivory,1,1,(u,v) => {
        const edge = t>0 ? u : 1-u
        return [t*r*edge,y+v*1.32,6.5+(1-edge)*(4.4-.064*j)]
      })
      b.box(ivory,0,y+.69,5.75,2*r,1.34,4.34)
    }
    b.box(ivory,0,6.66,7.81,12.67,.65,5)
    for (let i=-2;i<=2;i++) column(b,i*2.53,6.82,8.45,14.65,.75,20)
    b.box(ivory,0,21.71,8.37,13.07,.72,3.68)
    b.at(0,0,0,0,() => band(b,12.67,22.09,9.58,.99))
    b.box(ivory,0,23.47,8.37,13.6,.89,3.58)
  })
}

function approach(b: Model) {
  for (let i=0;i<108;i++) {
    const h = 22.8*(i+1)/108
    b.box(ivory,-15+(i+.5)*30/108,h/2,0,30/108,h,16)
  }
  for (const s of sides) {
    for (let i=0;i<30;i++) {
      const y = .76*(i+.5)
      b.box(ivory,i-14.5,y*.5+.52,7.55*s,.44,y+1,.66)
      if (i>0) b.repeat(fan,i-14.5,y-.98,7.9*s,.76)
    }
    for (const [m,y] of [[ivory,.94],[gilt,.75],[blue,-.31]] as const)
      b.rod(m,[-14.83,Math.max(.32,y),s*7.55],[14.83,y+22.79,s*7.55],m===blue ? .38 : .157,8)
  }
}

function quay(b: Model, w: number, d: number, h: number) {
  const n = w===12 ? 2 : 4
  const base = w===12 ? d*.23 : d
  b.box(ivory,0,h-.36,(base-d)/2,w,.72,base)
  b.box(shade,0,(h-1)/2,-d/2+1,w,h-1,1.92)
  const width = w/n
  for (let i=0;i<n;i++) b.at(-w*.5+width*(i+.5),0,(base-d)/2,0,() => {
    arch(b,.87,width*.408,h-2.61,h-.69,base-.41,.28,16,blue)
    for (const s of sides) {
      b.box(ivory,width*.451*s,h*.46,0,width*.1,h*.92,base-.24)
      b.box(ivory,width*.42*s,.47,0,width*.16,.94,base-.08)
      b.repeat(fan,s*1.77,h-1.68,base/2-.19,.94)
    }
    const z = base/2-.57
    b.turn(brass,0,z,[[h,.422],[h+.087,.416],[h+.14,.22],[h+.33,.24],[h+.36,.29],[h+.42,0]],12)
  })
  if (w===12) {
    b.at(0,0,base/2,0,() => steps(b,8,h,d-base,26))
    for (const s of sides) {
      b.box(ivory,5*s,h*.5,base/2,2,h,d-base)
      column(b,5*s,0,5.33,h,.43,16)
      b.box(ivory,5*s,h-.29,5.39,2,.58,1.24)
    }
  }
}

function crane(b: Model) {
  b.disc(brass,0,0,-1.97,2.5,.33,28)
  b.disc(gilt,0,.33,-1.97,2.13,.18,24)
  b.disc('timber',0,.51,-1.97,1.75,.52,22)
  b.box('timber',0,4.93,-2,.92,8.02,1.17)
  for (const y of [1.49,3.18,7.42,8.94]) b.box(brass,0,y,-2,1.05,.47,1.29)
  for (const s of sides) {
    b.rod('timber',[s*.32,7.35,-2],[s*.24,10.47,4.05],.38,4,.24)
    b.rod('timber',[s*.29,3.07,-2],[s*.31,9.04,1.24],.33,4)
    b.rod(brass,[s*.22,9.24,-2],[s*.22,10.7,4.07],.041,6)
    b.rod(brass,[s*.22,10.49,4.06],[s*.22,5.77,4.06],.04,6)
    b.box('timber',s*1.05,2.47,-3.21,.25,2.96,.62)
  }
  b.rod(brass,[-1.46,3,-3.18],[1.46,3,-3.18],.48,16)
  for (let i=-8;i<=8;i++) b.rod(gilt,[i*.112,3,-3.18],[i*.112+.062,3,-3.18],.495,12)
  for (let i=0;i<8;i++) b.rod('timber',[1.32,3,-3.18],[1.32,3+1.19*sin(i*PI/4),-3.18+1.19*cos(i*PI/4)],.07,6)
  b.rod(brass,[0,3,-3.56],[0,9.19,-2.29],.052)
  for (const y of [10.49,9.18,5.78]) b.oval(brass,0,y,4.04,.51,.48,.44,12)
  b.patch(gilt,14,6,(u,v) => {
    const a=1.69*PI*u, r=.39+.076*cos(v*tau)
    return [.076*sin(v*tau),5.01+r*cos(a),4.03+r*sin(a)]
  })
  b.rod(brass,[0,5.31,4.03],[0,5.81,4.03],.13,8)
}

function warehouse(b: Model) {
  b.box(ivory,0,4.24,-.44,25.24,8.48,13.41)
  for (const s of sides) {
    for (let j=-1;j<=1;j++) b.at(12.62*s,1.12,3.8*j-.44,s*PI/2,() => windowBay(b,1.91,4.59,false))
    for (let i=-2;i<=2;i++) b.at(i*4.96,0,-.44+s*6.73,s<0 ? PI : 0,() => {
      windowBay(b,3.69,6.88,true)
      column(b,2.33,0,.71,7.59,.32,10)
    })
    b.at(0,7.45,s*7.21,s>0 ? 0 : PI,() => band(b,25.71,0,0,.73))
    b.at(0,0,0,s<0 ? PI : 0,() => {
      b.quad(blue,[-13,8.4,8],[13,8.4,8],[13,12,0],[-13,12,0])
      b.patch(ivory,2,1,(u,v) => [12.88,v ? 8.48+3.43*sin(u*PI) : 8.35,8-16*u])
      for (let i=-10;i<=10;i++) b.rod(gilt,[i*1.27,8.44,8],[i*1.27,12,0],.067,6)
    })
  }
  b.box(ivory,0,8.36,0,26,.44,16)
  b.rod(gilt,[-13,11.93,0],[13,11.93,0],.14,10)
}

export function harbour(b: Model,name: PartName) {
  const [w,d,h]=sizes[name]
  if (name.startsWith('bridge-arch')) bridge(b,w,h)
  else if (name==='bridge-pier') pier(b)
  else if (name==='bridge-approach') approach(b)
  else if (name==='warehouse') warehouse(b)
  else if (name==='crane') crane(b)
  else quay(b,w,d,h-.42)
}
