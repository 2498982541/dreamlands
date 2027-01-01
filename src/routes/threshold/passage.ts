import { Matrix4, Quaternion, Vector3 } from 'three'
import { random } from '../../core/random.ts'
import { fungus } from '../../flora/fungi.ts'
import { phosphor, tau, v, Wood, type Lamp } from '../../flora/limb.ts'
import { flight, rim, stair, tread } from './way.ts'

const { sin,cos,min,max,PI }=Math
type Run=typeof stair
export const bore=3.75 // metres to the inner wall of the hollow

// One great block to a stride, trodden hollow, broken off in the void below.
export function steps(run: Run,from: number,to: number,rng: ()=>number,wooden=false) {
  const w=new Wood(), {half,grade}=run
  const rise=grade*tread, lean=.04
  for (let k=Math.floor(from/tread);k<to/tread;k++) {
    const s0=k*tread, wide=half+.32, chip=rng()*9, drop=.75+.5*rng()
    // No two were broken alike: a corner is gone here, a stone has slipped there.
    const slip=(rng()-.5)*.26, bite=rng()<.3 ? .25+.45*rng() : 0, hand=rng()<.5 ? 0 : 1, worn=.035+.06*rng()
    const top=(x: number,f: number)=>rise*(.5-f)*0-rise*.5-lean*(f-.5)-worn*max(0,1-((x+slip*3)/(half*.62))**2)*(.5+.5*sin(f*PI))
      -.05*(f>.9 ? ((f-.9)/.1)**2 : 0)+.012*sin(x*5+chip+f*7)
    const at=(x: number,f: number,y: number)=> {
      const {p,right}=run.along(s0+f*tread)
      return p.addScaledVector(right,x).setY(run.top-grade*s0+y)
    }
    const X=(u: number)=>(u*2-1)*(wide-.08*sin(chip*3+u*9)-(u>.5===hand>0 ? bite*(.7+.3*sin(chip*7)) : 0))+slip*.5
    const ink=0, mark=(tone: number,curve=0)=>()=>({tone,curve,ink})
    const base=w.uv.length
    w.sheet(16,4,(u,t)=>at(X(u),t,top(X(u),t)),(u,t)=>({tone:.62+.12*sin(u*21+chip)-.18*max(0,1-Math.abs(u-.5)*3.4),curve:t>.9 ? .55 : .02,ink}),[wide*2,tread],false)
    const low=(x: number)=>-rise*.5-drop-.35*Math.abs(sin(x*2.3+chip))-.4*Math.abs(sin(x*5.1+chip*2))**3
    w.sheet(16,3,(u,t)=> { const x=X(u); return at(x,1-.06*t,top(x,1)+(low(x)-top(x,1))*t) },mark(.8,.1),[wide*2,drop],false)
    w.sheet(10,1,(u,t)=> { const x=X(u); return at(x,.05*t,top(x,0)+(low(x)-top(x,0))*t) },mark(.3),[wide*2,drop],true)
    w.sheet(8,1,(u,t)=> { const x=X(u); return at(x,t*.94,low(x)) },mark(.25),[wide*2,tread],true)
    for (const side of [0,1]) w.sheet(3,2,(u,t)=> { const x=X(side); return at(x,u*(1-.06*t),top(x,u)+(low(x)-top(x,u))*t) },mark(.6),[tread,drop],side===0)
    if (!wooden) for (const side of [-1,1]) if (rng()>.09) {
      const h=.36+.85*rng()**1.4, l=.62+.36*rng(), x=side*(half+.22), r=.2+.05*rng(), lift=top(x,.5)
      const c=(u: number,t: number)=> {
        const q=u*tau, b=1/max(Math.abs(cos(q)),Math.abs(sin(q)))**.8
        const cap=t>.8 ? 1-((t-.8)/.2)**2*.35 : 1
        return at(x+cos(q)*r*b*cap,.5+sin(q)*l*.5*b*cap/tread*.9,lift-.1+h*t+.03*sin(q*3+chip))
      }
      w.sheet(12,4,c,(_u,t)=>({tone:.75,curve:t>.75 ? .5 : 0,ink,flow:v(0,1,0)}),[tau*r*1.6,h],true)
      w.sheet(6,1,(u,t)=>c(u,1).lerp(at(x,.5,lift-.1+h*1.02),t),()=>({tone:.8,curve:.2,ink}),[1,.3],true)
    }
    for (let i=base;i<w.uv.length;i+=2) w.uv[i+1]=s0
  }
  return w
}

const place=(at: Vector3,up: Vector3,scale: number,turn: number)=>
  new Matrix4().compose(at,new Quaternion().setFromUnitVectors(v(0,1,0),up).multiply(new Quaternion().setFromAxisAngle(v(0,1,0),turn)),v(scale,scale,scale))

