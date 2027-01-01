import { ink, Shell } from './shell.ts'

// Repeated joinery. Origin in the middle of the foot, back against the wall, face to +Z.
const {oak,beam,iron}=ink
function casement(s:Shell,lights:number,h=1.18,frame=beam,sill=ink.pale) {
  const pane=.5, w=lights*pane
  s.quad([-w/2,0,.03],[w/2,0,.03],[w/2,h,.03],[-w/2,h,.03],ink.glass,'glass',0)
  for(const x of [-w/2-.05,w/2+.05]) s.box(x,-.06,.07,.11,h+.12,.14,frame,'timber','flr')
  s.box(0,h,.08,w+.24,.13,.18,frame,'timber','ftu')
  s.box(0,-.13,.11,w+.32,.12,.24,sill,'ashlar','ftlru')
  for(let i=1;i<lights;i++) s.box(i*pane-w/2,0,.05,.065,h,.07,frame,'timber','flr')
}
function door(s:Shell,tint:number,arch:boolean) {
  const w=1.06,h=2.24
  s.quad([w/2,0,.02],[w/2,h,.02],[-w/2,h,.02],[-w/2,0,.02],tint,'timber')
  for(const x of [-.35,-.12,.12,.35]) s.box(x,0,.03,.012,h,.03,ink.iron,'timber','f')
  for(const y of [.45,1.65]) s.box(-.1,y,.035,.8,.07,.03,iron,'timber','ft')
  s.box(.34,1.05,.06,.1,.1,.06,iron,'timber','fltr')
  for(const k of [-1,1]) s.box(k*(w/2+.1),0,.08,.2,h,.2,arch?ink.pale:beam,arch?'ashlar':'timber','flr')
  if(arch) for(let i=0;i<5;i++) {
    const a=(i/5-.5)*2.2, b=((i+1)/5-.5)*2.2, y=h-.36
    s.quad([.52*Math.sin(a),y+.42*Math.cos(a),.18],[.52*Math.sin(b),y+.42*Math.cos(b),.18],
      [.78*Math.sin(b),y+.7*Math.cos(b),.18],[.78*Math.sin(a),y+.7*Math.cos(a),.18],ink.pale,'ashlar',i/5)
  } else {
    s.box(0,h,.1,w+.5,.2,.24,beam,'timber','ftlru')
    s.quad([-.95,h+.3,.75],[.95,h+.3,.75],[.95,h+.72,0],[-.95,h+.72,0],ink.tile,'tile')
    s.quad([-.95,h+.3,.75],[-.95,h+.66,0],[.95,h+.66,0],[.95,h+.3,.75],oak,'timber')
    for(const k of [-1,1]) s.rod([k*.8,h-.45,.02],[k*.8,h+.32,.6],.05,beam,'timber',.05,4)
  }
  for(let i=0;i<4;i++) s.box(0,-.17*(i+1),.2+.15*i,1.5+.16*i,.17,.5+.3*i,ink.stone,'ashlar','flrt')
}
function shutters(s:Shell,tint:number) {
  for(const k of [-1,1]) s.within(s.turned(k*.52,k*-.16),()=>{
    s.box(k*.24,-.02,.06,.46,1.22,.05,tint,'timber','flrtb')
    for(const y of [.18,.94]) s.box(k*.24,y,.1,.42,.07,.03,tint,'timber','ft')
  })
}
function pots(s:Shell,n:number) {
  for(let i=0;i<n;i++) {
    const x=(i-(n-1)/2)*.36, h=.62+.3*s.rng(), t=s.rng()<.25?ink.brick:ink.pot
    s.turn(x,0,[[0,.15],[h*.84,.12],[h*.87,.17],[h-.08,.1]],t,'plaster',6,i)
  }
}
export const parts:Record<string,(s:Shell)=>void>={
  'window-1':s=>casement(s,1), 'window-2':s=>casement(s,2), 'window-3':s=>casement(s,3), 'window-4':s=>casement(s,4,1.24),
  'window-s':s=>casement(s,2,1.3,ink.pale),
  'round':s=>{
    const at=(i:number,r:number,z:number):[number,number,number]=>[r*Math.sin(i*Math.PI/6),.5+r*Math.cos(i*Math.PI/6),z]
    s.poly(Array.from({length:12},(_,i)=>at(-i,.42,.03)),ink.glass,'glass',0)
    for(let i=0;i<12;i++) {
      s.quad(at(i+1,.4,.12),at(i+1,.62,.12),at(i,.62,.12),at(i,.4,.12),ink.pale,'ashlar',i/12)
      s.quad(at(i+1,.62,.12),at(i+1,.62,0),at(i,.62,0),at(i,.62,.12),ink.pale,'ashlar',i/12)
    }
  },
  'door-oak':s=>door(s,0x5e3f2a,true), 'door-red':s=>door(s,0x8e2f22,false), 'door-green':s=>door(s,0x45603f,false),
  'shutter-blue':s=>shutters(s,0x4d7590), 'shutter-green':s=>shutters(s,0x55774e),
  bracket:s=>{
    s.rod([0,-.62,.06],[0,-.12,.5],.085,beam,'timber',.075,5)
    s.box(0,-.16,.3,.17,.2,.7,beam,'timber','flru')
    s.box(0,-.7,.05,.17,.62,.12,beam,'timber','flr')
  },
  dormer:s=>{
    // The foot sits on the slope, the ridge runs back into it.
    s.quad([-.66,-.5,0],[.66,-.5,0],[.66,1.12,0],[-.66,1.12,0],0x8d6f55,'shingle')
    s.poly([[-.66,1.12,0],[.66,1.12,0],[0,1.95,0]],0xd8c39b)
    for(const k of [-1,1]) {
      const a:[number,number,number][]=[[k*.66,-.5,0],[k*.66,-.5,-1.9],[k*.66,1.12,-1.9],[k*.66,1.12,0]]
      s.poly(k>0?a:a.reverse(),0x8d6f55,'shingle')
      const r:[number,number,number][]=[[k*1,.8,.34],[k*1,.8,-2.2],[0,2.06,-2.2],[0,2.06,.34]]
      s.poly(k>0?r:[r[1],r[0],r[3],r[2]],ink.tile,'tile')
      s.beam(k*1,.72,0,1.98,.27,.17,.08,oak)
    }
    casement(s,2,1.05)
  },
  oriel:s=>{
    const h=2.1
    for(const [a,b,c,d] of [[-1.15,0,-.85,.62],[-.85,.62,.85,.62],[.85,.62,1.15,0]]) {
      s.quad([a,-.35,b],[c,-.35,d],[c,.72,d],[a,.72,b],0xe3c98e)
      s.quad([a,.72,b],[c,.72,d],[c,h,d],[a,h,b],ink.glass,'glass',0)
      s.quad([a*1.14,h,b*1.2],[c*1.14,h,d*1.2],[c*.5,h+.72,0],[a*.5,h+.72,0],ink.tile,'tile')
      s.quad([a*1.14,h,b*1.2],[a,h-.02,b],[c,h-.02,d],[c*1.14,h,d*1.2],oak,'timber')
      s.quad([a*.72,-.95,0],[c*.72,-.95,0],[c,-.35,d],[a,-.35,b],beam,'timber')
    }
    for(const [x,z] of [[-1.15,.02],[-.85,.62],[-.28,.62],[.28,.62],[.85,.62],[1.15,.02]]) s.box(x,.66,z,.1,h-.66,.1,beam,'timber','flr')
    s.box(0,.62,.33,2.02,.12,.72,beam,'timber','ft')
    s.box(0,h-.1,.33,1.9,.12,.68,beam,'timber','f')
  },
  'pots-2':s=>pots(s,2), 'pots-3':s=>pots(s,3), 'pots-4':s=>pots(s,4),
  lantern:s=>{
    s.rod([0,.3,0],[0,.36,.72],.022,iron,'timber',.022,4)
    s.rod([0,0,.02],[0,.32,.45],.016,iron,'timber',.016,4)
    s.box(0,-.2,.68,.2,.34,.2,0xffc65a,'lamp','fblr')
    s.turn(0,.68,[[.14,.19],[.32,.02]],iron,'timber',4,.785)
    s.box(0,-.24,.68,.25,.05,.25,iron,'timber')
  },
  flowers:s=>{
    s.box(0,-.36,.2,1.1,.2,.24,beam,'timber','flrtu')
    s.quad([-.5,-.17,.3],[.5,-.17,.3],[.5,-.17,.1],[-.5,-.17,.1],0x3c2d22,'plaster',0)
  },
  barrel:s=>{
    s.turn(0,0,[[0,.27],[.25,.34],[.6,.34],[.86,.27]],0x7c5a3c,'timber',10)
    s.turn(0,0,[[.8,.0],[.8,.25]].reverse() as [number,number][],0x6a4b33,'timber',10)
    for(const y of [.14,.66]) s.turn(0,0,[[y,.325],[y+.06,.335]],iron,'plaster',10)
  },
  crate:s=>{
    s.box(0,0,0,.8,.55,.6,0x93754e)
    for(const x of [-.36,.36]) s.box(x,-.01,.0,.07,.57,.64,0x7a5f3f,'timber','fbt')
  },
  sacks:s=>{
    for(const [x,z,h] of [[-.3,0,.75],[.34,.1,.66],[.02,.42,.5]]) s.blob(x,h*.48,z,.34,h*.52,.3,0xb49a6d,'plaster',12,8)
  },
  bench:s=>{
    s.box(0,.4,.0,1.7,.09,.42,0x7d6248)
    for(const x of [-.65,.65]) s.box(x,0,0,.12,.4,.36,0x6a5240)
  },
  tub:s=>{
    s.turn(0,0,[[0,.3],[.5,.38]],0x7c5a3c,'timber',9)
    s.turn(0,0,[[.46,.36],[.46,.001]],0x3c2d22,'plaster',9)
  },
  picket:s=>{
    for(let i=0;i<8;i++) {
      const x=(i-3.5)*.25,h=.82+.06*s.rng()
      s.box(x,-.3,0,.11,h+.3,.035,0xb7a78a,'timber','fblr')
      s.poly([[x-.055,h,.017],[x+.055,h,.017],[x,h+.1,.017]],0xb7a78a,'timber')
      s.poly([[x+.055,h,-.017],[x-.055,h,-.017],[x,h+.1,-.017]],0xb7a78a,'timber')
    }
    for(const y of [.22,.62]) s.box(0,y,-.04,2,.07,.04,0xa39377,'timber','fbtu')
  },
  drystone:s=>{
    s.box(0,-1.2,0,2.06,2.05,.44,ink.stone,'rubble','fblr')
    for(let i=0;i<5;i++) s.box((i-2)*.41,.83,0,.4,.12+.06*s.rng(),.52,ink.stone,'ashlar','fblrt')
  },
  post:s=>{ s.box(0,-.5,0,.18,1.6,.18,0x8d7a5e); s.turn(0,0,[[1.1,.13],[1.26,.02]],0x8d7a5e,'timber',4,.785) },
  cart:s=>{
    s.box(0,.72,0,1.3,.1,2,0x8a6b4a)
    for(const k of [-1,1]) {
      s.box(k*.66,.8,0,.06,.34,2,0x7a5c40)
      s.rod([k*.55,.74,.9],[k*.42,.32,2.5],.05,0x7a5c40)
      s.within(s.turned(k*.82,Math.PI/2),()=>{
        for(let i=0;i<12;i++) {
          const p=(q:number,r:number,z:number):[number,number,number]=>[r*Math.sin(q*Math.PI/6),.62+r*Math.cos(q*Math.PI/6),z]
          for(const z of [-.05,.05]) {
            const f=[p(i,.5,z),p(i,.62,z),p(i+1,.62,z),p(i+1,.5,z)]
            s.poly(z>0?f:f.reverse(),0x5e4530,'timber')
          }
          s.quad(p(i,.62,.05),p(i,.62,-.05),p(i+1,.62,-.05),p(i+1,.62,.05),ink.iron,'plaster')
          if(i%2) s.rod([0,.62,0],p(i,.52,0),.03,0x7a5c40,'timber',.03,4)
        }
        s.rod([0,.62,-.12],[0,.62,.12],.09,0x5e4530,'timber',.09,7)
      })
    }
    for(let i=0;i<16;i++) s.blob((i%4-1.5)*.32,.9+.12*s.rng(),(Math.floor(i/4)-1.5)*.42,.2,.18,.2,i%3?0x86a566:0x9db97a,'leaf',6,4)
  },
  wheat:s=>{
    for(const z of [-.12,.14]) for(let i=0;i<4;i++) {
      const x=(i-1.5)*.52,h=.82+.14*s.rng(),k=.1*(s.rng()-.5)
      const q:[number,number,number][]=[[x-.27,-.1,z],[x+.27,-.1,z],[x+.25,h,z+k],[x-.25,h,z+k]]
      s.poly(q,0xc49a3e,'thatch')
      s.poly([q[1],q[0],q[3],q[2]],0xb88f3a,'thatch')
      s.poly([[x-.25,h,z+k],[x+.25,h,z+k],[x+.2,h+.07,z-.12],[x-.2,h+.07,z-.12]],0xdcb65c,'thatch')
    }
  },
  row:s=>{ for(let i=0;i<4;i++) s.blob((i-1.5)*.62,.12,.2*(s.rng()-.5),.24,.17,.24,i%2?0x7f9f6a:0x93b07c,'leaf',5,3) },
  rick:s=>s.turn(0,0,[[-.4,1.2],[.3,1.34],[1.1,1.45],[1.5,1.38],[1.9,1.15],[2.35,.8],[2.7,.45],[2.9,.18],[2.95,.02]],0xc9a04e,'thatch',20),
  nets:s=>{
    for(const x of [-1.2,0,1.2]) s.rod([x,-.4,0],[x,1.75,0],.05,0x7a6248,'timber',.04,5)
    s.rod([-1.3,1.65,0],[1.3,1.65,0],.04,0x7a6248,'timber',.04,5)
    for(let i=0;i<6;i++) {
      const a=-1.2+i*.4,b=a+.4,lo=(x:number)=>.5+.2*Math.sin(x*4)
      const q:[number,number,number][]=[[a,lo(a),.12],[b,lo(b),.12],[b,1.66,.03],[a,1.66,.03]]
      s.poly(q,0x6b6a58)
      s.poly([q[1],q[0],q[3],q[2]],0x5f5e4d)
    }
  },
  punt:s=>{
    const at=(t:number,k:number,y:number):[number,number,number]=>[k*(.62-.42*Math.abs(t)**3)*(y?1:.7),y?.42+.2*t*t:.02+.16*t*t,t*2.2]
    for(let i=0;i<8;i++) {
      const a=i/4-1,b=(i+1)/4-1
      for(const k of [1,-1]) {
        const o=[at(b,k,0),at(a,k,0),at(a,k,1),at(b,k,1)]
        s.poly(k>0?o:[o[1],o[0],o[3],o[2]],0x5d4c3a,'timber')
        s.poly(k>0?[o[1],o[0],o[3],o[2]]:o,0x7c654b,'timber')
      }
      s.quad(at(b,-1,0),at(b,1,0),at(a,1,0),at(a,-1,0),0x7c654b,'timber')
    }
    for(const z of [-.7,.8]) s.box(0,.32,z,1.1,.05,.28,0x8a7054)
  },
  stall:s=>{
    for(const x of [-1.45,1.45]) for(const z of [-.85,.85]) s.rod([x,-.4,z],[x,z>0?2.15:2.55,z],.055,0x6e5540,'timber',.055,5)
    s.box(0,.78,.3,3,.08,1.1,0x8d6f4e)
    s.box(0,.1,.82,2.9,.66,.05,0x7a6046,'timber','fb')
    for(let i=0;i<8;i++) {
      const x=-1.72+i*.43, t=i%2?0xe6d9bd:0xa8432f, y=(z:number)=>2.62-.22*(z+1.1)
      s.quad([x,y(1.15),1.15],[x+.43,y(1.15),1.15],[x+.43,y(-1.05),-1.05],[x,y(-1.05),-1.05],t)
      s.quad([x,y(-1.05)-.03,-1.05],[x+.43,y(-1.05)-.03,-1.05],[x+.43,y(1.15)-.03,1.15],[x,y(1.15)-.03,1.15],t,'plaster',0,.6)
      s.poly([[x,y(1.15)-.28,1.16],[x+.43,y(1.15)-.28,1.16],[x+.43,y(1.15),1.15],[x,y(1.15),1.15]],t)
    }
  },
  cabbages:s=>{ for(let i=0;i<14;i++) s.blob((i%7-3)*.36,.17+.17*(i>6?1:0)*s.rng()+.02,(i>6?.18:-.18),.18,.16,.18,i%3?0x86a566:0x9db97a,'leaf',6,4) },
  wool:s=>{ for(let i=0;i<9;i++) s.blob((i%5-2)*.52,.2+(i>4?.3:0),(i%2)*.24-.1,.3,.22,.26,[0xe8dcc3,0xd9c7a6,0xb97a5a,0x7f8fa0][i%4],'plaster',10,6) },
  loaves:s=>{ for(let i=0;i<16;i++) s.blob((i%8-3.5)*.33,.1,(i>7?.22:-.16),.15,.1,.2,i%2?0xb97f42:0xc99553,'plaster',9,5) },
  apples:s=>{
    for(const [x,t] of [[-.9,0xb2392c],[0,0xc9a23c],[.9,0x8aa045]]) {
      s.turn(x,0,[[0,.3],[.26,.4]],0x9a7a4e,'timber',9)
      for(let i=0;i<12;i++) s.blob(x+.24*Math.sqrt(i/12)*Math.sin(i*2.4),.27+.1*(1-i/12),.24*Math.sqrt(i/12)*Math.cos(i*2.4),.08,.08,.08,t,'plaster',5,3)
    }
  },
}
export function part(name:string) {
  const s=new Shell('ulthar/'+name)
  parts[name](s)
  return s.geometry()
}
