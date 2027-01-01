import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import { cos, floor, max, min, mix, PI, portal, sin, smooth, span, Stone, tau, type Frame } from './stone.ts'

// Prototypes stand on y=0 with a foot reaching down to -30. Eleven masons, no
// two of whom had seen the other's work. A unit is one to six metres.
type Curve=readonly (readonly [number,number])[]
function along(points:Curve,t:number) {
  let i=1
  while(i<points.length-1 && t>points[i][0]) i++
  const p=(k:number)=>points[max(0,min(points.length-1,k))]
  const [a,b]=[p(i-1),p(i)], h=b[0]-a[0], u=(t-a[0])/h
  const m=(k:number)=>k<=0 || k>=points.length-1 ? 0 : (p(k+1)[1]-p(k-1)[1])/(p(k+1)[0]-p(k-1)[0])
  return a[1]*(1+2*u)*(1-u)**2+b[1]*u*u*(3-2*u)+h*(m(i-1)*u*(1-u)**2-m(i)*u*u*(1-u))
}
const domes:Record<string,Curve>={
  onion:[[0,.84],[.1,1.02],[.24,1.14],[.42,.98],[.6,.6],[.76,.26],[.9,.09],[1,.012]],
  squat:[[0,.98],[.14,1.16],[.34,1.17],[.56,.96],[.74,.62],[.86,.28],[.94,.08],[1,.012]],
  mitre:[[0,.9],[.2,1.03],[.45,.95],[.7,.66],[.88,.3],[1,.012]],
  gourd:[[0,.8],[.13,1.12],[.27,1.02],[.38,.56],[.47,.6],[.58,.68],[.7,.44],[.84,.12],[1,.012]],
}

export function dome(s:Stone,x:number,z:number,y:number,r:number,h:number,kind:string,gores:number,swirl=0,deep=.09,fine=1) {
  const curve=domes[kind], coarse=[1,.55,.34][s.detail], segments=max(1,Math.round(4*fine*coarse))
  if(s.detail>1) gores=min(gores,9)
  s.sheet(gores*segments,Math.round(16*fine*coarse),(u,v)=>{
    const a=u*tau, g=Math.abs(sin(a*gores/2))
    const R=r*along(curve,v)*(1-deep*(1-g**.6)*smooth(1.02,.7,v))
    const t=a+swirl*v
    return [x+sin(t)*R,y+v*h,z+cos(t)*R]
  },false,(u,v)=>s.tone*mix(.62,1,Math.abs(sin(u*PI*gores))**.5)*mix(.8,1,v),(u)=>.7*Math.abs(sin(u*PI*gores))-.3)
  needle(s,x,z,y+h*.94,r*.1,h*.62)
}
function needle(s:Stone,x:number,z:number,y:number,r:number,h:number) {
  if(s.detail) return s.turned(x,z,4,[[y,r*.6],[y+h*.16,r*.9],[y+h*.24,r*.4],[y+h,.02]],{smoothly:false})
  s.turned(x,z,6,[[y,r*.7],[y+h*.1,r*.5],[y+h*.13,r*1.1],[y+h*.18,r*1.1],[y+h*.22,r*.4],[y+h*.4,r*.34],[y+h*.43,r*.7],[y+h*.47,r*.3],[y+h,.02]],{smoothly:false})
}
const round=(R:(y:number)=>number,angle:number,x0=0,z0=0):Frame=>(x,y,out)=>{
  const r=R(y), a=angle+x/R(0)
  return [x0+sin(a)*(r+out),y,z0+cos(a)*(r+out)]
}

