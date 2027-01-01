import { blue, brass, gilt, ivory, shade, sides, Model } from './model.ts'
import { arch, band, column, dome, fan, rail, spike, steps } from './ornament.ts'
import { awning } from './market.ts'
import { sizes, type Material, type PartName } from './parts.ts'

const { PI, sin, cos } = Math

export function windowBay(b: Model, w: number, h: number, door: boolean) {
  const r = w*.43, spring = h-r
  b.box(door ? 'timber' : 'glass',0,spring*.5,0,2*r,spring,.09)
  b.patch('glass',10,1,(u,v) => [-r*cos(PI*u),spring+(v ? r*sin(PI*u) : -.012),.048])
  for (const s of sides) {
    b.box(ivory,s*(r+w*.069),spring/2,.17,.14*w,spring,.4)
    b.box(brass,s*r,spring/2,.09,.045,spring,.17)
    b.box(ivory,s*(r+w*.07),spring,.18,.19*w,.135,.46)
  }
  b.patch(shade,9,1,(u,v) => [-r*cos(PI*u),spring+r*sin(PI*u),.04+.32*v])
  b.patch(ivory,9,2,(u,v) => {
    const a = PI*u, radius = r+.145*w*v
    return [-radius*cos(a),spring+radius*sin(a),.36+.073*sin(v*PI)]
  })
  b.patch(ivory,9,1,(u,v) => [-.575*w*cos(PI*u),spring+.575*w*sin(PI*u),.36-.36*v])
  b.box(brass,0,spring,.115,2*r,.1,.14)
  b.box(gilt,0,spring/2,.08,.05,spring,.05)
  if (door) for (const s of sides) {
    for (const f of [.24,.74]) b.box(brass,s*r*.5,spring*f,.06,r*.81,spring*.415,.064)
    b.oval(gilt,s*r*.24,spring*.47,.17,.083,.083,.084,7)
    b.patch(gilt,12,1,(u,v) => [s*r*.24+(.133-v*.046)*sin(u*PI*2),
      spring*.47-.11+(.133-v*.046)*cos(u*PI*2),.21])
  } else {
    b.box(brass,0,spring*.62,.1,2*r,.057,.05)
    b.box(ivory,0,.058,.19,w*1.25,.14,.49)
    for (let i=-2;i<=2;i++) b.rod(brass,[0,spring,.08],[sin(i*.58)*r,spring+cos(i*.58)*r,.08],.024,4)
  }
}

const shutters = [0x0f8f9c,0x2b63b8,0x18806a,0xb8482c]

// Eleven faces instead of the carved bay's three hundred. Rear walls, and
// every wall from the far side of a street.
function opening(b: Model, x: number, y: number, w: number, h: number, door: boolean, tint: number, open = true) {
  b.at(x,y,0,0,() => {
    const r = w/2, spring = h-r*.8
    const top = (u: number, inset: number, z: number): [number,number,number] =>
      [-(r+inset)*cos(PI*u),spring+(r*.8+inset)*sin(PI*u),z]
    b.quad(door ? 'timber' : 'glass',[-r,0,.05],[r,0,.05],[r,spring,.05],[-r,spring,.05])
    b.patch('glass',4,1,(u,v) => v ? top(u,0,.05) : [-r*cos(PI*u),spring,.05])
    b.patch(door ? gilt : ivory,4,1,(u,v) => top(u,.2*v,.13))
    for (const s of sides) b.quad(ivory,...(s>0 ? [[r,0,.13],[r+.2,0,.13],[r+.2,spring,.13],[r,spring,.13]] :
      [[-r-.2,0,.13],[-r,0,.13],[-r,spring,.13],[-r-.2,spring,.13]]) as [[number,number,number],[number,number,number],[number,number,number],[number,number,number]])
    if (door) return b.box(gilt,0,spring*.5,.07,.07,spring,.05)
    b.quad(ivory,[-r-.27,-.14,.3],[r+.27,-.14,.3],[r+.27,.03,.2],[-r-.27,.03,.2])
    if (open) for (const s of sides) b.quad('turquoise',...(s>0 ?
      [[r+.04,.04,.15],[r+w*.5,.04,.34],[r+w*.5,spring,.34],[r+.04,spring,.15]] :
      [[-r-w*.5,.04,.34],[-r-.04,.04,.15],[-r-.04,spring,.15],[-r-w*.5,spring,.34]]) as [[number,number,number],[number,number,number],[number,number,number],[number,number,number]],tint)
  })
}

