import { awning } from './market.ts'
import { blue, brass, gilt, ivory, shade, sides, tau, Model } from './model.ts'
import type { Material, PartName } from './parts.ts'

const { sin, cos, PI } = Math

// A jar turned on few sides. Tables, stalls and thresholds hold dozens.
export function jar(b: Model, m: Material, x: number, y: number, z: number, r: number, h: number, colour?: number) {
  b.turn(m,x,z,[[y,.55*r],[y+.45*h,r],[y+.8*h,.42*r],[y+h,.6*r]],7,colour)
}

// A spray of leaves about a dark heart, laid on like single strokes.
function spray(b: Model, x: number, y: number, z: number, r: number, k: number) {
  b.oval('leaf',x,y,z,r*.72,r*.6,r*.72,5,[0x1d5a35,0x24693a,0x16492f][k%3])
  for (let i=0;i<13;i++) {
    const a = i*2.4+k, v = -.55+1.5*(i+.5)/13, d = Math.sqrt(Math.max(.1,1-v*v*.8))*r*.74, l = r*(.62+.3*b.rand())
    b.at(x+sin(a)*d,y+v*r*.62,z+cos(a)*d,a+.9*(b.rand()-.5),() => {
      const tint = [0x3f8f40,0x6fae3c,0xa3c94a,0x2c7a45][(i+k)%4], w = l*.36
      for (const s of sides) b.patch('leaf',2,1,(u,t) =>
        [s*(t-.5)*2*w*Math.sin(.35+u*2.6),l*(.45*u-.3*u*u)+.02,l*(u-.25)+.004*s],tint)
      if (i%4===1) for (let j=0;j<4;j++) b.quad('blossom',[0,.06,.3*l],[.07*sin(j*1.57+.6),.12,.3*l+.07*cos(j*1.57+.6)],
        [.1*sin(j*1.57),.13,.3*l+.1*cos(j*1.57)],[.07*sin(j*1.57-.6),.12,.3*l+.07*cos(j*1.57-.6)],k%2 ? 0xfff0e4 : 0xff9db0)
    })
  }
}

function tubTree(b: Model) {
  b.box(ivory,0,.4,0,1.02,.66,1.02)
  b.box(gilt,0,.75,0,1.12,.08,1.12)
  b.box(blue,0,.42,0,1.05,.24,1.05)
  b.box('leaf',0,.8,0,.92,.06,.92,0x4a3324)
  b.rod('timber',[0,.8,0],[.07,1.35,.03],.11,6,.085)
  b.rod('timber',[.07,1.35,.03],[-.02,2,.05],.085,6,.065)
  for (let i=0;i<6;i++) {
    const a = i*tau/6+.35*sin(i*2.3), out = .58+.2*sin(i*3.1), y = 2.55+.24*(i%3)
    const tip: [number,number,number] = [sin(a)*out,y,cos(a)*out]
    b.rod('timber',[-.02,1.72+.05*i,.05],[tip[0]*.55,2.15+.12*(i%3),tip[2]*.55],.05,4,.034)
    b.rod('timber',[tip[0]*.55,2.15+.12*(i%3),tip[2]*.55],tip,.034,4,.015)
    spray(b,tip[0],y+.05,tip[2],.43+.08*b.rand(),i)
  }
  b.rod('timber',[-.02,2,.05],[.03,3.1,0],.06,4,.02)
  spray(b,.02,3.3,-.03,.5,6)
  spray(b,-.1,2.85,.12,.5,7)
}

function sitting(b: Model, x: number, z: number, m: Material) {
  b.oval(m,x,.24,z,.34,.23,.34,8)
  b.turn(gilt,x,z,[[.21,.35],[.27,.35]],8)
}

