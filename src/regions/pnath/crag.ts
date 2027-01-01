import { random } from '../../core/random.ts'
import { Relief, tau, type P } from './relief.ts'

const { sin,cos,min,max,PI }=Math
export interface Crag {
  seed:string
  x?:number; z?:number // where its foot stands
  r:number; low:number; high:number
  top?:number // share of the radius left at the summit
  lean?:readonly [number,number]
  sheer?:number // below 1 the foot spreads, above it the wall stands
  beds?:number; sides?:number; flat?:number // flat squeezes the depth
}

// A tower of broken beds. Each bed is cut by the same few joints, a little shifted, so that
// the walls stand in flat faces with real ledges where a bed has fallen away.
export function crag({seed,x=0,z=0,r,low,high,top=.03,lean=[0,0],sheer=1,beds=13,sides=6,flat=1}:Crag) {
  const rng=random(seed)
  const joints=Array.from({length:sides},(_,i)=>({a:(i+.62*rng())*tau/sides,d:.74+.26*rng()}))
  const cuts=[0]
  for(let i=0;i<beds;i++) cuts.push(cuts[i]+(.45+rng())*(1-.35*i/beds))
  const all=cuts.at(-1)!
  const layers=cuts.slice(0,-1).map((c,i)=>{
    const deep=i%4===2 ? .17 : .07
    return {from:c/all,to:cuts[i+1]/all,cut:joints.map(j=>({a:j.a+.16*(rng()-.5),d:j.d*(1-deep*rng())})),
      in:1-(i%3===1 ? .10 : .03)*rng(),turn:rng()*tau,slip:.05*(rng()-.5)}
  })
  // Inside a bed the wall is nearly upright. The next one begins further in.
  const rows=layers.flatMap((l,k)=>[0,.12,.90].map(f=>({k,t:l.from+f*(l.to-l.from),f}))).concat([{k:beds-1,t:1,f:1}])
  const spread=(t:number)=>top+(1-top)*max(0,1-t)**(.86/sheer)
  const point=(a:number,j:number):P=>{
    const {k,t,f}=rows[j],l=layers[k]
    let d=9
    for(const c of l.cut) { const s=cos(a-c.a); if(s>.08) d=min(d,c.d/s) }
    d=min(d,1.12)
    const step=.62*spread(l.from)+.38*spread(t)
    const frost=1+.030*sin(a*7+l.turn+3*f)+.022*sin(a*17+l.turn*3)+.02*sin(a*29+9*t)
    const rim=f===0 ? .97 : f>.9 ? .985 : 1
    const q=r*step*d*l.in*frost*rim
    const h=low+(high-low)*(t+.010*sin(a+l.turn)*(1-t))
    return [x+q*sin(a)+lean[0]*(high-low)*t*t+r*l.slip*spread(t),h,z+q*cos(a)*flat+lean[1]*(high-low)*t*t]
  }
  return {
    rows:rows.length-1,
    build(s:Relief,n:number,tone:(t:number)=>number=()=>.86) {
      s.grid(n,rows.length-1,(u,_v,_i,j)=>point(u*tau,j),(_u,v)=>tone(rows[Math.round(v*(rows.length-1))].t))
    },
    // A crust on the wall between two bearings, as a flame would lick along a bed.
    crust(s:Relief,a:number,width:number,j0:number,j1:number,off:number) {
      s.grid(7,(j1-j0),(u,v,_i,j)=>{
        const w=width*(.25+.75*sin(PI*min(1,v*1.15+.08)))
        const [px,py,pz]=point(a+(u-.5)*w,j0+j), dx=px-x, dz=pz-z, l=Math.hypot(dx,dz) || 1
        return [px+dx/l*off,py,pz+dz/l*off]
      },(u,v)=>sin(PI*u)**.7*(1-v)**.5)
    },
    at:(a:number,t:number)=>point(a,rows.reduce((best,row,j)=>Math.abs(row.t-t)<Math.abs(rows[best].t-t) ? j : best,0)),
  }
}
