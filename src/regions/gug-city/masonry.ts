import { at, Relief, Body, type P, type Profile, tau } from '../pnath/relief.ts'

const {sin,cos,sqrt,asin,PI}=Math

// The face of the gate follows the drum. Each return is a real surface
// all the way to the inner reveal. Empty space below the arch stays empty.
export function entrance(s:Relief,r:number,koth:boolean) {
  const half=koth?5.8:4.17, sill=koth?0:1.78, spring=sill+(koth?12.6:9.14)-half
  const high=koth?24:17, gap=asin(half/r),n=32
  const back=at(0,0,0,PI)
  const width=koth?3.6:2.96
  const course:Profile=[
    [-2,r+.75],[.41,r+.75],[.58,r+.62],[.83,r+.32],[.98,r],
    [spring-.58,r],[spring-.37,r+.27],[spring-.13,r+.27],[spring+.16,r],
    [high-1.55,r],[high-1.29,r+.51],[high-.22,r+.52],[high,r],
  ]
  s.turn(course,58,.71,back,PI-gap)
  const face=(x:number,y:number,inset=0):P=>[x,y,sqrt(r*r-x*x)-inset]
  const wall=(t:number,v:number)=>{
    const x=-half*cos(t*PI)
    return face(x,spring+half*sin(t*PI)+(high-spring-half*sin(t*PI))*v)
  }
  s.grid(n,2,wall,.73)
  const door=(a:number,d:number,recess:number)=>face(-cos(a)*(half+d),spring+sin(a)*(half+d),recess)
  s.grid(n,1,(u,v)=>door((1-u)*PI,0,v*width),.43)
  for(const side of [-1,1]){
    const x=side*half
    s.grid(1,1,(u,v)=>face(x,-1+v*(1+spring),width*(side<0?u:1-u)),.43)
  }
  s.turn([[high,r-width],[-1,r-width]],n,.29,back,PI-asin(half/(r-width)))
  const rim=[[0,.18],[.13,-.42],[.24,-.53],[.44,-.53],[.55,-.24],[.74,-.24],
    [.87,-.81],[1.43,-.81],[1.54,-.73],[1.76,-.04],[1.79,.35]]
  s.grid(32,rim.length-1,(u,_v,_i,j)=>door(u*PI,rim[j][0],rim[j][1]),.98)
  for(const hand of [-1,1]){
    const f=at(hand*(half+.83),0,sqrt(r*r-(half+.83)**2),hand*gap)
    s.block(0,-1,0,2,2.13,2.48,.13,.84,f)
    s.block(0,1.13,0,1.62,spring-1.86,1.85,.13,.79,f)
    s.block(0,spring-.74,0,2.06,.87,2.41,.11,1,f)
    s.block(0,1.32,.95,.62,spring-2.19,.53,.14,.98,f)
  }
  if(!koth){
    s.block(0,-.38,r-2,half*2+.8,sill+.38,6.1,.155,.74)
    s.block(0,sill-.43,r-.33,half*2+.4,.47,3.2,.104,.96)
    // The occupants sleep in the dark, behind the opening.
    s.turn([[-2,r-8],[19,r-8]],24,.008)
    for(let i=0;i<3;i++)
      s.block(0,sill-.08+i*.87,r-4-i*1.61,9.5,.95,1.68,.089,.16)
  }
}

export function drum(s:Relief,r:number,start:number,form:number) {
  const n=36,bays=6+2*form
  const f=at(0,start,0)
  s.turn([[0,r],[1.3,r+.15],[1.58,r+.43],[1.91,r+.43],[2.34,r-.06],
    [10.5,r-.17],[10.72,r+.15],[11.13,r+.15],[11.24,r-.15],[18,r-.16],
    [18.54,r+.36],[19.72,r+.36],[20,r]],n,.65,f)
  for(let i=0;i<bays;i++){
    const a=(i+.5)*tau/bays
    const face=at(sin(a)*(r-.13),start,cos(a)*(r-.13),a)
    const w=form===2?1.54:.89,h=form===1?5:6
    // Narrow, blind-headed recesses sit between the heavy bands.
    s.grid(8,1,(u,v)=>{
      const t=(u-.5)*PI
      return face(w*sin(t),3+v*(h+w*cos(t)),.2)
    },.061)
    for(const side of [-1,1]) s.block(side*(w+.2),2.85,.17,.49,h+.34,.7,.095,.88,face)
    s.tube(Array.from({length:11},(_,k)=>{
      const t=k*PI/10
      return face((w+.18)*cos(t),h+3+(w+.18)*sin(t),.21)
    }),.25,6,.82)
  }
}

export function collision(body:Body,x:number,z:number,r:number,yaw:number,koth=false) {
  const w=koth?5.8:4.17, angle=asin(w/r)
  const f=at(x,0,z,yaw)
  for(let i=0;i<36;i++){
    const p=(j:number,y:number,t:number)=>{
      const a=angle+j*(tau-2*angle)/36
      return f(t*sin(a),y,t*cos(a))
    }
    for(const t of [r,r-3]) body.quad(p(i,-1,t),p(i+1,-1,t),p(i+1,80,t),p(i,80,t))
  }
  const atDoor=(x:number,y:number,d:number)=>f(x,y,sqrt(r*r-w*w)+d)
  for(const side of [-1,1]){
    body.quad(atDoor(side*w,-1,-3.2),atDoor(side*w,-1,1),atDoor(side*w,10,1),atDoor(side*w,10,-3.2))
  }
  if(!koth) body.quad(atDoor(-w,-1,1.54),atDoor(w,-1,1.54),atDoor(w,1.78,1.54),atDoor(-w,1.78,1.54))
}

export function upper(s:Relief,r:number,h:number) {
  const courses:[number,number][]=[]
  for(let i=0;i<8;i++){
    const a=h*(i/8)**1.35,t=r*(1-.054*i/8)
    courses.push([a,t],[a+.88,t+.38],[a+1.63,t+.38],[a+2,t])
  }
  courses.push([h,r*.946])
  s.turn(courses,22,r>24?.61:.42)
}

