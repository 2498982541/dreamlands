import type { Vec3 } from '../../core/frames.ts'
import { Body, Carving, cloth, dark, glass, iron, lit, minus, cross, pale, pane, plank, rock, timber, top, type Kind } from './carving.ts'
import { hash } from './lattice.ts'

export type Local=(x:number,y:number,z:number)=>Vec3
export const at=([x,y,z]:Vec3,yaw=0):Local=>{
  const c=Math.cos(yaw), s=Math.sin(yaw)
  return (u,v,w)=>[x+c*u+s*w,y+v,z-s*u+c*w]
}

// Everything the masons, smiths and carpenters added to the living rock.
export class Units {
  out:Carving
  body:Body
  private n=0
  constructor(out:Carving,body:Body) { this.out=out; this.body=body }

  // Eight corners, the lower ring first, each ring anticlockwise from above.
  block(p:readonly Vec3[],kind:Kind,tone=1,solid=true,faces='tbnesw') {
    const seed=hash(++this.n,7), look={kind,seed,tone}
    const side=(a:number,b:number)=>{
      this.out.quad(p[a],p[b],p[b+4],p[a+4],look)
      if(solid) this.body.quad(p[a],p[b],p[b+4],p[a+4])
    }
    if(faces.includes('s')) side(0,1)
    if(faces.includes('e')) side(1,2)
    if(faces.includes('n')) side(2,3)
    if(faces.includes('w')) side(3,0)
    if(faces.includes('t')) { this.out.quad(p[4],p[5],p[6],p[7],kind===rock ? {...look,kind:top} : look); if(solid) this.body.quad(p[4],p[5],p[6],p[7]) }
    if(faces.includes('b')) { this.out.quad(p[3],p[2],p[1],p[0],{...look,tone:tone*.5}); if(solid) this.body.quad(p[3],p[2],p[1],p[0]) }
  }
  box(l:Local,x:number,y:number,z:number,w:number,h:number,d:number,kind:Kind,tone=1,solid=true) {
    const a=w/2, b=d/2
    this.block([l(x-a,y,z+b),l(x+a,y,z+b),l(x+a,y,z-b),l(x-a,y,z-b),
      l(x-a,y+h,z+b),l(x+a,y+h,z+b),l(x+a,y+h,z-b),l(x-a,y+h,z-b)],kind,tone,solid)
  }
  // A turned body: pairs of height and radius.
  turn(l:Local,x:number,z:number,sides:number,profile:readonly number[],kind:Kind,tone=1,solid=false) {
    const seed=hash(++this.n,8)
    const ring=(i:number)=>Array.from({length:sides},(_,k)=>{
      const a=2*Math.PI*(k+.5)/sides
      return l(x+Math.sin(a)*profile[i+1],profile[i],z+Math.cos(a)*profile[i+1])
    })
    for(let i=0;i+3<profile.length;i+=2) {
      const p=ring(i), q=ring(i+2)
      for(let k=0;k<sides;k++) {
        const j=(k+1)%sides
        if(profile[i+3]<.004) { this.out.cap([p[k],p[j],q[j]],{kind,seed,tone}); if(solid) this.body.fan([p[k],p[j],q[j]]); continue }
        if(profile[i+1]<.004) { this.out.cap([p[k],q[j],q[k]],{kind,seed,tone}); continue }
        this.out.quad(p[k],p[j],q[j],q[k],{kind,seed,tone})
        if(solid) this.body.quad(p[k],p[j],q[j],q[k])
      }
    }
    if(profile.at(-1)!>.004) { const p=ring(profile.length-2); this.out.cap(p,{kind:kind===rock ? top : kind,seed,tone}); if(solid) this.body.fan(p) }
  }
  // A bar of square section between two points.
  rod(a:Vec3,b:Vec3,r:number,kind:Kind,tone=1) {
    const d=minus(b,a), l=Math.hypot(...d)
    const up:Vec3=Math.abs(d[1])>.8*l ? [1,0,0] : [0,1,0]
    const s=cross(d,up), m=Math.hypot(...s)
    const u:Vec3=[s[0]/m*r,s[1]/m*r,s[2]/m*r], w=cross(u,d), v:Vec3=[w[0]/l,w[1]/l,w[2]/l]
    const add=(p:Vec3,i:number,j:number):Vec3=>[p[0]+i*u[0]+j*v[0],p[1]+i*u[1]+j*v[1],p[2]+i*u[2]+j*v[2]]
    const ring=[[-1,-1],[1,-1],[1,1],[-1,1]]
    for(let k=0;k<4;k++) {
      const [i,j]=ring[k], [m,n]=ring[(k+1)%4]
      const q=[add(a,i,j),add(a,m,n),add(b,m,n),add(b,i,j)] as const
      const n0=cross(minus(q[1],q[0]),minus(q[2],q[0])), out=minus(add(a,(i+m)/2,(j+n)/2),a)
      const right=n0[0]*out[0]+n0[1]*out[1]+n0[2]*out[2]>0
      if(right) this.out.quad(...q,{kind,tone,along:d})
      else this.out.quad(q[3],q[2],q[1],q[0],{kind,tone,along:d})
    }
  }
  tube(points:readonly Vec3[],r:number,kind:Kind,tone=1) {
    for(let i=1;i<points.length;i++) this.rod(points[i-1],points[i],r,kind,tone)
  }

