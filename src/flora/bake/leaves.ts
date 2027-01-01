import { random } from '../../core/random.ts'
import { leafSide, sprays, type Spray } from '../sprays.ts'

// Red is light and dark in the leaf, green its hue between two, blue what is not
// leaf (.5 wood, 1 blossom or fruit), alpha the outline.
const over=4, side=leafSide*over
type Outline=(u:number)=>number

class Sheet {
  data=new Float32Array(side*side*4)
  rng:()=>number
  constructor(name:string) { this.rng=random('spray/'+name) }

  // One leaf from its stalk to its tip, in shares of the sheet. V points up.
  leaf(x:number,y:number,a:number,length:number,width:number,shape:Outline,tone:number,hue:number,{veins=7,mark=0,bow=.12,edge=.16}={}) {
    const L=length*side,W=width*side,dx=Math.sin(a),dy=Math.cos(a), px=x*side,py=y*side, r=L*1.05+W
    const x0=Math.max(1,Math.floor(px-r)),x1=Math.min(side-2,px+r),y0=Math.max(1,Math.floor(py-r)),y1=Math.min(side-2,py+r)
    const bend=bow*(this.rng()*2-1)*L, light=this.rng()<.5?1:-1
    for(let j=y0;j<=y1;j++) for(let i=x0;i<=x1;i++) {
      const p=i-px,q=j-py,u=(p*dx+q*dy)/L
      if(u<0||u>1) continue
      const v=(p*dy-q*dx-bend*u*(1-u)*4)/W, half=shape(u)
      if(Math.abs(v)>half) continue
      const s=v/Math.max(.001,half), k=4*(j*side+i)
      const rib=Math.exp(-((v*W)**2)/(2+.0005*W*W)), ribs=veins?Math.max(0,Math.sin((u*veins+Math.abs(v)*1.6)*6.283))**6*.10:0
      const shade=tone*(.86+.17*light*Math.sign(v)*(.4+.6*Math.abs(s))+.16*rib+ribs-edge*Math.abs(s)**5-.12*(1-u))
      this.data[k]=shade
      this.data[k+1]=hue+.12*u
      this.data[k+2]=mark
      this.data[k+3]=1
    }
  }
  twig(x:number,y:number,u:number,v:number,r0:number,r1:number,tone=.5) {
    const n=Math.ceil(Math.hypot(u-x,v-y)*side/2)
    for(let i=0;i<=n;i++) {
      const t=i/n,cx=(x+(u-x)*t)*side,cy=(y+(v-y)*t)*side,r=(r0+(r1-r0)*t)*side
      for(let b=Math.floor(cy-r);b<=cy+r;b++) for(let a=Math.floor(cx-r);a<=cx+r;a++) {
        if(a<1||b<0||a>=side-1||b>=side-1||(a-cx)**2+(b-cy)**2>r*r) continue
        const k=4*(b*side+a)
        this.data[k]=tone*(.8+.35*(cx-a)/r)
        this.data[k+1]=.5
        this.data[k+2]=.5
        this.data[k+3]=1
      }
    }
  }
  dot(x:number,y:number,r:number,tone:number,hue:number,mark=1) {
    const R=r*side
    for(let b=Math.floor(y*side-R);b<=y*side+R;b++) for(let a=Math.floor(x*side-R);a<=x*side+R;a++) {
      const p=(a-x*side)/R,q=(b-y*side)/R,d=p*p+q*q
      if(d>1||a<1||b<1||a>=side-1||b>=side-1) continue
      const k=4*(b*side+a)
      this.data[k]=tone*(.72+.42*Math.max(0,(q-p)*.6+.4*Math.sqrt(1-d)))
      this.data[k+1]=hue
      this.data[k+2]=mark
      this.data[k+3]=1
    }
  }
}

const oval:Outline=u=>Math.sin(Math.PI*u**.8)*.5
const lance:Outline=u=>Math.sin(Math.PI*u**.72)**1.3*.5
const lobed:Outline=u=>Math.sin(Math.PI*Math.min(1,u**1.25+.03))*.5*(1+.34*Math.sin(u*25-1))
const heart:Outline=u=>.5*Math.min(1,u*9)*(1-u)**.75*1.15
const toothed:Outline=u=>Math.sin(Math.PI*u**.75)*.5*(1+.10*Math.sin(u*70))
const fan:Outline=u=>u<.35?.03:.5*((u-.35)/.65)**.7*(1+.05*Math.sin(u*40))*(u>.93?Math.sqrt((1-u)/.07):1)
const blade:Outline=u=>.5*(1-u)**.62*(.72+.28*Math.min(1,u*4))