interface Storey { y:number; h:number; r:number; r2?:number; bays:number; width?:number; height?:number; sill?:number; orders?:number; deep?:number; rib?:number; rows?:number[]; skip?:(angle:number)=>boolean }
// One drum: engaged ribs, and between them blind openings taller than any ship.
export function storey(s:Stone,{y,h,r,r2=r,bays,width=.5,height=.74,sill=.1,orders=2,deep=.7,rib=.6,rows=[0,.31,.5,.59,.68,.82,1],skip}:Storey,x0=0,z0=0,shift=0) {
  const R=(k:number)=>mix(r,r2,k/h), half=PI*r/bays, tone=s.tone
  if(s.detail) {
    for(let i=0;i<bays;i++) {
      if(skip?.(shift+tau*i/bays)) continue
      s.turned(x0,z0,1,[[y,r],[y+h,r2]],{from:shift+tau*(i-.5)/bays,to:shift+tau*(i+.5)/bays,smoothly:false})
      const wall=round(R,shift+tau*i/bays,x0,z0), flat=r*(cos(PI/bays)-1)
      const at:Frame=(x,k,out)=>{ const p=wall(0,k,out+flat), a=shift+tau*i/bays; return [p[0]+cos(a)*x,y+k,p[2]-sin(a)*x] }
      s.tone=tone*.16
      const w=half*width
      if(s.detail>1) s.face(at(-w*.8,h*sill,.12),at(w*.8,h*sill,.12),at(w*.35,h*(sill+height),.12),at(-w*.35,h*(sill+height),.12))
      else for(let j=1;j<rows.length;j++) {
        const [a,l]=span(rows[j-1]), [b,m]=span(rows[j]), p=h*(sill+height*rows[j-1]), q=h*(sill+height*rows[j])
        s.face(at((l-2*a)*w,p,.1),at((l+2*a)*w,p,.1),at((m+2*b)*w,q,.1),at((m-2*b)*w,q,.1))
      }
      s.tone=tone
      if(!rib || s.detail>1) continue
      s.bend=.6
      s.face(at(half-rib*.6,0,-.1),at(half,0,rib),at(half,h,rib),at(half-rib*.6,h,-.1))
      s.face(at(half,0,rib),at(half+rib*.6,0,-.1),at(half+rib*.6,h,-.1),at(half,h,rib))
      s.bend=0
    }
    return
  }
  for(let i=0;i<bays;i++) {
    const angle=shift+tau*i/bays
    if(skip?.(angle)) continue
    const wall=round(R,angle,x0,z0)
    const at:Frame=(x,k,out)=>{ const p=wall(x,k,out); return [p[0],y+k,p[2]] }
    for(let o=0;o<orders;o++) {
      const grow=(orders-1-o)*.16*half
      s.tone=tone*(1-.17*o)
      portal(s,at,o ? half*width+grow+.17*half : half,o ? h*(sill+height)+grow*2.4 : h,
        {width:half*width*2+2*grow,height:h*height+grow*1.6,sill:h*sill},-o*deep,deep,rows,false)
    }
    s.tone=tone*.12
    const d=-orders*deep, w=half*width+.1
    s.face(at(-w,h*sill,d),at(w,h*sill,d),at(w,h*(sill+height),d),at(-w,h*(sill+height),d))
    s.tone=tone
    if(!rib) continue
    const e=half, k=rib*.42
    s.bend=.6
    for(const [a,b,p,q] of [[e-k*1.6,e-k*.6,0,rib],[e-k*.6,e+k*.6,rib,rib],[e+k*.6,e+k*1.6,rib,0]] as const)
      s.face(at(a,0,p),at(b,0,q),at(b,h,q),at(a,h,p),a,y)
    s.bend=0
  }
}
export function band(s:Stone,y:number,r:number,out:number,h:number,sides:number,x=0,z=0) {
  if(s.detail) return s.turned(x,z,s.detail>1 ? min(sides,10) : sides,[[y-h*.9,r-.3],[y-h*.2,r+out],[y+h*.3,r+out],[y+h*.34,r-.9]],{smoothly:sides>9})
  s.turned(x,z,sides,[[y-h*.9,r-.3],[y-h*.5,r+out*.45],[y-h*.38,r+out*.45],[y-h*.14,r+out],[y+h*.2,r+out],[y+h*.3,r+out*.8],[y+h*.34,r-.9]],{smoothly:sides>9})
}
export function corbels(s:Stone,y:number,r:number,out:number,h:number,count:number,x=0,z=0) {
  if(s.detail) return
  for(let i=0;i<count;i++) {
    const a=tau*i/count, w=r*tau/count*.24
    const at=(u:number,k:number,o:number):Vec3=>[x+sin(a)*(r+o)+cos(a)*u,y+k,z+cos(a)*(r+o)-sin(a)*u]
    s.face(at(-w,-h,0),at(w,-h,0),at(w,0,out),at(-w,0,out))
    s.face(at(w,-h,0),at(w,0,-.2),at(w,0,-.1),at(w,0,out))
    s.face(at(-w,0,-.1),at(-w,-h,0),at(-w,0,out),at(-w,0,-.05))
  }
}
export function crownwork(s:Stone,y:number,r:number,h:number,count:number,thick=.8,x=0,z=0) {
  if(s.detail>1) return
  if(s.detail) count=Math.round(count/2)
  for(let i=0;i<count;i++) {
    const a=tau*(i+.5)/count, w=r*tau/count*.31, k=i%3 ? 1 : 1.35
    const at=(u:number,v:number,o:number):Vec3=>[x+sin(a)*(r+o)+cos(a)*u,y+v,z+cos(a)*(r+o)-sin(a)*u]
    s.face(at(-w,0,0),at(w,0,0),at(w*.8,h*k,0),at(-w*.8,h*k,0))
    s.face(at(w,0,-thick),at(-w,0,-thick),at(-w*.8,h*k,-thick),at(w*.8,h*k,-thick))
    s.face(at(w,0,0),at(w,0,-thick),at(w*.8,h*k,-thick),at(w*.8,h*k,0))
    s.face(at(-w,0,-thick),at(-w,0,0),at(-w*.8,h*k,0),at(-w*.8,h*k,-thick))
    s.face(at(-w*.8,h*k,0),at(w*.8,h*k,0),at(w*.1,h*k*1.5,-thick/2),at(-w*.1,h*k*1.5,-thick/2))
    s.face(at(w*.8,h*k,-thick),at(-w*.8,h*k,-thick),at(-w*.1,h*k*1.5,-thick/2),at(w*.1,h*k*1.5,-thick/2))
  }
}
export function foot(s:Stone,r:number,spread:number,sides:number,x=0,z=0,deep=30) {
  if(s.detail) return s.turned(x,z,s.detail>1 ? 7 : sides,[[-deep,r+spread*2.1],[-1,r+spread*.4],[.4,r]],{smoothly:sides>9})
  s.turned(x,z,sides,[[-deep,r+spread*2.1],[-deep*.4,r+spread*1.2],[-deep*.4+.8,r+spread*.9],[-1,r+spread*.35],[0,r+spread*.3],[.4,r]],{smoothly:sides>9})
}