  // Six panes in an iron cage under a pointed hood.
  lantern(l:Local,x:number,y:number,z:number,s=1) {
    this.turn((a,b,c)=>l(x+a*s,y+b*s,z+c*s),0,0,6,[-.3,.004,-.16,.1,-.1,.16,-.08,.16],iron)
    this.turn((a,b,c)=>l(x+a*s,y+b*s,z+c*s),0,0,6,[-.08,.13,.26,.155],glass)
    this.turn((a,b,c)=>l(x+a*s,y+b*s,z+c*s),0,0,6,[.26,.2,.3,.22,.4,.1,.46,.05,.52,.004],iron)
    for(let k=0;k<6;k++) {
      const a=2*Math.PI*(k+.5)/6, p=(r:number,h:number)=>l(x+Math.sin(a)*r*s,y+h*s,z+Math.cos(a)*r*s)
      this.rod(p(.145,-.09),p(.172,.27),.013*s,iron)
    }
  }
  // The arm grows out of the wall behind z=0 and carries the light 1.1 m into the street.
  bracket(l:Local) {
    this.box(l,0,2.62,-.16,.12,1.25,.4,iron,1,false)
    this.rod(l(0,3.72,0),l(0,3.72,1.2),.026,iron)
    const scroll=(cy:number,cz:number,r:number,from:number,to:number)=>this.tube(Array.from({length:11},(_,i)=>{
      const t=i/10, a=from+(to-from)*t, q=r*(1-.62*t)
      return l(0,cy+q*Math.sin(a),cz+q*Math.cos(a))
    }),.017,iron)
    scroll(3.4,.27,.27,-2.5,3.8)
    scroll(3.52,.74,.17,-2.9,3.2)
    this.tube([l(0,2.75,.03),l(0,2.98,.16),l(0,3.28,.52),l(0,3.54,.9),l(0,3.7,1.12)],.022,iron)
    this.rod(l(0,3.72,1.1),l(0,3.42,1.1),.012,iron)
    this.lantern(l,0,2.95,1.1)
  }
  post(l:Local,h=3.1,foot=0) {
    this.turn(l,0,0,6,[foot,.12,.5,.1,.58,.14,.68,.07,h-.55,.055,h-.5,.1,h-.42,.1],iron)
    for(let k=0;k<3;k++) { const a=k*2*Math.PI/3; this.rod(l(Math.sin(a)*.09,h-.43,Math.cos(a)*.09),l(Math.sin(a)*.12,h-.1,Math.cos(a)*.12),.014,iron) }
    this.lantern(l,0,h,0,1.15)
  }