function carpet(b: Model) {
  const layer = (m: Material, w: number, d: number, y: number, colour?: number) =>
    b.quad(m,[-w/2,y,d/2],[w/2,y,d/2],[w/2,y,-d/2],[-w/2,y,-d/2],colour)
  layer('cloth-saffron',4.2,3,.018)
  layer('cloth-red',3.86,2.66,.026,0xb8152f)
  layer('cloth-blue',3.1,1.9,.034)
  for (let i=-1;i<=1;i++) b.quad('cloth-saffron',[i*.95-.42,.042,0],[i*.95,.042,.72],[i*.95+.42,.042,0],[i*.95,.042,-.72],i ? 0xf4c777 : 0xe0452f)
  for (const s of sides) for (let i=0;i<7;i++) b.quad(ivory,[s*2.1,.012,i*.42-1.4],[s*2.1+s*.22,.012,i*.42-1.4],
    [s*2.1+s*.22,.012,i*.42-1.4-.16*s],[s*2.1,.012,i*.42-1.4-.16*s])
  sitting(b,-1.35,-.62,'cloth-saffron')
  sitting(b,1.3,-.7,'cloth-red')
  sitting(b,.05,1.05,'turquoise')
  b.disc(brass,0,.26,-.1,.5,.045,12)
  b.turn(brass,0,-.1,[[.03,.32],[.26,.08]],6)
  jar(b,gilt,-.12,.3,-.16,.12,.38)
  jar(b,ivory,.2,.3,0,.07,.11)
  jar(b,ivory,.05,.3,.16,.07,.11)
}

function table(b: Model) {
  b.disc('timber',0,.7,0,.62,.07,12)
  b.turn('timber',0,0,[[0,.34],[.08,.3],[.14,.08],[.7,.12]],7)
  b.box(ivory,0,.79,0,.62,.05,.62)
  for (let i=0;i<4;i++) for (let j=0;j<4;j++) if ((i+j)%2)
    b.quad('onyx',[i*.14-.28,.82,j*.14-.14],[i*.14-.14,.82,j*.14-.14],[i*.14-.14,.82,j*.14-.28],[i*.14-.28,.82,j*.14-.28])
  for (let i=0;i<7;i++) b.turn(i%2 ? gilt : 'cloth-red',.21*sin(i*2.4),.21*cos(i*2.4),[[.82,.03],[.92,.012],[.95,0]],5)
  for (const s of sides) {
    b.disc('timber',0,.39,s*1.02,.27,.06,9)
    b.quad('cloth-saffron',[-.2,.455,s*1.02+.2],[.2,.455,s*1.02+.2],[.2,.455,s*1.02-.2],[-.2,.455,s*1.02-.2])
    for (let i=0;i<3;i++) b.rod('timber',[.2*sin(i*2.1),0,s*1.02+.2*cos(i*2.1)],[.13*sin(i*2.1),.4,s*1.02+.13*cos(i*2.1)],.034,4)
  }
  jar(b,blue,.44,.77,.2,.1,.3)
}

function sack(b: Model, x: number, y: number, z: number, s: number, goods?: number) {
  b.turn('cloth-saffron',x,z,[[y,0],[y+.04*s,.3*s],[y+.32*s,.37*s],[y+.62*s,.27*s],[y+.7*s,.31*s]],8,0xc9a26b)
  if (goods) b.turn('blossom',x,z,[[y+.6*s,.27*s],[y+.76*s,.12*s],[y+.79*s,0]],8,goods)
  else b.turn('cloth-saffron',x,z,[[y+.62*s,.27*s],[y+.74*s,.09*s],[y+.88*s,.17*s],[y+.86*s,0]],7,0xb08a55)
}

function sacks(b: Model) {
  sack(b,-.62,0,.1,1.1,0xf5a712)
  sack(b,.1,0,.32,1,0xc8321c)
  sack(b,.74,0,.05,1.12,0x7c9b3a)
  sack(b,-.24,0,-.5,1.2)
  sack(b,.5,0,-.55,1.15)
  sack(b,.1,.66,-.46,1)
}

function cask(b: Model, x: number, y: number, z: number, lying = false) {
  const p = [[0,0],[0,.29],[.24,.36],[.52,.385],[.8,.36],[1.02,.29],[1.02,0]]
  b.at(x,y,z,0,() => {
    if (lying) b.patch('timber',6,9,(u,v) => {
      const [h,r] = p[Math.round(u*6)]
      return [r*cos(tau*v),.385+r*sin(tau*v),h-.5]
    },0xa8642e)
    else b.turn('timber',0,0,p,9,0xa8642e)
    for (const h of [.16,.8]) if (!lying) b.turn(brass,0,0,[[h,.352],[h+.07,.378]],9)
  })
}

function casks(b: Model) {
  cask(b,-.5,0,-.36)
  cask(b,.38,0,-.42)
  cask(b,-.42,0,.52,true)
  cask(b,.42,0,.52,true)
  cask(b,0,.68,.52,true)
  cask(b,-.06,1.02,-.4)
}

