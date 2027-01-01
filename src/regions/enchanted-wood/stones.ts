import { Vector3 } from 'three'
import { random } from '../../core/random.ts'
import { tau, v, Wood } from '../../flora/limb.ts'

const { sin,cos,abs,max }=Math

// Rough hewn and never square. Moss lies where rain would.
export function megalith(w: Wood,foot: Vector3,h: number,wide: number,yaw: number,lean: number,seed: string) {
  const rng=random(seed || 'hull'), s=rng()*9, plain=!seed
  const cols=plain ? 8 : 44, rows=plain ? 2 : Math.max(18,Math.round(h*3.4)), thick=.62+.2*rng()
  const point=(u: number,t: number)=> {
    const q=u*tau, y=t*h
    const square=1/max(abs(cos(q)),abs(sin(q)))**.86
    const taper=1.08-.3*t-(t>.9 ? (t-.9)*1.5 : 0)
    // Broad flaws first, then the chips along them.
    const flaw=plain ? 0 : .075*sin(q*2+y*.7+s)+.05*Math.sign(sin(q*3+y*1.3+s*2))*abs(sin(q*3+y*1.3+s*2))**.4+.035*sin(q*9+y*4+s)*sin(y*3+s)+.02*sin(q*23+y*7)
    const r=wide*square*taper*(1+flaw)
    const x=cos(q)*r, z=sin(q)*r*thick
    const top=t>.985 ? .18*sin(q*2+s)*wide : 0
    return v(x*cos(yaw)+z*sin(yaw)+lean*y,y+top,z*cos(yaw)-x*sin(yaw)).add(foot)
  }
  const mossy=(u: number,t: number,n: Vector3)=>Math.min(1,max(0,n.y*2.2+max(0,t-.72)*2.6+.5*sin(u*23+s)*sin(t*17+s)-.35))
  w.sheet(cols,rows,point,(u,t,_p,n)=> {
    const m=mossy(u,t,n)
    return {tone:.72+.25*sin(u*31+s)*sin(t*h*5+s)+.2*m,curve:.5*sin(u*tau*3+t*h*1.3+s*2),ink:m>.45 ? 1 : 0,flow:m>.45 ? v(0,-1,0) : v(.25,1,.1)}
  },[tau*wide,h],true,true)
  const centre=point(0,1).add(point(.5,1)).multiplyScalar(.5).add(v(0,.16*wide,0))
  w.sheet(cols,4,(u,t)=>point(u,1).lerp(centre,t).add(v(0,.1*sin(t*3.1)*wide*(1+.4*sin(u*19)),0)),(u,t)=>({tone:.75,ink:1,curve:.4*sin(u*40)*sin(t*9)}),[tau*wide,wide],true)
}

const size={ x:3.9,z:3.1,h:.62 }
const lay=(x: number,y: number,z: number,yaw: number)=>(a: number,b: number,c: number)=>v(x+a*cos(yaw)+c*sin(yaw),y+b,z+c*cos(yaw)-a*sin(yaw))

// Far too large for one stone, and it fits its bed far too well.
export function slabStone(x: number,y: number,z: number,yaw: number,plain=false) {
  const w=new Wood(), at=lay(x,y,z,yaw), {x:X,z:Z,h}=size
  const edge=(a: number,c: number)=>plain ? 0 : -.05*max(0,sin(a*3.1+c)*sin(a*7.3+c*2))**2-.07*max(0,sin(a*1.7+c*5))**6
  const top=(u: number,t: number)=> {
    const a=(u*2-1)*X, c=(t*2-1)*Z, border=Math.min(X-abs(a),Z-abs(c))
    const groove=plain ? 0 : -.035*max(0,1-abs(border-.5)/.09)
    const crack=plain ? 0 : -.03*max(0,1-abs(sin(a*.9+1.1*sin(c*1.3)+.4)*1.4)*9)
    return at(a,h+groove+crack+(plain ? 0 : .012*sin(a*5)*sin(c*6))+edge(a,c)*(border<.12 ? 1 : 0),c)
  }
  const cols=plain ? 1 : 96, rows=plain ? 1 : 78
  w.sheet(cols,rows,top,(u,t)=> {
    const a=(u*2-1)*X, c=(t*2-1)*Z, border=Math.min(X-abs(a),Z-abs(c))
    const moss=sin(a*1.4+2)*sin(c*1.7+a*.6)+.4*sin(a*4)*sin(c*5)
    const line=max(0,1-abs(border-.5)/.12)
    return {tone:.55+.12*sin(a*3)*sin(c*4)-.15*line+(moss>.55 ? .2 : 0),curve:line ? -.22 : border<.12 ? .55 : .05,ink:moss>.55 ? 1 : 0}
  },[2*X,2*Z],true)
  for (const [a0,c0,a1,c1] of [[-X,-Z,X,-Z],[X,-Z,X,Z],[X,Z,-X,Z],[-X,Z,-X,-Z]]) {
    const long=Math.hypot(a1-a0,c1-c0)
    w.sheet(plain ? 1 : 60,plain ? 1 : 5,(u,t)=> {
      const a=a0+(a1-a0)*u, c=c0+(c1-c0)*u, rough=plain ? 0 : .05*sin(a*4+c*3+t*5)*sin(t*3.14)
      return at(a*(1+rough/X),-.35+(h+.35+edge(a,c))*t,c*(1+rough/Z))
    },(u,t)=>({tone:.6,curve:.3*sin(u*40+t*7)}),[long,h+.35],true)
  }
  return w
}

// Three feet across, and the metal has not rusted.
export function ironRing(x: number,y: number,z: number,yaw: number) {
  const w=new Wood(), at=lay(x,y,z,yaw), r=.4, h=size.h, loop: Vector3[]=[]
  for (let i=0;i<=24;i++) { const a=i/24*tau; loop.push(at(cos(a)*r,h+.09+.2*max(0,-sin(a)),.35+sin(a)*r)) }
  w.limb(loop,{radius:()=>.062,sides:16,rings:72,strands:6,depth:.12,twist:9,tone:.95})
  w.limb([at(-.17,h-.05,-.05),at(-.16,h+.22,-.05),at(0,h+.33,-.05),at(.16,h+.22,-.05),at(.17,h-.05,-.05)],{radius:()=>.07,sides:12,rings:18,tone:.9})
  for (const s of [-1,1]) w.sheet(16,3,(u,t)=> { const q=u*tau, b=t<.5 ? .17 : .17*(1-(t-.5)*2); return at(s*.17+cos(q)*b,h+.02+.09*Math.min(1,t*2),-.05+sin(q)*b) },
    (_u,t)=>({tone:.85,curve:t>.4 ? .4 : 0}),[1,.2],true)
  return w
}