  // Round arch of thirteen stones, its opening 4 m wide and 3.4 m high.
  arch(l:Local,half=2,spring=1.45) {
    const n=11, width=.52, front=.42, back=-.62
    const p=(a:number,r:number,z:number)=>l(-Math.cos(a)*r,spring+Math.sin(a)*r,z)
    for(let k=0;k<n;k++) {
      const a=Math.PI*k/n, b=Math.PI*(k+1)/n
      const lip=.05*hash(k,1)+(k===5 ? .12 : 0), r=half+width+.12*hash(k,2)+(k===5 ? .14 : 0), g=.006
      // Seen from the street the ring runs left to right.
      this.block([p(a+g,half,front+lip),p(b-g,half,front+lip),p(b-g,half,back),p(a+g,half,back),
        p(a+g,r,front+lip),p(b-g,r,front+lip),p(b-g,r,back),p(a+g,r,back)],rock,1)
    }
    for(const s of [-1,1]) for(let k=0;k<2;k++) {
      const h=spring/2, w=width+.1*hash(k,s+3)
      this.box(l,s*(half+w/2),k*h,(front+back)/2+.02*k,w,h-.012,front-back+.06*hash(k,s+5),rock,.9)
    }
    // Rubble closes the wall between the ring and the columns.
    const outer=half+width-.08, x1=3.9, y1=5.1, z=.02
    const edge=(a:number):Vec3=>{
      const c=-Math.cos(a), s=Math.sin(a), t=Math.min(x1/Math.max(.001,Math.abs(c)),(y1-spring)/Math.max(.001,s))
      return l(c*t,spring+s*t,z)
    }
    for(let k=0;k<n;k++) {
      const a=Math.PI*k/n, b=Math.PI*(k+1)/n
      const q=[p(a,outer,z),p(b,outer,z),edge(b),edge(a)] as const
      this.out.quad(q[1],q[0],q[3],q[2],{kind:rock,seed:hash(k,4),tone:.6})
      this.body.quad(q[1],q[0],q[3],q[2])
    }
    for(const s of [-1,1]) {
      const a=l(s*outer,-.4,z), b=l(s*x1,-.4,z), c=l(s*x1,spring,z), d=l(s*outer,spring,z)
      if(s>0) this.out.quad(a,b,c,d,{kind:rock,seed:.3,tone:.6}); else this.out.quad(b,a,d,c,{kind:rock,seed:.6,tone:.6})
    }
  }