// A shoot from the foot of the sheet with leaves on side twigs.
function shoot(s:Sheet,{shape,l,w,twigs=9,leaves=6,spread=.42,droop=0,veins=6,wood=true}:
  {shape:Outline;l:number;w:number;twigs?:number;leaves?:number;spread?:number;droop?:number;veins?:number;wood?:boolean}) {
  const r=s.rng, list:(()=>void)[]=[]
  if(wood) s.twig(.5,0,.5,.62,.011,.005)
  for(let i=0;i<twigs;i++) {
    const t=(i+.6)/twigs, sign=i%2?1:-1, y=.04+.58*t
    const a=sign*(1.25-.95*t)+(r()-.5)*.4, reach=spread*(1.08-.55*Math.abs(t-.42))
    const u=.5+Math.sin(a)*reach, v=Math.min(.95,y+Math.cos(a)*reach*.85+.06)
    if(wood) s.twig(.5,y,u,v,.006,.003)
    for(let k=0;k<leaves;k++) {
      const q=(k+1)/leaves, x=.5+(u-.5)*q, z=y+(v-y)*q, b=a+(k%2?1:-1)*(.95-.35*q)*(.7+.6*r())
      const angle=droop?b+(Math.PI-b)*droop:b, size=.72+.5*r()
      list.push(()=>s.leaf(x,z,angle,l*size,w*size,shape,.62+.42*r()+.12*z,r(),{veins}))
    }
  }
  for(let i=list.length-1;i>0;i--) { const j=Math.floor(r()*(i+1)); [list[i],list[j]]=[list[j],list[i]] }
  for(const draw of list) draw()
}

function needles(s:Sheet,twigs:number,l:number,count:number,open:number,spread:number) {
  const r=s.rng
  s.twig(.5,0,.5,.72,.012,.006,.42)
  for(let i=0;i<twigs;i++) {
    const t=(i+.5)/twigs, sign=i%2?1:-1, y=.05+.68*t, a=sign*(1.2-.85*t), reach=spread*(1.05-.5*t)
    const u=.5+Math.sin(a)*reach, v=Math.min(.93,y+Math.cos(a)*reach)
    s.twig(.5,y,u,v,.006,.004,.42)
    for(let k=0;k<count;k++) {
      const q=.18+.82*k/count, b=a+(k%2?1:-1)*open*(.55+.6*r()), size=.75+.5*r()
      s.leaf(.5+(u-.5)*q,y+(v-y)*q,b,l*size,.010,u=>.5*(1-u*u),.55+.5*r(),r(),{veins:0,edge:0})
    }
  }
}

function grass(s:Sheet,n:number,h:number,w:number,lean:number,tone=.72) {
  const r=s.rng
  for(let i=0;i<n;i++) {
    const x=.5+(r()+r()-1)*.40, size=(.55+.45*r())*h*(1-.5*Math.abs(x-.5)), t=i/n
    s.leaf(x,0,(x-.5)*1.1+(r()-.5)*lean,size,w*(.7+.6*r()),blade,tone*(.55+.55*t),r(),{veins:0,bow:.34,edge:.05})
  }
}

function herb(s:Sheet,stalks:number,h:number,head:(x:number,y:number)=>void,leafy=true) {
  const r=s.rng
  if(leafy) grass(s,14,.45,.030,.9,.66)
  for(let i=0;i<stalks;i++) {
    const x=.16+.68*(i+.2+.6*r())/stalks, y=h*(.55+.42*r()), foot=.5+(x-.5)*.45
    s.twig(foot,0,x,y,.0055,.0042,.62)
    head(x,Math.min(.92,y))
  }
}