function great(s:Stone) {
  foot(s,14,3,24)
  storey(s,{y:0,h:20,r:14,r2:13.4,bays:12,height:.72,width:.44,orders:3,deep:.8,rib:1.2})
  band(s,20.6,13.4,1.5,2.4,24)
  storey(s,{y:21.4,h:30,r:12.4,r2:11.7,bays:12,width:.38,height:.82,sill:.06,orders:2,deep:1,rib:1})
  corbels(s,53,11.7,1.7,2.6,36)
  band(s,53.4,12,1.9,1.4,24)
  crownwork(s,53.8,13.6,1.5,30)
  s.turned(0,0,24,[[53.4,13],[53.5,8.6]])
  storey(s,{y:53.5,h:9,r:9,bays:16,width:.5,height:.7,orders:1,rib:.5})
  band(s,63,9,1.4,1.6,24)
  dome(s,0,0,63.4,9.6,17,'onion',16,.25)
}
function brood(s:Stone) {
  foot(s,9,3,16)
  storey(s,{y:0,h:46,r:9,r2:8,bays:8,width:.4,height:.86,sill:.05,orders:2,rib:1})
  band(s,46.5,8,1.4,2,16)
  storey(s,{y:47,h:12,r:7.4,bays:8,width:.55,height:.74,orders:2,rib:.7})
  band(s,59.4,7.4,1.3,1.4,16)
  dome(s,0,0,59.8,7.8,18,'gourd',12,-.4)
  for(let i=0;i<5;i++) {
    const a=tau*(i+.2)/5, h=[33,24,39,19,29][i], r=[3.4,4,3,4.4,3.7][i], x=sin(a)*(9.4+r*.35), z=cos(a)*(9.4+r*.35)
    foot(s,r,1.5,10,x,z)
    storey(s,{y:0,h,r,bays:6,width:.34,height:.84,sill:.08,orders:1,rib:.4},x,z,i)
    corbels(s,h+.6,r,.8,1.6,12,x,z)
    band(s,h+.8,r,.9,.9,12,x,z)
    dome(s,x,z,h+1.1,r*1.06,r*(1.7+.22*(i%3)),['onion','squat','mitre'][i%3],8,.2*i,.1,.8)
  }
}
function reed(s:Stone) {
  const flutes=(y0:number,y1:number,r0:number,r1:number,n:number)=>s.sheet(n*[4,2,1][s.detail],[3,1,1][s.detail],(u,v)=>{
    const a=u*tau, r=mix(r0,r1,v)*(1-.13*(1-Math.abs(sin(a*n/2))))
    return [sin(a)*r,mix(y0,y1,v),cos(a)*r]
  },false,u=>s.tone*mix(.35,1,Math.abs(sin(u*PI*n))),u=>.9*Math.abs(sin(u*PI*n))-.4)
  foot(s,6.4,2.6,12)
  flutes(0,34,6.4,5,9)
  band(s,34.6,5,1.3,2,18)
  flutes(35.4,58,4.6,3.7,9)
  corbels(s,59.6,3.7,1.4,2.2,14)
  band(s,59.8,4,1.6,1.2,18)
  crownwork(s,60.2,5.2,1.2,12,.6)
  s.turned(0,0,12,[[60,5],[60.1,2.9]])
  storey(s,{y:60,h:10,r:3,bays:6,width:.5,height:.8,sill:.04,orders:1,rib:.3})
  band(s,70.4,3,.9,1,12)
  dome(s,0,0,70.8,3.4,8.4,'onion',8,.5)
}
function stepped(s:Stone) {
  foot(s,15,4,8)
  const tiers=[[0,24,15,2],[24.8,20,11.6,2],[45.6,16,8.6,1],[62.4,12,6,1]] as const
  for(const [y,h,r,orders] of tiers) {
    storey(s,{y,h,r,r2:r*.95,bays:8,width:.3+.05*orders,height:.8,sill:.06,orders,rib:r*.11},0,0,PI/8)
    band(s,y+h+.6,r*.96,1.1,1.7,8)
    crownwork(s,y+h+.9,r*.99,1.2,16,.6)
    for(let i=0;i<8;i++) {
      const a=tau*i/8, x=sin(a)*r*1.03, z=cos(a)*r*1.03
      s.turned(x,z,5,[[y+h*.4,.2],[y+h*.52,r*.12],[y+h+2,r*.11],[y+h+2.2,r*.16],[y+h+2.7,r*.16],[y+h+r*.62,.02]],{smoothly:false})
    }
  }
  band(s,75,6,1,1.2,8)
  dome(s,0,0,75.4,6.2,9,'squat',8,0,.12)
}
function keep(s:Stone) {
  const w=17, d=12
  s.block(-w-2,-30,-d-2,w+2,-.4,d+2,.8,'b')
  const wall=(y:number,h:number,lx:number,lz:number,bays:number,width:number)=>{
    for(const [turn,half,out] of [[0,lx,lz],[1,lz,lx],[2,lx,lz],[3,lz,lx]] as const) {
      const n=turn%2 ? max(2,Math.round(bays*lz/lx)) : bays, step=half*2/n
      if(s.detail) {
        const at:Frame=(x,k,o)=>turn===0 ? [x,y+k,out+o] : turn===1 ? [out+o,y+k,-x] : turn===2 ? [-x,y+k,-out-o] : [-out-o,y+k,x]
        s.face(at(-half,0,0),at(half,0,0),at(half,h,0),at(-half,h,0))
        const tone=s.tone
        s.tone=tone*.15
        for(let i=0;i<n;i++) { const c=-half+step*(i+.5), q=step*width*.42; s.face(at(c-q,h*.07,.12),at(c+q,h*.07,.12),at(c+q*.5,h*.85,.12),at(c-q*.5,h*.85,.12)) }
        s.tone=tone
        continue
      }
      for(let i=0;i<n;i++) {
        const cx=-half+step*(i+.5)
        const at:Frame=(x,k,o)=>{
          const [X,Z]=[cx+x,out+o]
          return turn===0 ? [X,y+k,Z] : turn===1 ? [Z,y+k,-X] : turn===2 ? [-X,y+k,-Z] : [-Z,y+k,X]
        }
        const tone=s.tone
        portal(s,at,step/2,h,{width:step*width+.8,height:h*.78+.6,sill:h*.07},0,.8,[0,.31,.5,.59,.68,.82,1])
        s.tone=tone*.8
        portal(s,at,step*width*.5+.7,h*.9,{width:step*width,height:h*.78,sill:h*.07},-.8,1.1,[0,.31,.5,.59,.68,.82,1])
        s.tone=tone*.1
        s.face(at(-step/2,0,-1.9),at(step/2,0,-1.9),at(step/2,h*.9,-1.9),at(-step/2,h*.9,-1.9))
        s.tone=tone
        s.bend=.6
        s.face(at(step/2-.55,0,0),at(step/2-.3,0,.9),at(step/2-.3,h,.9),at(step/2-.55,h,0))
        s.face(at(step/2-.3,0,.9),at(step/2+.3,0,.9),at(step/2+.3,h,.9),at(step/2-.3,h,.9))
        s.face(at(step/2+.3,0,.9),at(step/2+.55,0,0),at(step/2+.55,h,0),at(step/2+.3,h,.9))
        s.bend=0
      }
    }
  }
  wall(0,38,w,d,6,.34)
  s.block(-w-1.2,38,-d-1.2,w+1.2,39.6,d+1.2,.5)
  const rim=(y:number,X:number,Z:number)=>{
    if(s.detail) return
    for(let x=-X;x<X-1;x+=2.9) for(const z of [-Z,Z-.9]) s.block(x,y,z,x+1.7,y+(x%2 ? 2 : 2.7),z+.9,.2,'b')
    for(let z=-Z+2;z<Z-3;z+=2.9) for(const x of [-X,X-.9]) s.block(x,y,z,x+.9,y+2,z+1.7,.2,'b')
  }
  rim(39.6,w+1,d+1)
  wall(39.6,15,w*.66,d*.62,5,.42)
  s.block(-w*.72,54.6,-d*.7,w*.72,55.8,d*.7,.4)
  dome(s,-w*.3,0,55.8,d*.56,13,'mitre',12,.3)
  dome(s,w*.4,0,55.8,d*.42,8,'squat',10,-.2)
  for(const [x,z,h,r] of [[-w,-d,58,3.6],[w,-d,49,3.2],[w,d,66,3.9],[-w,d,46,3]] as const) {
    foot(s,r,1.2,8,x,z)
    storey(s,{y:0,h,r,bays:6,width:.26,height:.88,sill:.06,orders:1,rib:.35},x,z)
    band(s,h+.5,r,1,1.4,12,x,z)
    dome(s,x,z,h+.9,r*1.1,r*2.1,h>50 ? 'gourd' : 'onion',8,.3)
  }
}
function horn(s:Stone,bow:number,tilt:number) {
  // A leaning claw with ringed shaft.
  s.sheet([20,10,6][s.detail],[18,9,5][s.detail],(u,v)=>{
    const a=u*tau, r=mix(7,.2,v**.8)*(1+.1*cos(5*a+3*v))*(1+.05*sin(v*46))
    return [sin(a)*r+bow*v*v,mix(-30,86,v),cos(a)*r+tilt*v*v*v]
  },false,(u,v)=>s.tone*(.6+.4*sin(v*46)*.5+.2*cos(5*u*tau)))
}
function claws(s:Stone) {
  horn(s,9,-6)
  for(const [x,z,k,b] of [[8,3,.62,-9],[-7,5,.5,12],[-2,-8,.71,-4]] as const) {
    const inner=new Stone()
    inner.tone=s.tone
    inner.detail=s.detail
    horn(inner,b,b*.6)
    for(let i=0;i<inner.xyz.length;i+=3) { inner.xyz[i]=inner.xyz[i]*k+x; inner.xyz[i+1]*=k; inner.xyz[i+2]=inner.xyz[i+2]*k+z }
    for(const key of ['xyz','normal','chart','look','flow','colour'] as const) for(const v of inner[key]) s[key].push(v)
  }
}
function lantern(s:Stone) {
  foot(s,8,2.6,16)
  storey(s,{y:0,h:40,r:8,r2:7,bays:8,width:.24,height:.9,sill:.05,orders:2,rib:.9})
  corbels(s,42,7,2.4,3.4,24)
  band(s,42.4,8.4,1.4,1.4,24)
  s.turned(0,0,20,[[42,9.4],[42.1,4]])
  // Slim shafts under a heavy dome, the core lost in the dark behind them.
  for(let i=0;i<14;i++) {
    const a=tau*i/14
    s.turned(sin(a)*8.6,cos(a)*8.6,s.detail ? 3 : 6,s.detail ? [[42,.6],[58.4,.6]] : [[42,.8],[42.8,.8],[43.2,.42],[57,.38],[57.5,.8],[58.4,.9]])
  }
  s.tone*=.3
  s.turned(0,0,12,[[42,4.4],[58.6,4.4]])
  s.tone/=.3
  s.turned(0,0,24,[[58.4,7.6],[58.4,9.4],[59.2,9.9],[60.4,9.9],[60.8,9.3]])
  dome(s,0,0,60.8,9.6,16.5,'squat',18,.15,.11)
}
function comb(s:Stone) {
  // Towers fused side by side along a ridge.
  const rng=random('comb')
  for(let i=0;i<7;i++) {
    const x=(i-3)*5.2, z=1.4*sin(i*2.1), h=[31,52,40,67,46,58,28][i], r=3+.7*rng()
    foot(s,r,1.5,8,x,z)
    storey(s,{y:0,h,r,r2:r*.86,bays:6,width:.36,height:.88,sill:.04,orders:1,rib:.5},x,z,i*.4)
    band(s,h+.5,r*.86,.9,1.2,12,x,z)
    if(i%3) dome(s,x,z,h+.8,r*.98,r*(1.6+.5*rng()),i%2 ? 'onion' : 'mitre',8,.2)
    else {
      crownwork(s,h+.9,r*1.02,1,8,.5,x,z)
      s.turned(x,z,8,[[h+.8,r*.7],[h+4,r*.6],[h+4.4,r*.8],[h+5,r*.8],[h+16,.03]],{smoothly:false})
    }
  }
}
function needles(s:Stone) {
  const rng=random('needles')
  for(let i=0;i<9;i++) {
    const a=i*2.4, d=2.4+1.75*i**.72, x=sin(a)*d*(i ? 1 : 0), z=cos(a)*d*(i ? 1 : 0), h=i ? 18+34*rng() : 78, r=i ? 1.5+1.2*rng() : 3.4
    s.turned(x,z,s.detail ? 4 : 6,s.detail ? [[-30,r*2.4],[-3.4,r*1.1],[h*.63,r*.8],[h*.66,r],[h,.02]] : [[-30,r*2.4],[-4,r*1.5],[-3.4,r*1.1],[h*.62,r*.72],[h*.63,r*1.02],[h*.66,r*1.02],[h*.67,r*.7],[h*.86,r*.42],[h*.87,r*.62],[h*.89,r*.6],[h*.9,r*.34],[h,.02]],{smoothly:false,from:i,to:i+tau})
  }
}
function bulb(s:Stone) {
  foot(s,11,4,16)
  storey(s,{y:0,h:17,r:11,bays:10,width:.5,height:.74,orders:2,rib:1})
  band(s,17.6,11,1.7,2.2,20)
  dome(s,0,0,18.2,12.4,24,'squat',20,.35,.13)
  for(let i=0;i<4;i++) {
    const a=tau*(i+.5)/4+.1, x=sin(a)*13, z=cos(a)*13
    s.turned(x,z,8,[[-30,3],[0,2],[24+3*i,1.5],[24.4+3*i,2.2],[25.4+3*i,2.2],[26+3*i,1.4],[36+3*i,.02]],{smoothly:false})
  }
}
function broken(s:Stone) {
  // One tower was never finished, or something sat on it.
  foot(s,10,3,14)
  storey(s,{y:0,h:34,r:10,r2:9,bays:7,width:.4,height:.82,orders:2,rib:1.1})
  band(s,34.6,9,1.4,2,14)
  s.sheet([42,24,12][s.detail],[8,4,2][s.detail],(u,v)=>{
    const a=u*tau, h=9+13*smooth(-.4,1,sin(a+.6))+2.4*sin(a*5)+1.6*floor(2*sin(a*9))
    return [sin(a)*(8.4-.05*v),35+h*v,cos(a)*(8.4-.05*v)]
  })
  s.sheet([42,24,12][s.detail],[8,4,2][s.detail],(u,v)=>{
    const a=u*tau, h=9+13*smooth(-.4,1,sin(a+.6))+2.4*sin(a*5)+1.6*floor(2*sin(a*9))
    return [sin(a)*(7+.05*v),35+h*v,cos(a)*(7+.05*v)]
  },true)
}

export const masons={great,brood,reed,stepped,keep,claws,lantern,comb,needles,bulb,broken} satisfies Record<string,(s:Stone)=>void>
export type Mason=keyof typeof masons
export function tower(kind:Mason,detail=0) {
  const s=new Stone()
  s.detail=detail
  masons[kind](s)
  return s
}