function flowerBox(b: Model, x: number, y: number, z: number, w: number) {
  b.box('timber',x,y,z,w,.24,.3)
  const n = Math.round(w/.5)
  for (let i=0;i<n;i++) {
    const u = x+w*((i+.5)/n-.5)
    b.oval('leaf',u,y+.17,z+.04,.21,.17,.2,4,i%2 ? 0x2c7a3c : 0x5da03e)
    if (i%3<2) b.oval('blossom',u,y+.29,z+.09,.1,.09,.1,4,[0xff3e63,0xffc23a,0xfff0f0][i%3])
  }
}

function screen(b: Model, w: number, h: number, big: boolean) {
  const m = big ? gilt : brass
  b.box('glass',0,h/2,0,w,h,.12)
  for (const s of sides) b.box(m,s*(w/2-.05),h/2,.15,.12,h,.18)
  const n = big ? 5 : 3
  for (let i=-n;i<=n;i++) {
    const x = i*w/(2*n+1)
    b.rod(m,[x,0,.17],[x,h*.86,.17],.035)
    for (let j=0;j<3;j++) {
      const y = h*(.13+j*.23+.049*(i%2))
      b.repeat(fan,x,y,.19,w/(2*n+1)*.76)
      for (const s of sides) b.rod(gilt,[x,y-.1,.173],[x+s*w/(4*n+2),y+h*.123,.173],.024,4)
    }
  }
  b.repeat(fan,0,h*.69,.23,Math.min(w*.67,h*.3))
}

function balcony(b: Model, w: number, y: number, bay: boolean, h: number) {
  const m = bay ? brass : ivory
  b.box(m,0,y,1,w,.26,2.08)
  b.box(gilt,0,y+.13,1,w+.06,.048,2.11)
  for (let i=-2;i<=2;i++) {
    const x = w*i*.208
    b.rod(m,[x,y-1,.16],[x,y-.12,1.69],.17,6)
  }
  if (bay) {
    b.box(brass,0,y+h,1,w+.24,.23,2.24)
    for (let i=-1;i<=1;i++) b.at(i*w/3,y+.13,2,0,() => screen(b,w/3,h-.24,false))
    for (const s of sides) b.at(s*w*.49,y+.13,1,s*PI/2,() => screen(b,2,h-.24,false))
  } else {
    rail(b,w,y+.14,1.88,1,Math.round(w*1.85))
    for (const s of sides) b.at(s*(w/2-.15),y+.14,1,s*PI/2,() => rail(b,1.85,0,0,1,4))
  }
}

function loggia(b: Model, w: number, d: number, h: number, count: number) {
  for (let j=0;j<4;j++) b.at(0,0,0,j*PI/2,() => {
    const z = (j%2 ? w : d)/2-.4, span = (j%2 ? d : w)-.8, pitch = span/count
    for (let i=0;i<count;i++) {
      const x = -span/2+i*pitch
      column(b,x,0,z,h*.69,.216,8)
      b.at(x+pitch*.5,0,z,0,() => arch(b,.68*h,pitch/2,h*.24,h,.54,.14,6))
    }
    band(b,span,h-.03,z+.28,.38)
  })
  b.box(ivory,0,h+.27,0,w,.39,d)
}