function nets(b: Model) {
  for (const s of sides) {
    b.rod('timber',[s*1.6,0,.34],[s*1.6,1.9,0],.06)
    b.rod('timber',[s*1.6,0,-.34],[s*1.6,1.9,0],.06)
  }
  b.rod('timber',[-1.75,1.86,0],[1.75,1.86,0],.055)
  for (const s of sides) for (let i=0;i<=9;i++) {
    const x = -1.5+i/3
    b.rod('timber',[x,1.86,.05*s],[x*.96+.1*sin(i*2),.35+.18*sin(i*1.7),s*(.36+.1*sin(i))],.014,3)
  }
  for (const s of sides) for (let j=0;j<5;j++)
    b.rod('timber',[-1.5,1.6-j*.27,s*(.1+j*.06)],[1.5,1.56-j*.27,s*(.1+j*.06)],.014,3)
  for (let i=0;i<8;i++) b.oval('cloth-red',-1.4+i*.4,.34+.15*sin(i*1.7),.42,.08,.08,.08,5,i%2 ? 0xffa52b : 0xe23a24)
  b.turn('timber',.9,.95,[[0,.32],[.36,.44],[.36,.38],[.1,.3]],8,0xb98743)
  for (let i=0;i<6;i++) b.oval('glass',.9+.17*sin(i*2.1),.35,.95+.17*cos(i*2.1),.075,.05,.24,5,0x8fd0e4)
}

function cart(b: Model) {
  for (const s of sides) {
    const x = s*.86
    for (let i=0;i<10;i++) {
      const a = i*tau/10, c = (i+1)*tau/10
      b.rod('timber',[x,.62+.6*sin(a),.6*cos(a)],[x,.62+.6*sin(c),.6*cos(c)],.052,4)
      if (i%2) b.rod('timber',[x,.62,0],[x,.62+.6*sin(a),.6*cos(a)],.03,4)
    }
    b.box(brass,x,.62,0,.16,.17,.17)
    b.box('timber',s*.72,1.02,0,.07,.44,2.2,0x1c6f86)
    b.rod('timber',[s*.62,.78,1.05],[s*.5,.5,2.5],.05,5)
  }
  b.box('timber',0,.8,0,1.45,.09,2.2)
  for (const s of sides) b.box('timber',0,1.02,s*1.08,1.45,.44,.06,0xc8452a)
  const fruit = [0xf6a21c,0xe5322a,0x8dbb35,0xf2cf3a]
  for (let i=0;i<4;i++) for (let j=0;j<4;j++)
    b.oval('blossom',-.48+.32*i+.04*(j%2),1.17+.12*((i+j)%2),-.74+.46*j,.2,.19,.23,5,fruit[(j+(i>1 ? 1 : 0))%4])
  b.rod('timber',[0,.8,-1.0],[0,0,-1.1],.045,4)
}

function basin(b: Model) {
  b.turn(ivory,0,0,[[0,1.75],[.16,1.75],[.24,1.5],[.62,1.62],[.7,1.56],[.7,1.36],[.4,1.34]],8)
  b.turn(blue,0,0,[[.3,1.58],[.52,1.64]],8)
  b.turn(gilt,0,0,[[.54,1.64],[.6,1.66]],8)
  b.disc(blue,0,.5,0,1.36,.05,12)
  b.turn(ivory,0,0,[[.5,.34],[.7,.18],[1.35,.14],[1.5,.62],[1.66,.7],[1.62,.55],[1.5,.1]],10)
  b.turn(gilt,0,0,[[1.6,.12],[1.86,.16],[2.02,.05],[2.24,0]],7)
  for (let i=0;i<7;i++) b.at(0,0,0,i*tau/7,() => b.patch(blue,5,3,(u,v) =>
    [.03*sin(tau*v),1.66+.5*u-1.62*u*u,.64+.48*u+.03*cos(tau*v)],0xa9e4ff))
}