// The last stair ends inside a hollow oak. Its fibres are the inner wall, its
// bark the outer one, and its roots reach back up into the void.
export function hollowOak(from: number,to: number,outside: boolean) {
  const inner=new Wood(), shell=new Wood(), glow=new Wood(), lamps: Lamp[]=[], rng=random('hollow oak')
  const end=stair.length+1.2
  const ragged=(q: number)=>1.6*sin(q*3+1)+1.1*sin(q*7)+.7*sin(q*13+2)
  const at=(q: number,s: number,r: number)=> {
    const {p,right}=stair.along(s)
    return p.addScaledVector(right,cos(q)*r).add(v(0,2.35+sin(q)*r,0))
  }
  const cord=(q: number,s: number,n: number)=>Math.abs(sin(n*.5*(q+.055*s)+.6*sin(s*.21)))**.62
  const wall=(q: number,s: number)=>bore+.55-.95*cord(q,s,13)+.22*sin(q*3+s*.4)
  const bark=(q: number,s: number)=>5.1+.7*cord(q,s,19)+.5*sin(q*2+s*.17)+(s-to>-6 ? .12*(s-to+6) : 0)
  const reach=(q: number,t: number)=>from+t*((to>=end ? end+ragged(q) : to)-from)
  const rows=Math.ceil((to-from)*1.15)
  inner.sheet(64,rows,(u,t)=>at(u*tau,reach(u*tau,t),wall(u*tau,reach(u*tau,t))),(u,t)=> {
    const s=reach(u*tau,t), c=cord(u*tau,s,13)
    return {tone:.9-.62*c,curve:.5-c,ink:0,flow:stair.along(s).d}
  },[tau*bore,to-from],false,true)
  if (outside) {
    shell.sheet(76,rows,(u,t)=>at(u*tau,reach(u*tau,t),bark(u*tau,reach(u*tau,t))),(u,t)=> {
      const s=reach(u*tau,t), c=cord(u*tau,s,19)
      return {tone:.35+.6*c,curve:c-.5,ink:0,flow:stair.along(s).d}
    },[tau*5.3,to-from],true,true)
    shell.sheet(76,2,(u,t)=> { const q=u*tau, s=reach(q,1); return at(q,s+.35*sin(t*PI),wall(q,s)+(bark(q,s)-wall(q,s))*t) },
      ()=>({tone:.95,curve:.5,ink:0}),[tau*4.5,1.4],false)
  }
  const kinds=['bracket','bonnet','trumpet','coral'] as const
  for (let s=from+(outside ? 16 : 1.5);s<to-.5;s+=1.05) {
    const near=min(1,max(.15,(s-rim+6)/40)), kind=kinds[Math.floor(rng()*rng()*4)]
    const side=rng()<.5 ? 0 : PI, high=kind==='bracket' ? .15+rng()*1.1 : -.42-.1*rng(), q=side ? PI-high : high
    const r=wall(q,s)-.05, p=at(q,s,r), inward=at(q,s,r-1).sub(p).normalize()
    if (kind!=='bracket') p.y=max(p.y,stair.top-stair.grade*s-.25)
    const scale=(kind==='bracket' ? .75 : .8)*(.6+.8*rng())*(.75+.5*near)
    const m=kind==='bracket' ? new Matrix4().makeBasis(inward,v(0,1,0),v().crossVectors(inward,v(0,1,0)).normalize()).scale(v(scale,scale,scale)).setPosition(p)
      : place(p.clone().addScaledVector(inward,.35).setY(p.y),v(0,1,0),scale,rng()*tau)
    if (kind==='bracket') {
      const x=v(inward.x,0,inward.z).normalize(), z=v().crossVectors(x,v(0,1,0))
      m.makeBasis(x,v(0,1,0),z).scale(v(scale,scale,scale)).setPosition(p)
    }
    glow.graft(fungus(kind,1),m)
    lamps.push({at:p.clone().addScaledVector(inward,.7).add(v(0,.25,0)),ink:phosphor,power:1.1*scale*scale*near,reach:9})
  }
  return {inner,shell,glow,lamps}
}

// Tendrils that feel their way back up the last flight.
export function tendrils() {
  const w=new Wood(), rng=random('roots in the void')
  for (let i=0;i<26;i++) {
    const back=rim+5-(14+34*rng()**1.6), turn=(rng()-.5)*2.6, r1=4.4+4.5*rng(), path: Vector3[]=[]
    const q0=i/26*tau
    for (let k=0;k<=8;k++) {
      const t=k/8, s=rim+5+(back-rim-5)*t, q=q0+turn*t+.25*sin(k*1.9+i)
      const {p,right}=stair.along(s), r=4.7+(r1-4.7)*t+.9*sin(k*1.3+i)
      const y=sin(q)*r+2.2
      path.push(p.addScaledVector(right,cos(q)*r).add(v(0,Math.abs(cos(q)*r)<4.4 && y<3.4 && y>-1.5 ? (y>1 ? 3.6 : -1.6) : y,0)))
    }
    const g=.26+.5*rng()
    w.limb(path,{sides:11,rings:44,strands:5,depth:.2,twist:.5,knots:.09,phase:rng()*9,tone:.8,radius:t=>g*(1-t)**.75+.025})
  }
  return w
}

// What the body feels: the ramp under the nosings and the kerbs.
export function treadway(run: Run,from: number,to: number,walls: number) {
  const w=new Wood(), n=Math.ceil((to-from)/2)
  const at=(x: number,y: number)=>(u: number)=> {
    const {p,right}=run.along(from+u*(to-from))
    return p.addScaledVector(right,x).add(v(0,y,0))
  }
  const half=run.half
  const mark=()=>({tone:1})
  w.sheet(2,n,(u,t)=>at((u*2-1)*half,0)(t),mark)
  for (const side of [-1,1]) w.sheet(1,n,(u,t)=>at(side*half,u*walls)(t),mark,undefined,side<0)
  return w.geometry()
}
export { flight,stair }