export function residence(name: PartName) {
  const [w,d,h] = sizes[name], id = name==='villa-dome' ? 9 : Number(name.slice(6))
  const stairs = id===4 || id===9
  const floor = stairs ? 1.98 : .54
  const apron = stairs ? 3.38 : id===2 || id===6 || id===7 ? 2.47 : 1.3
  const roof = h-[0,.78,.8,4.6,.86,1.15,.88,5.55,4.85,9.7][id]
  const levels = [0,2,3,2,2,2,3,3,2,2][id]
  const pitch = (roof-floor)/levels, front = d/2-apron, back = -d/2+.36
  const z = (front+back)/2, depth = front-back, width = w-.74
  const porch = id===8 || id===9
  const entry = front-(porch ? 2.7 : 0)
  const sockets = {
    door: [0,floor,entry+.27], stand: [0,floor,front+.13], lamp: [w*.38,0,d/2-.4],
    roof: [0,roof,front-1], awning: [0,floor+pitch-.9,front+1.42],
  } as const
  const tint = shutters[id%4], flat = h-roof<2
  const rows = w>=16 ? 5 : 3

  // Parapet, awnings, green tubs and washing on the flat roofs.
  function terrace(b: Model) {
    const y = roof, rim = Math.min(.8,h-roof), d0 = depth-(id===7 ? 1.5 : 0), w0 = width-(id===7 ? 1.5 : 0)
    if (id!==4) for (const s of sides) {
      b.box(ivory,s*(w0/2-.1),y+rim/2,z,.24,rim,d0)
      b.box(ivory,0,y+rim/2,z+s*(d0/2-.1),w0,rim,.24)
      b.box(s>0 ? 'turquoise' : gilt,0,y+rim-.1,z+s*(d0/2-.1),w0+.06,.1,.3)
    }
    if (!flat || id===4) return
    const side = id%2 ? 1 : -1
    flowerBox(b,side*w0*.22,y+.2,z+d0/2-.5,w0*.42)
    b.at(-side*w0*.22,y,z-d0*.1,0,() => {
      for (const u of sides) for (const v of sides) b.rod('timber',[u*1.3,0,v*1.05],[u*1.3,2.05+.2*v,v*1.05],.05,4)
      for (const u of sides) b.patch(id===5 ? 'cloth-saffron' : id===2 ? 'cloth-blue' : 'cloth-red',4,3,(p,q) =>
        [u*(p-.5)*2.9,2.05+.42*(q-.5)-.22*sin(PI*p),(q-.5)*2.4])
      b.box('cloth-red',0,.2,-.4,2,.4,.8)
    })
    b.at(side*w0*.2,y,z-d0*.22,.3*side,() => {
      for (const u of sides) b.rod('timber',[u*1.2,0,0],[u*1.2,1.9,0],.04,4)
      for (let i=0;i<3;i++) for (const u of sides) b.quad(i===1 ? 'cloth-blue' : ivory,
        [i*.78-.78-u*.34,.9,.1*u],[i*.78-.78+u*.34,.8,.1*u],[i*.78-.78+u*.34,1.85,0],[i*.78-.78-u*.34,1.85,0])
    })
  }
  function middle(b: Model) {
    b.box(shade,0,floor/2,z,width+.44,floor,depth+.44)
    b.patch(ivory,1,3,(u,v) => [(u-.5)*w*(stairs ? .63 : .52),floor*v,front+apron*(1-v)])
    for (let j=0;j<levels;j++) {
      const y = floor+j*pitch, recess = porch && j===0 ? 2.7 : 0, inset = id===7 && j===2 ? .74 : 0
      const span = width-2*inset, deep = depth-recess-2*inset
      b.box(ivory,0,y+pitch/2,z-recess/2,span,pitch,deep)
      const face = (yaw: number, x: number, at: number, length: number, n: number, main: boolean) => b.at(x,y,at,yaw,() => {
        for (let i=0;i<n;i++) {
          const door = main && !j && i===(n-1)/2, u = (i+.5)*length/n-length/2
          opening(b,u,door ? 0 : .6,Math.min(door ? 2.2 : 1.45,length/n*.5),pitch-(door ? 1.1 : 1.75),door,tint,length/n>2.8)
        }
        b.quad('turquoise',[-length/2,pitch-.72,.06],[length/2,pitch-.72,.06],[length/2,pitch-.32,.06],[-length/2,pitch-.32,.06])
        for (const h of [.74,.3]) b.quad(gilt,[-length/2,pitch-h-.05,.08],[length/2,pitch-h-.05,.08],[length/2,pitch-h+.03,.08],[-length/2,pitch-h+.03,.08])
      })
      face(0,0,front-inset-recess,span,rows,true)
      face(PI,0,back+inset,span,rows,false)
      for (const s of sides) face(s*PI/2,s*span/2,z-recess/2,deep,depth>10 ? 2 : 1,false)
      b.box(ivory,0,y+pitch-.13,z,span+.68,.26,depth+.68-2*inset)
      if (recess) for (let i=-2;i<=2;i++) b.turn(ivory,i*width*.226,front-.17,[[y,.4],[y+.3,.29],[y+pitch-.4,.26],[y+pitch,.45]],6)
      if (j && (id===6 || (id===2 || id===7) && j===1)) {
        const m = id===2 ? brass : ivory, l = span*.67, t = id===2 ? pitch-.55 : 1
        b.box(m,0,y,front+1,l,.26,2.08)
        b.box(m,0,y+t/2+.13,front+1.9,l,t*(id===2 ? 1 : .5),.14)
        b.box(gilt,0,y+t+.15,front+1,l+.1,.12,2.12)
        if (id===2) {
          const h = t-.5, g = y+.38, f = front+1.99
          for (const s of sides) b.box(m,s*l*.49,y+t/2+.13,front+1,.12,t,1.9)
          for (let i=-1;i<=1;i++) {
            const x = i*l/3, r = l/6-.12
            b.quad('glass',[x-r,g,f],[x+r,g,f],[x+r,g+h,f],[x-r,g+h,f])
            for (let k=0;k<4;k++) for (const s of sides) {
              const u = x+s*r*.5, v = g+h*(k+.5)/4
              b.quad(gilt,[u-r*.42,v,f+.03],[u,v-h*.1,f+.03],[u+r*.42,v,f+.03],[u,v+h*.1,f+.03])
            }
          }
        }
        if (id!==2) flowerBox(b,0,y+.75,front+2.08,l*.8)
      }
    }
    if (id===1 || id===4) b.at(0,floor+pitch-1.72,front+.81,0,() => {
      const m = id===1 ? 'cloth-red' : 'cloth-blue', l = w*.81
      for (let i=0;i<8;i++) b.quad(i%2 ? ivory : m,[l*(i/8-.5),.3,.8],[l*((i+1)/8-.5),.3,.8],[l*((i+1)/8-.5),1.25,-.8],[l*(i/8-.5),1.25,-.8])
      b.quad(m,[-l/2,.02,.8],[l/2,.02,.8],[l/2,.3,.8],[-l/2,.3,.8])
    })
    if (id===3 || id===7 || porch) {
      const l = id===9 ? 13.6 : id===7 ? 6 : id===3 ? 7 : 9, y = id===9 ? 4.4 : 2.47
      b.at(id===8 ? -4 : 0,roof,z-.48,0,() => {
        b.box(ivory,0,y/2,0,l-.6,y,l-.6)
        for (let j=0;j<4;j++) b.at(0,0,0,j*PI/2,() => {
          for (const s of sides) opening(b,s*l*.21,.1,l*.27,y*.82,false,tint,false)
        })
        b.box(gilt,0,y+.2,0,l,.32,l)
        const height = h-roof-y-.46
        b.patch(id===7 ? gilt : blue,5,10,(u,v) => [l*.42*cos(u*PI/2)*sin(2*PI*v),y+.4+height*.78*sin(u*PI/2),-l*.42*cos(u*PI/2)*cos(2*PI*v)])
        b.rod(gilt,[0,y+height*.76,0],[0,h-roof,0],.12,4,.02)
      })
    }
    terrace(b)
  }
  function draw(b: Model) {
    terrace(b)
    for (let j=0;j<levels;j++) {
      const y = floor+j*pitch, inset = id===7 && j===2 ? .74 : 0
      b.at(0,y,back+inset,PI,() => {
        for (let i=0;i<rows;i++) opening(b,(i-(rows-1)/2)*(width-2*inset)/rows,.6,1.4,pitch-1.75,false,tint)
      })
      if (!j && !stairs) for (const s of sides) flowerBox(b,s*w*.335,y+.34,front+.3+(id===1 ? .1 : 0),1.5)
    }
    b.box(ivory,0,floor/2,z,width+.44,floor,depth+.44)
    const stairWidth = stairs ? w*.63 : w*.52
    b.at(0,0,front+apron*.5,0,() => steps(b,stairWidth,floor,apron,stairs ? 11 : 3))
    if (stairs) for (const s of sides) {
      const x = s*(stairWidth*.5+.29)
      b.box(ivory,x,1,front+.38,.56,2,1)
      b.rod(ivory,[x,.97,d/2-.32],[x,floor+.95,front],.29,6)
      b.box(ivory,x,.51,d/2-.32,.62,1.02,.62)
      b.repeat(spike,x,1.02,d/2-.32,.72)
    }
    for (let j=0;j<levels;j++) {
      const y = floor+j*pitch
      const recess = porch && j===0 ? 2.7 : 0
      const offset = id===7 && j===2 ? .74 : 0
      const span = width-2*offset
      b.box(ivory,0,y+pitch/2,z-recess/2,span,pitch,depth-recess-2*offset)
      b.at(0,y,front-offset-recess,0,() => {
        if (id===5 && j===1) {
          for (let i=-1;i<=1;i++) b.at(i*3.23,.1,.15,0,() => screen(b,3.18,pitch-.98,true))
        } else {
          const n = w>=16 ? 5 : 3
          for (let i=-(n-1)/2;i<=n/2;i++) {
            const door = i===0 && j===0
            const sill = door || j && id===6 ? 0 : .49
            const size = Math.min(door ? 2.8 : 2.05,span/n*.73)
            b.at(i*span/n,sill,.022,0,() => windowBay(b,size,pitch-1.08-sill,door))
            const gap = span/n-size*1.14, tall = (pitch-1.08-sill-size*.43)
            if (!door && gap>.5) for (const s of sides) b.at(i*span/n+s*(size*.58+gap*.17),sill,.12,-s*.35,() => {
              const leaf = (m: Material, l: number, y0: number, y1: number, d: number, colour?: number) =>
                b.quad(m,[-l,y0,d],[l,y0,d],[l,y1,d],[-l,y1,d],colour)
              leaf('turquoise',gap*.2,0,tall,.03,tint)
              for (const f of [.25,.75]) leaf(gilt,gap*.21,tall*f-.035,tall*f+.035,.05)
            })
          }
        }
        for (const s of sides) b.box(ivory,s*(span/2-.2),pitch/2,.063,.44,pitch,.32)
      })
      if (recess) for (let i=-2;i<=2;i++) column(b,i*width*.226,y,front-.17,pitch,.29)
      for (const s of sides) b.at(s*span/2,y,z-recess/2,s*PI/2,() => {
        const n = depth>10 && id!==9 ? 2 : 1
        for (let i=0;i<n;i++) b.at((i-(n-1)/2)*(depth-recess-2*offset)/n,.64,0,0,() =>
          windowBay(b,1.21,pitch-1.94,false))
      })
      b.at(0,y+pitch,z,0,() => {
        b.box(shade,0,-.45,0,span+.19,.24,depth+.19-2*offset)
        b.box(ivory,0,-.13,0,span+.68,.26,depth+.68-2*offset)
        band(b,span,-.79,depth*.5+.19-offset,.45)
      })
      if (j && (id===6 || id===2 && j===1 || id===7 && j===1))
        b.at(0,y,front,0,() => balcony(b,span*.67,0,id===2,pitch-.4))
    }
    if (id===1) for (const s of sides) b.at(s*width/3,.94,front+.56,0,() => {
      b.box(brass,0,0,0,2.12,.19,.48)
      for (let i=-3;i<=3;i++) b.rod(gilt,[i*.267,4.19,-.16],[i*.267,4.97,-.16],.038,6)
      for (const f of [4.18,4.95]) b.box(gilt,0,f,-.16,2,.067,.14)
      for (let j=-1;j<=1;j++) b.turn(blue,j*.58,0,[[.1,.09],[.24,.17],[.37,.11],[.51,.057],[.54,.085],[.56,0]],9)
    })
    if (id===1 || id===4) b.at(0,floor+pitch-1.72,front+.81,0,() => awning(b,w*.81,1.64,1.25,id===1 ? 'cloth-red' : 'cloth-blue'))
    if (id===3 || id===7 || porch) {
      const villa = id===9, tower = id===7
      const l = villa ? 13.6 : tower ? 6 : id===3 ? 7 : 9
      const y = villa ? 4.4 : 2.47
      b.at(id===8 ? -4 : 0,roof,z-.48,0,() => {
        loggia(b,l,l,y,2)
        const height = h-roof-y-.46
        dome(b,y+.46,l*.42,height*.78,tower ? gilt : blue,12)
        b.repeat(spike,0,y+.46+height*.77,0,height*.23)
      })
    }
    for (const s of sides) {
      const x = s*(width/2-(id===7 ? 1 : .21))
      b.repeat(spike,x,roof,front-.26,(h-roof)>2 ? .87 : h-roof)
      b.box(ivory,x,roof+.18,z,.28,.36,depth)
    }
    if (id===8) b.at(5,roof,front-.21,0,() => rail(b,7,0,0,1,14))
  }
  return { draw,middle,sockets }
}