// A silk canopy fourteen metres from wall to wall, hung with flowers and two
// lamps. Origin under the centre at the height of the hooks.
function canopy(b: Model) {
  const w = 1.3
  const at = (u: number, v: number): [number,number,number] =>
    [-7+14*u,-1.15*(1-(2*u-1)**2)-.22*sin(PI*v)+.09*sin(6*PI*u)*(v-.5),w*(2*v-1)*(.8+.2*Math.abs(2*u-1))]
  const silk: Material[] = ['cloth-saffron',ivory,'turquoise',ivory,'cloth-saffron']
  for (const [j,m] of silk.entries()) for (const s of sides)
    b.patch(m,14,2,(u,v) => { const [x,y,z] = at(u,(j+(s>0 ? 1-v : v))/5); return [x,y+.006*s,z] },m===ivory ? 0xfff6e6 : m==='turquoise' ? 0x2fb7bd : 0xffb03a)
  for (const e of [0,1]) {
    for (let i=0;i<10;i++) b.rod(gilt,at(i/10,e),at((i+1)/10,e),.03,4)
    for (let i=0;i<23;i++) {
      const [x,y,z] = at((i+.5)/23,e), drop = .1+.13*Math.abs(sin(i*1.05))
      for (const s of sides) b.quad('leaf',[x-.2*s,y+.04,z],[x-.13*s,y-drop,z],[x+.13*s,y-drop,z],[x+.2*s,y+.04,z],i%2 ? 0x4f9a45 : 0x2c7a45)
      b.oval('blossom',x+.12,y-drop*.6,z,.12,.1,.11,4,[0xffe9ee,0xff7d99,0xfff3df][i%3])
    }
  }
  for (const u of [.31,.69]) {
    const [x,y] = at(u,.5)
    b.rod(gilt,[x,y,0],[x,y-.5,0],.018,3)
    b.turn('glass',x,0,[[y-1.05,.05],[y-.93,.2],[y-.66,.2],[y-.52,.06]],8,0xffde77)
    b.turn(gilt,x,0,[[y-.58,.18],[y-.48,.03]],8)
  }
}

function washing(b: Model) {
  for (const s of sides) b.rod('timber',[s*2.2,0,0],[s*2.2,2.1,0],.05,5)
  b.rod('timber',[-2.2,2,0],[2.2,2,0],.014,3)
  for (let i=0;i<5;i++) {
    const x = -1.65+i*.84, m = [ivory,'cloth-blue','cloth-saffron',ivory,'cloth-red'][i] as Material
    for (const s of sides) b.patch(m,3,2,(u,v) => [x+(s>0 ? v-.5 : .5-v)*.7,2-u*(1.05+.3*(i%2)),.13*u*sin(3*v+i)+.004*s])
  }
}

function brassware(b: Model) {
  for (let i=0;i<9;i++) {
    const x = -1.35+i*.34, z = .2+.42*(i%3)
    if (i%3===2) b.turn(brass,x,z,[[1.14,.05],[1.17,.2],[1.24,.24],[1.2,0]],9)
    else jar(b,i%2 ? brass : gilt,x,1.14,z,.15,.32+.1*(i%2))
  }
  for (let i=0;i<6;i++) {
    const x = -1.3+i*.52, y = 1.86-.1*(i%2)
    b.rod(gilt,[x,2.35,.9],[x,y,.9],.012,3)
    b.turn('glass',x,.9,[[y-.36,.03],[y-.28,.12],[y-.1,.12],[y,.04]],6,[0xff9b3c,0x3fc3d8,0xf2475a][i%3])
    b.turn(brass,x,.9,[[y-.02,.13],[y+.06,.02]],6)
  }
}

function spices(b: Model) {
  const heaps = [0xf2a516,0xc9301a,0x8a9a35,0x7b3b1f,0xe8c545,0xd96a22,0xa4243a,0xf3e2b0]
  for (let i=0;i<8;i++) {
    const x = -1.23+.82*(i%4), z = .16+.64*Math.floor(i/4)
    b.turn(i%3 ? brass : blue,x,z,[[1.14,.2],[1.3,.34]],8)
    b.turn('blossom',x,z,[[1.28,.32],[1.44,.19],[1.62,0]],8,heaps[i])
  }
  for (let i=0;i<7;i++) for (let j=0;j<3;j++)
    b.oval('blossom',-1.35+i*.45,2.14-.13*j,.95,.055,.075,.055,4,i%2 ? 0xd8281f : 0xf3e4c0)
}

function stand(b: Model, name: PartName) {
  const brazen = name==='stall-brass'
  b.at(0,1.93,0,0,() => awning(b,3.4,2.55,1.07,brazen ? 'cloth-blue' : 'cloth-saffron'))
  for (const s of sides) {
    b.box('timber',s*1.51,1.48,-1.13,.14,2.96,.16)
    b.box('timber',s*1.51,1.09,1.12,.14,2.18,.16)
  }
  b.box('timber',0,.55,.4,3.2,1.1,1.4,0x7a4526)
  for (let i=-1;i<=1;i++) b.box(brazen ? 'cloth-red' : 'cloth-blue',i*1.04,.66,1.13,.96,.86,.05,brazen ? 0x7d1f58 : 0x12857e)
  b.box(gilt,0,1.1,1.12,3.26,.07,.09)
  if (brazen) brassware(b)
  else spices(b)
}