const draw:Record<Spray,(s:Sheet)=>void>={
  oak:s=>shoot(s,{shape:lobed,l:.20,w:.125,twigs:9,leaves:5}),
  ash:s=>{ // a leaf of many leaflets
    for(let i=0;i<9;i++) {
      const t=(i+.5)/9,sign=i%2?1:-1,y=.04+.52*t,a=sign*(1.15-.9*t),R=.44*(1.1-.4*t)
      s.twig(.5,y,.5+Math.sin(a)*R,y+Math.cos(a)*R,.005,.0025)
      for(let k=0;k<9;k++) {
        const q=.25+.75*k/8,b=k===8?a:a+(k%2?1:-1)*.95
        s.leaf(.5+Math.sin(a)*R*q,y+Math.cos(a)*R*q,b,.115*(.8+.4*s.rng()),.042,lance,.62+.45*s.rng(),s.rng(),{veins:0})
      }
    }
    s.twig(.5,0,.5,.6,.010,.005)
  },
  elm:s=>shoot(s,{shape:toothed,l:.145,w:.092,twigs:11,leaves:7}),
  poplar:s=>shoot(s,{shape:heart,l:.145,w:.135,twigs:10,leaves:6,spread:.40}),
  willow:s=>{
    const r=s.rng
    // Hangs, so the shoot runs the whole sheet and the leaves point down it.
    for(let k=0;k<5;k++) {
      const x=.14+.18*k+.05*r(), top=.72+.27*r()
      s.twig(.5+(x-.5)*.55,0,x,top,.006,.002,.7)
      for(let i=0;i<30;i++) {
        const t=(i+r())/30
        s.leaf(.5+(x-.5)*(.55+.45*t),t*top,(i%2?1:-1)*(.38+.4*r()),.13*(.7+.5*r()),.020,lance,.62+.45*r(),r(),{veins:0})
      }
    }
  },
  birch:s=>shoot(s,{shape:toothed,l:.098,w:.074,twigs:12,leaves:7,droop:.28,veins:4}),
  apple:s=>{ shoot(s,{shape:oval,l:.135,w:.085,twigs:10,leaves:6}); for(let i=0;i<4;i++) s.dot(.2+.6*s.rng(),.25+.5*s.rng(),.040,.9,s.rng()) },
  olive:s=>shoot(s,{shape:lance,l:.125,w:.030,twigs:12,leaves:8,veins:0}),
  ginkgo:s=>shoot(s,{shape:fan,l:.15,w:.17,twigs:10,leaves:6,veins:11}),
  thorn:s=>{ shoot(s,{shape:lobed,l:.072,w:.055,twigs:11,leaves:6,spread:.46,veins:0}); for(let i=0;i<14;i++) s.dot(.15+.7*s.rng(),.15+.7*s.rng(),.012,.9,s.rng()) },
  pine:s=>needles(s,10,.15,26,.62,.36),
  larch:s=>needles(s,13,.055,22,1.0,.42),
  cypress:s=>{ for(let k=0;k<13;k++) { const x=.12+.76*s.rng(),h=.45+.5*s.rng()
    for(let i=0;i<24;i++) s.leaf(.5+(x-.5)*(.4+.6*i/24),h*i/24,(i%2?1:-1)*.55+(x-.5)*.6,.075,.022,lance,.5+.5*s.rng(),s.rng(),{veins:0}) } },
  umbrella:s=>needles(s,14,.13,24,.8,.42),
  lamp:s=>{ shoot(s,{shape:oval,l:.14,w:.06,twigs:9,leaves:6,droop:.45})
    for(let i=0;i<7;i++) { const x=.14+.72*(i+.5)/7,y=.28+.5*s.rng(); s.twig(x,y+.09,x,y,.003,.002); s.leaf(x,y+.02,Math.PI,.10,.075,u=>.5*Math.sin(Math.PI*Math.min(1,u*.86+.1)),1,.5,{mark:1,veins:4}) } },
  parasol:s=>shoot(s,{shape:lobed,l:.10,w:.095,twigs:13,leaves:7,spread:.46,veins:0}),
  hedge:s=>shoot(s,{shape:toothed,l:.075,w:.055,twigs:15,leaves:8,spread:.47,veins:0}),
  heath:s=>{ for(let k=0;k<17;k++) { const x=.08+.84*(k+s.rng())/17,h=.4+.52*s.rng()
    s.twig(.5+(x-.5)*.5,0,x,h,.004,.002,.4)
    for(let i=0;i<16;i++) { const t=i/16; s.leaf(.5+(x-.5)*(.5+.5*t),h*t,(i%2?1:-1)*.7,.035,.012,lance,.6+.4*s.rng(),s.rng(),{veins:0}); if(t>.5) s.dot(.5+(x-.5)*(.5+.5*t)+.012*(i%2?1:-1),h*t,.011,.7+.4*s.rng(),s.rng()) } } },
  bark:s=>{ for(let j=0;j<side;j++) for(let i=0;i<side;i++) { const k=4*(j*side+i),x=i/side
    if(Math.abs(x-.5)>.42) continue
    s.data[k]=.62+.25*Math.sin(x*61+3*Math.sin(j/side*17))*Math.sin(x*23+j/side*9)-.5*Math.abs(x-.5); s.data[k+1]=.5; s.data[k+2]=.5; s.data[k+3]=1 } },
  orange:s=>{ shoot(s,{shape:oval,l:.13,w:.062,twigs:11,leaves:7}); for(let i=0;i<5;i++) s.dot(.18+.64*s.rng(),.22+.5*s.rng(),.052,1,s.rng()) },
  turf:s=>grass(s,58,.86,.022,1.0),
  seeds:s=>{ grass(s,34,.55,.020,1.0); herb(s,13,.96,(x,y)=>{ for(let i=0;i<11;i++) s.leaf(x+.0,y-.018*i+.05,(i%2?1:-1)*.4,.045,.012,lance,.75+.3*s.rng(),1,{veins:0,mark:.75}) },false) },
  fern:s=>{ for(let k=0;k<7;k++) { const a=(k-3)*.34+.1*s.rng(),L=.55+.38*s.rng()
    for(let i=0;i<26;i++) { const t=.12+.88*i/26,x=.5+Math.sin(a*(.7+.5*t))*L*t,y=Math.cos(a*(.7+.5*t))*L*t*(1.05-.28*t*Math.abs(a)); s.leaf(x,y,a+(i%2?1:-1)*1.25,.17*L*(1.05-t)+.012,.024,lance,.55+.4*s.rng()+.1*t,s.rng(),{veins:0}) } } },
  bramble:s=>{ for(let k=0;k<6;k++) { const x=.06+.88*s.rng(),y=.35+.5*s.rng(); s.twig(.5,0,x,y,.006,.003,.5) } shoot(s,{shape:toothed,l:.12,w:.085,twigs:11,leaves:5,spread:.48}); for(let i=0;i<9;i++) s.dot(.1+.8*s.rng(),.2+.6*s.rng(),.015,.35+.3*s.rng(),.2) },
  reeds:s=>{ grass(s,26,1.02,.026,.42,.7); for(let i=0;i<5;i++) { const x=.25+.5*s.rng(),y=.66+.2*s.rng(); s.twig(.5+(x-.5)*.6,0,x,y,.005,.004,.7); s.twig(x,y,x+.004,y+.12,.015,.013,.42) } },
  wheat:s=>{ for(let i=0;i<30;i++) { const x=.07+.86*(i+s.rng())/30,h=.66+.2*s.rng(),f=.5+(x-.5)*.82; s.leaf(f,0,(x-f)/h,h,.012,u=>.5-.2*u,.62+.3*s.rng(),s.rng(),{veins:0,edge:0,bow:.02})
    for(let k=0;k<8;k++) s.leaf(x,h-.05+.017*k,(k%2?1:-1)*.35+(x-f),.052,.015,lance,.8+.3*s.rng(),s.rng(),{veins:0,mark:.75}) } },
  poppy:s=>herb(s,6,.92,(x,y)=>{ for(let i=0;i<5;i++) s.leaf(x,y,i*1.257+.3,.070,.085,oval,.75+.35*s.rng(),s.rng(),{mark:1,veins:0}); s.dot(x,y,.013,.12,.5,1) }),
  daisy:s=>herb(s,10,.88,(x,y)=>{ for(let i=0;i<11;i++) s.leaf(x,y,i*.571,.042,.017,oval,.9+.15*s.rng(),.1,{mark:1,veins:0}); s.dot(x,y,.012,.8,1,.75) }),
  bell:s=>herb(s,7,.95,(x,y)=>{ for(let i=0;i<8;i++) s.leaf(x,y-.035*i,(i%2?1:-1)*1.9,.050,.036,heart,.7+.4*s.rng(),s.rng(),{mark:1,veins:0}) }),
  clover:s=>{ const r=s.rng; for(let i=0;i<30;i++) { const x=.08+.84*r(),y=.12+.42*r(); s.twig(.5+(x-.5)*.7,0,x,y,.004,.003,.6); for(let k=-1;k<=1;k++) s.leaf(x,y,k*1.15,.062,.058,oval,.6+.4*r(),r(),{veins:0}) } for(let i=0;i<6;i++) s.dot(.12+.76*r(),.5+.14*r(),.027,.9,r()) },
  stubble:s=>{ for(let i=0;i<34;i++) { const x=.05+.9*(i+s.rng())/34; s.leaf(x,0,(s.rng()-.5)*.3,.30+.25*s.rng(),.015,()=>.5,.6+.4*s.rng(),s.rng(),{veins:0,edge:0}) } },
  // Cups of six broad petals on nearly bare wood.
  blossom:s=>{ shoot(s,{shape:oval,l:.12,w:.065,twigs:8,leaves:3,spread:.44})
    for(let i=0;i<13;i++) { const x=.12+.76*s.rng(),y=.16+.72*s.rng(),big=.8+.4*s.rng()
      for(let k=0;k<6;k++) s.leaf(x,y,(k-2.5)*.62+.2*s.rng(),.105*big,.075*big,oval,.66+.36*s.rng(),s.rng(),{mark:1,veins:3})
      s.dot(x,y+.012,.012,.45,.8,1) } },
  roses:s=>{ shoot(s,{shape:toothed,l:.10,w:.075,twigs:14,leaves:7,spread:.47,veins:4})
    for(let i=0;i<13;i++) { const x=.10+.80*s.rng(),y=.18+.72*s.rng(),big=.8+.45*s.rng()
      for(const [n,r] of [[7,.058],[5,.038],[3,.020]]) for(let k=0;k<n;k++) s.leaf(x,y,k*6.283/n+r*30+i,r*big,r*big*1.05,oval,(.55+.9*(.058-r)*9)*(.85+.3*s.rng()),s.rng(),{mark:1,veins:0}) } },
  broom:s=>{ for(let k=0;k<15;k++) { const x=.05+.9*(k+s.rng())/15,h=.5+.45*s.rng(); s.twig(.5+(x-.5)*.35,0,x,h,.005,.002,.6); for(let i=5;i<22;i++) { const t=i/22; if(s.rng()<.55) s.dot(.5+(x-.5)*(.35+.65*t),h*t,.015,.8+.3*s.rng(),s.rng()); else s.leaf(.5+(x-.5)*(.35+.65*t),h*t,(i%2?1:-1)*.7,.04,.013,lance,.7,s.rng(),{veins:0}) } } },
}