  barrel(l:Local,x:number,z:number,s=1) {
    this.turn((a,b,c)=>l(x+a*s,b*s,z+c*s),0,0,18,[0,.28,.10,.325,.28,.36,.45,.37,.62,.36,.80,.325,.9,.28,.905,.25,.875,.245],plank,1,true)
    for(const [y,r] of [[.045,.307],[.24,.361],[.60,.369],[.80,.333]]) this.turn((a,b,c)=>l(x+a*s,b*s,z+c*s),0,0,18,[y,r,y+.055,r+.006],iron)
  }
  table(l:Local,x:number,z:number,w=1.7) {
    this.box(l,x,.72,z,w,.07,.8,plank)
    for(const i of [-1,1]) { this.box(l,x+i*(w/2-.2),0,z,.1,.72,.6,timber,.8); for(const s of [-1,1]) this.box(l,x+i*(w/2-.25),0,z+s*.74,.08,.41,.22,timber,.7,false) }
    for(const s of [-1,1]) this.box(l,x,.41,z+s*.74,w-.1,.05,.28,plank,.9)
    for(let k=0;k<3;k++) this.turn(l,x-.5+.45*k+.1*hash(k,5),z+.24*(hash(k,6)-.5),12,[.79,.035,.86,.05,.93,.045,.97,.02,1.02,.028],k%2 ? iron : pale)
  }
  tavern(l:Local) {
    this.arch(l)
    // Counter, casks and shelves along the back wall, tables under the lamp.
    this.box(l,.4,0,-5.05,4.6,1.02,.55,timber,.8)
    this.box(l,.4,1.02,-5.05,4.8,.07,.7,plank)
    for(let i=0;i<4;i++) this.turn(l,-1.2+i*1.05,-4.25,14,[0,.17,.05,.16,.06,.04,.62,.04,.64,.19,.7,.19],timber)
    for(const y of [1.35,1.85]) {
      this.box(l,.4,y,-6.35,4.8,.05,.34,plank,.8,false)
      for(let i=0;i<14;i++) {
        const h=.16+.16*hash(i,y*9)
        this.turn((a,b,c)=>l(a,b+y+.05,c),-1.8+i*.33+.1*hash(i,y*7),-6.3,10,[0,.045,h*.6,.05,h*.8,.02,h,.024],hash(i,3)<.4 ? iron : pale)
      }
    }
    for(const x of [-2.6,3]) this.barrel(l,x,-5.9,1.05)
    this.barrel((a,b,c)=>l(a,b+.95,c),-2.55,-5.9,.95)
    this.table(l,-1.55,-2.5)
    this.table(l,1.6,-2.9)
    for(const x of [-3,3]) for(const z of [-1.2,-4]) {
      this.box(l,x,0,z,.22,3.7,.22,timber,.8)
      this.rod(l(x,2.7,z),l(x-Math.sign(x)*.8,3.55,z),.07,timber,.7)
    }
    for(const z of [-1.2,-4]) this.box(l,0,3.5,z,6.2,.24,.24,timber,.7,false)
    for(const x of [-1.55,1.6]) { this.rod(l(x,3.5,-2.7),l(x,2.72,-2.7),.012,iron); this.lantern(l,x,2.28,-2.7,1.1) }
    for(const s of [-1,1]) {
      this.box(l,s*2.75,1.85,.5,.09,.09,.24,iron,1,false)
      this.tube(Array.from({length:17},(_,i)=>l(s*2.75+.13*Math.sin(i*Math.PI/8),1.5+.3*Math.cos(i*Math.PI/8),.5)),.03,pale,.7)
    }
  }
  // A window of leaded panes on two corbels. The drinkers behind it are drawn by the shader.
  bay(l:Local) {
    const w=1.25, z0=-1.1, z1=.42, y0=.95, y1=2.75
    for(const s of [-1,1]) {
      this.box(l,s*w,y0-.1,-.33,.14,y1-y0+.2,1.5,timber,.9)
      this.box(l,s*.9,y0-.62,-.2,.2,.52,1,rock,.8)
    }
    this.box(l,0,y0-.16,(z0+z1)/2,2*w+.3,.16,z1-z0+.16,timber)
    this.block([l(-w-.2,y1,z1+.22),l(w+.2,y1,z1+.22),l(w+.2,y1,z0),l(-w-.2,y1,z0),
      l(-w,y1+.14,z1+.1),l(w,y1+.14,z1+.1),l(w-.1,y1+.75,z0),l(-w+.1,y1+.75,z0)],timber,.8)
    this.out.quad(l(-w,y0,z1-.12),l(w,y0,z1-.12),l(w,y1,z1-.12),l(-w,y1,z1-.12),{kind:pane,seed:hash(++this.n,9),tone:[0,0,1,1]})
    this.body.quad(l(-w,y0,z1),l(w,y0,z1),l(w,y1,z1),l(-w,y1,z1))
    for(const x of [-.42,.42]) this.box(l,x,y0,z1-.06,.07,y1-y0,.1,timber,.9,false)
    this.box(l,0,y0+1.12,z1-.06,2*w,.06,.1,timber,.9,false)
  }
  // A lodger's window: a stone sill, a frame of tarred oak under a small hood, shutters that hang open.
  casement(l:Local,awake:boolean,seed:number) {
    const w=.52+.12*hash(seed,1), h=1.25+.35*hash(seed,2)
    this.block([l(-w-.26,-.17,.36),l(w+.26,-.17,.36),l(w+.26,-.17,-.8),l(-w-.26,-.17,-.8),
      l(-w-.26,-.03,.33),l(w+.26,-.03,.33),l(w+.26,0,-.8),l(-w-.26,0,-.8)],rock,.95,false)
    for(const s of [-1,1]) {
      this.box(l,s*(w+.06),0,-.32,.13,h,.96,timber,.9,false)
      this.box(l,s*(w-.03),-.42,.05,.14,.26,.42,rock,.8,false)
    }
    this.box(l,0,h,-.32,2*w+.36,.15,1,timber,1,false)
    this.block([l(-w-.3,h+.15,.42),l(w+.3,h+.15,.42),l(w+.3,h+.15,-.8),l(-w-.3,h+.15,-.8),
      l(-w-.3,h+.20,.42),l(w+.3,h+.20,.42),l(w+.22,h+.62,-.8),l(-w-.22,h+.62,-.8)],plank,.55,false)
    this.out.quad(l(-w,0,.02),l(w,0,.02),l(w,h,.02),l(-w,h,.02),{kind:awake ? lit : dark,seed:hash(seed,3)})
    this.box(l,0,0,.05,.055,h,.07,timber,1,false)
    for(const k of [.36,.70]) this.box(l,0,h*k,.05,2*w,.045,.07,timber,1,false)
    for(const s of [-1,1]) {
      const open=.25+.9*hash(seed,s+5), a=s*(w+.13), x=a+s*(w*.95)*Math.cos(open), z=.19+(w*.95)*Math.sin(open)
      const n=.035, u=-Math.sin(open)*s*n, v=Math.cos(open)*n
      const p=(y:number):Vec3[]=>s>0 ? [l(a+u,y,.19+v),l(x+u,y,z+v),l(x-u,y,z-v),l(a-u,y,.19-v)] : [l(x+u,y,z+v),l(a+u,y,.19+v),l(a-u,y,.19-v),l(x-u,y,z-v)]
      this.block([...p(.02),...p(h-.02)],plank,.6+.3*hash(seed,s+7),false)
    }
  }
  // Merchants haul their goods up from the quay on a beam over the door of the loft.
  hoist(l:Local,load:number) {
    this.box(l,0,6.1,.5,.24,.30,2.9,timber,.9,false)
    this.rod(l(0,5.0,-.1),l(0,6.1,1.1),.075,timber,.8)
    this.box(l,0,5.88,1.68,.10,.26,.24,iron,1,false)
    const low=1.5+1.9*hash(load,1)
    this.rod(l(0,5.9,1.68),l(0,low+.9,1.68),.022,pale,.6)
    this.rod(l(.09,5.95,1.60),l(.38,.9,.12),.018,pale,.55)
    if(load%2) this.barrel((a,b,c)=>l(a,b+low-.1,c+1.68),0,0,.85)
    else {
      this.crate((a,b,c)=>l(a,b+low-.05,c+1.68),.85)
      for(const s of [-1,1]) for(const t of [-1,1]) this.rod(l(s*.36,low+.62,1.68+t*.36),l(0,low+.98,1.68),.016,pale,.6)
    }
  }
  door(l:Local,awake:boolean) {
    for(const s of [-1,1]) this.box(l,s*.86,-.3,-.35,.42,2.75,1.35,rock,.9)
    this.box(l,0,2.45,-.33,2.5,.46,1.45,rock)
    this.box(l,0,-.35,.1,1.4,.44,1.1,rock)
    for(let i=0;i<4;i++) this.box(l,-.49+i*.326,.09,.02,.318,2.36,.09,plank,.75+.2*hash(i,this.n),false)
    for(const y of [.5,1.9]) this.box(l,0,y,.08,1.28,.1,.04,iron,1,false)
    this.box(l,.42,1.12,.12,.05,.18,.07,iron,1,false)
    this.out.quad(l(-.2,1.52,.09),l(.2,1.52,.09),l(.2,1.78,.09),l(-.2,1.78,.09),{kind:awake ? lit : dark,seed:.4})
    this.body.quad(l(-.7,0,.07),l(.7,0,.07),l(.7,2.5,.07),l(-.7,2.5,.07))
  }
  // Tarred cloth on lashed poles. Goods differ, none of them is ever sent to the galley.
  stall(l:Local,goods:number) {
    const w=1.7, d=1.25
    for(const x of [-w,w]) for(const z of [-d,d]) {
      this.box(l,x,-.25,z,.13,z<0 ? 3.2 : 2.7,.13,timber)
      this.box(l,x,(z<0 ? 2.95 : 2.45)-.34,z,.18,.09,.18,pale,.6,false)
    }
    for(const z of [-d,d]) this.box(l,0,z<0 ? 2.75 : 2.27,z,2*w+.5,.09,.09,timber,.9,false)
    const n=6, m=4
    const sag=(i:number,j:number):Vec3=>{
      const u=i/n*2-1, v=j/m
      return l(u*(w+.24),2.98-.52*v-.19*(1-u*u)*Math.sin(Math.PI*v)-.05*(1-Math.abs(u)),-d-.12+v*(2*d+.42))
    }
    for(let i=0;i<n;i++) for(let j=0;j<m;j++) {
      const q=[sag(i,j+1),sag(i+1,j+1),sag(i+1,j),sag(i,j)] as const
      this.out.quad(...q,{kind:cloth,tone:.9})
      this.out.quad(q[3],q[2],q[1],q[0],{kind:cloth,tone:.3})
    }
    for(let i=0;i<n;i++) {
      const a=sag(i,m), b=sag(i+1,m), drop=(p:Vec3,k:number):Vec3=>[p[0],p[1]-.3-.09*hash(k,2),p[2]]
      this.out.quad(drop(a,i),drop(b,i+1),b,a,{kind:cloth,tone:.8})
      this.out.quad(a,b,drop(b,i+1),drop(a,i),{kind:cloth,tone:.3})
    }
    this.box(l,0,.83,.55,3.1,.08,.95,plank)
    for(const x of [-1.35,1.35]) this.box(l,x,-.2,.55,.1,1.03,.8,timber,.8)
    this.box(l,0,.12,.9,2.7,.62,.05,plank,.6)
    this.box(l,-.95,0,-.65,.85,.62,.7,plank,.8)
    this.box(l,.7,0,-.7,.7,.5,.6,plank,.7)
    const heap=(x:number,z:number,r:number,count:number,size:number,kind:Kind)=>{
      for(let i=0;i<count;i++) {
        const a=i*2.4, q=r*Math.sqrt(i/count), y=.92+.75*size*(1-q/r)*1.5
        this.turn((u,v,t)=>l(u,v+y,t),x+q*Math.sin(a),z+q*Math.cos(a),6,[-size*.8,size*.5,-size*.2,size,size*.5,size*.8,size*.95,.02],kind,.6+.4*hash(i,goods))
      }
    }
    if(goods===0) for(const x of [-1,-.1,.85]) heap(x,.55,.32,12,.11,pale) // cabbages of Ulthar
    if(goods===1) for(const x of [-1,0,1]) { // grain
      this.turn(l,x,.5,9,[.91,.2,1.12,.27,1.25,.24],pale,.55)
      this.turn(l,x,.5,9,[1.2,.22,1.33,.02],pale,1)
    }
    if(goods===2) for(let i=0;i<6;i++) { // the butcher
      const x=-1.35+i*.54
      this.rod(l(x,2.27,d),l(x,1.95,d),.01,iron)
      this.turn(l,x,d,6,[1.18,.03,1.3,.1,1.6,.13,1.85,.06,1.97,.03],pale,.45+.2*hash(i,1))
    }
    if(goods===3) for(let i=0;i<9;i++) this.turn(l,-1.3+i*.32,.42+.3*hash(i,2),7,[.91,.05,1,.09,1.12,.1,1.22,.04,1.3,.05],i%3 ? iron : pale) // pots
    if(goods===4) for(let i=0;i<7;i++) this.box(l,-1.2+i*.4,.91,.55,.34,.1+.16*hash(i,3),.7,cloth,.6+.5*hash(i,4),false) // wool
    this.rod(l(-1.1,2.5,.4),l(-1.1,2.12,.4),.01,iron)
    this.lantern(l,-1.1,1.8,.4,.9)
  }
  bollard(l:Local) {
    this.turn(l,0,0,16,[0,.3,.08,.3,.1,.2,.26,.17,.42,.18,.5,.27,.56,.29,.62,.27,.67,.19],iron,1,true)
  }
  crate(l:Local,s=.8) {
    this.box(l,0,.02,0,s,s*.8,s,plank,.8)
    for(const y of [.02,s*.8-.09]) this.box(l,0,y,0,s+.05,.09,s+.05,timber,1,false)
  }
  coil(l:Local) {
    for(let k=0;k<3;k++) this.tube(Array.from({length:21},(_,i)=>l((.38-.05*k)*Math.sin(i*Math.PI/10),.06+.1*k,(.38-.05*k)*Math.cos(i*Math.PI/10))),.05,pale,.7)
  }
  // Gallery, lantern room and hood on a ring of radius 4.
  beacon(l:Local) {
    this.turn(l,0,0,12,[-3,3,-1.2,3.3,-.3,4.6,0,4.8],rock,1,true)
    for(let k=0;k<12;k++) {
      const p=(r:number,h:number,o=0)=>{ const a=2*Math.PI*(k+o)/12; return l(r*Math.sin(a),h,r*Math.cos(a)) }
      this.rod(p(4.6,0),p(4.6,1.2),.05,iron)
      for(const h of [.62,1.2]) this.rod(p(4.6,h),p(4.6,h,1),.035,iron)
      this.rod(p(3.1,-1.5,.5),p(4.5,-.2,.5),.12,iron)
      this.rod(p(2.35,1,.5),p(2.35,4.3,.5),.07,iron)
    }
    for(const h of [2.1,3.2]) this.turn(l,0,0,12,[h,2.38,h+.08,2.38],iron)
    this.turn(l,0,0,12,[0,2.7,1,2.6,1.02,2.3],rock,1,true)
    this.turn(l,0,0,12,[1.02,2.25,4.25,2.25],glass)
    this.turn(l,0,0,12,[4.2,2.9,4.4,3,4.9,2.3,6.3,.7,6.5,.35,7.2,.3,7.5,.45,7.8,.3,8,.04,9.8,.03],iron,1)
  }