// One bay of the great retaining walls: a blind arch with a tiled back, a
// bench at its foot and hanging green. Nominally 8 by 18 m.
function bay(b: Model) {
  const r = 2.55, spring = 10.2, at = (u: number, inset: number): [number,number] =>
    [-(r+inset)*cos(PI*u),spring+(r+inset)*sin(PI*u)]
  for (const s of sides) {
    b.box(ivory,s*3.62,8.35,.2,.76,16.7,.5)
    b.box(ivory,s*3.62,.6,.27,1,1.2,.66)
    b.box(gilt,s*3.62,15.3,.3,.9,.2,.56)
  }
  b.quad('turquoise',[-r,1.5,.03],[r,1.5,.03],[r,spring,.03],[-r,spring,.03],0x2c93a8)
  b.patch('turquoise',8,1,(u,v) => v ? [...at(u,0),.03] : [-r*cos(PI*u),spring,.03],0x2c93a8)
  b.patch(ivory,8,1,(u,v) => [...at(u,.5*v),.3])
  b.patch(shade,8,1,(u,v) => [...at(u,0),.03+.27*v])
  b.patch(gilt,8,1,(u,v) => [...at(u,.5+.13*v),.32])
  for (const s of sides) {
    b.box(ivory,s*(r+.25),5.85,.17,.5,8.7,.3)
    b.box(gilt,s*(r+.25),spring,.2,.66,.22,.4)
  }
  for (let j=0;j<3;j++) for (const s of sides) b.quad(gilt,[s*1.05-.62,3+j*2.6,.05],[s*1.05,3.9+j*2.6,.05],[s*1.05+.62,3+j*2.6,.05],[s*1.05,2.1+j*2.6,.05])
  b.box(ivory,0,.75,.32,2*r+1,1.5,.64)
  b.box(ivory,0,14.4,.12,8,.34,.32)
  b.box(shade,0,14.15,.08,8,.18,.2)
  for (let i=0;i<6;i++) {
    const x = -2.1+i*.84, l = .7+.55*Math.abs(sin(i*2.3))
    b.quad('leaf',[x-.2,1.6-l,.72],[x+.2,1.6-l,.72],[x+.42,1.72,.62],[x-.42,1.72,.62],i%2 ? 0x3c8a44 : 0x6fae48)
    b.oval('blossom',x,1.68,.5,.34,.2,.24,4,[0xff4d73,0xffd34d,0xfff1ea][i%3])
  }
}

// Its shape from afar. Always drawn, just behind the faces of the full bay.
export function flatBay(b: Model) {
  const r = 2.55, spring = 10.2
  b.quad('turquoise',[-r,1.5,.01],[r,1.5,.01],[r,spring,.01],[-r,spring,.01],0x2c93a8)
  b.patch('turquoise',4,1,(u,v) => v ? [-r*cos(PI*u),spring+r*sin(PI*u),.01] : [-r*cos(PI*u),spring,.01],0x2c93a8)
  b.patch(gilt,4,1,(u,v) => [-(r+.65*v)*cos(PI*u),spring+(r+.65*v)*sin(PI*u),.18])
  b.quad('leaf',[-r,.9,.2],[r,.9,.2],[r,1.8,.2],[-r,1.8,.2])
  for (const s of sides) b.quad(shade,[s*3.62-.38,0,.2],[s*3.62+.38,0,.2],[s*3.62+.38,16,.2],[s*3.62-.38,16,.2])
}

export function street(b: Model, name: PartName) {
  switch (name) {
    case 'tub-tree': return tubTree(b)
    case 'carpet': return carpet(b)
    case 'game-table': return table(b)
    case 'sacks': return sacks(b)
    case 'casks': return casks(b)
    case 'nets': return nets(b)
    case 'cart': return cart(b)
    case 'basin': return basin(b)
    case 'lamp-garland': return canopy(b)
    case 'washing': return washing(b)
    case 'blind-bay': return bay(b)
    default: return stand(b,name)
  }
}