// Leaves lose their cover with every halving. Push it back to that of the drawing,
// or a crown would thin out as one walks away from it.
export function leafAtlas() {
  const n=Math.log2(leafSide)+1, levels=Array.from({length:n},(_,l)=>new Uint8Array((leafSide>>l)**2*4*sprays.length))
  for(const [layer,name] of sprays.entries()) {
    const sheet=new Sheet(name)
    draw[name](sheet)
    let from=sheet.data, size=side
    const half=()=>{
      const m=size/2, to=new Float32Array(m*m*4)
      for(let j=0;j<m;j++) for(let i=0;i<m;i++) for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]) {
        const k=4*((2*j+b)*size+2*i+a), q=4*(j*m+i), w=from[k+3]
        for(let c=0;c<3;c++) to[q+c]+=from[k+c]*w
        to[q+3]+=w
      }
      for(let q=0;q<to.length;q+=4) { const w=to[q+3]; if(w) for(let c=0;c<3;c++) to[q+c]/=w; to[q+3]=w/4 }
      from=to
      size=m
    }
    for(let k=1;k<over;k*=2) half()
    const share=(gain:number)=>{ let s=0; for(let q=3;q<from.length;q+=4) s+=Math.max(0,Math.min(1,(from[q]*gain-.5)*4+.5)); return s*4/from.length }
    const want=share(1)
    for(let l=0;l<n;l++) {
      if(l) half()
      let gain=1
      if(l) { let lo=.5,hi=8; for(let i=0;i<14;i++) { gain=(lo+hi)/2; if(share(gain)<want) lo=gain; else hi=gain } }
      const flat=[0,0,0]; let sum=1e-6
      for(let q=0;q<from.length;q+=4) { sum+=from[q+3]; for(let c=0;c<3;c++) flat[c]+=from[q+c]*from[q+3] }
      const out=levels[l].subarray(layer*size*size*4)
      for(let q=0;q<from.length;q+=4) {
        // Empty texels carry the mean, so that no dark rim is filtered in.
        const w=Math.min(1,from[q+3]*4)
        for(let c=0;c<3;c++) out[q+c]=255*Math.min(1,(from[q+c]*w+flat[c]/sum*(1-w))*(c?1:.8))
        out[q+3]=255*Math.min(1,from[q+3]*gain)
      }
    }
  }
  return Buffer.concat(levels)
}