  // One of the traders from the unknown shore: a robe that hides the gait, shoes
  // far too short, too wide a mouth, and a turban humped in two points over the brow.
  stranger(l:Local) {
    const sides=20
    const ring=(y:number,w:number,d:number,fold:number,lean:number)=>Array.from({length:sides},(_,k):Vec3=>{
      const a=2*Math.PI*k/sides, r=1+fold*(k%2 ? 1 : -1)*(.6+.8*hash(k>>1,3))
      return l(Math.sin(a)*w*r,y,Math.cos(a)*d*r+lean)
    })
    const wrap=(rings:Vec3[][],kind:Kind,tone:number)=>{
      for(let i=1;i<rings.length;i++) for(let k=0;k<sides;k++) {
        const j=(k+1)%sides
        this.out.quad(rings[i-1][k],rings[i-1][j],rings[i][j],rings[i][k],{kind,seed:.3,tone})
      }
    }
    wrap([ring(.045,.37,.34,.09,0),ring(.4,.31,.28,.09,.01),ring(.85,.25,.21,.07,.02),ring(1.04,.24,.2,.03,.03),
      ring(1.28,.27,.2,.02,.03),ring(1.41,.24,.17,.01,.02),ring(1.47,.13,.12,0,.03),ring(1.52,.085,.09,0,.05)],cloth,.55)
    wrap([ring(1.02,.255,.215,.02,.03),ring(1.1,.255,.215,.02,.03)],pale,.5)
    // Sleeves meet over the stomach. No hand is seen.
    for(const s of [-1,1]) {
      const joints:Vec3[]=[[s*.24,1.36,.03],[s*.34,1.13,.1],[s*.2,1.03,.27],[s*.02,1.04,.31]], width=[.085,.1,.12,.12]
      for(let i=1;i<joints.length;i++) for(let k=0;k<6;k++) {
        const p=(j:number,q:number)=>{ const a=q*Math.PI/3, [x,y,z]=joints[j]; return l(x+s*width[j]*.5*Math.sin(a),y+width[j]*Math.cos(a),z+width[j]*.7*Math.sin(a)) }
        const q=[p(i-1,k),p(i-1,k+1),p(i,k+1),p(i,k)] as const
        if(s<0) this.out.quad(...q,{kind:cloth,tone:.5}); else this.out.quad(q[3],q[2],q[1],q[0],{kind:cloth,tone:.5})
      }
      this.box(l,s*.12,0,.34,.13,.075,.13,iron,1,false)
    }
    wrap([ring(1.5,.07,.08,0,.05),ring(1.545,.1,.11,0,.07),ring(1.6,.118,.125,0,.07),ring(1.68,.112,.12,0,.06),ring(1.74,.11,.115,0,.05)],pale,.75)
    // The mouth runs from ear to ear, the eyes are two short slits.
    const on=(a:number,y:number,r=.131)=>l(Math.sin(a)*r*.95,y,Math.cos(a)*r+.07)
    for(let i=-5;i<5;i++) {
      const a=i*.2, b=a+.2, lift=(t:number)=>1.586+.02*t*t, gape=(t:number)=>.011*(1.1-t*t)
      this.out.quad(on(a,lift(a)-gape(a)),on(b,lift(b)-gape(b)),on(b,lift(b)+gape(b)),on(a,lift(a)+gape(a)),{kind:dark})
    }
    for(const s of [-1,1]) {
      this.out.quad(on(s*.36-.13,1.672,.127),on(s*.36+.13,1.672,.127),on(s*.36+.13,1.687,.127),on(s*.36-.13,1.687,.127),{kind:dark})
    }
    this.out.cap([l(-.022,1.615,.2),l(.022,1.615,.2),l(0,1.675,.187)],{kind:pale,tone:.9})
    wrap([ring(1.7,.125,.13,0,.05),ring(1.73,.168,.172,.02,.04),ring(1.79,.178,.18,.03,.03),ring(1.85,.15,.155,.02,.02),ring(1.89,.08,.09,0,.01),ring(1.9,.01,.01,0,.01)],pale,.4)
    for(const s of [-1,1]) this.turn((u,v,w)=>l(s*.085+u+s*(v-1.78)*.35,v,.1+w+(v-1.78)*.28),0,0,9,[1.7,.05,1.76,.1,1.83,.104,1.9,.09,1.955,.055,1.98,.004],pale,.4)
  }
}
