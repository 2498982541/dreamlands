import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { at, pose, show, solid, Stone, type P } from '../_kit-baharna/stone.ts'
import { amber, arch, basalt, column, floor, gilt, lancets, lead, type Palace, pearl, sides, wall } from './masonry.ts'
import { cliffTop, incline, rim } from './plan.ts'

const balcony=incline(244), tau=2*Math.PI
const foot=-28, cols=21, rows=7, inner=10, outer=296
// The face sweeps outwards at the waterline.
function face(x:number,v:number):P {
  const bow=1-v
  return [x,foot+v*(rim-foot),cliffTop(x)-bow*(110+54*bow)]
}
type Net=P[][]
// Glass breaks in planes. Buttresses of unequal breadth stand before deep returns, every
// facet lies flat, and only the brow keeps the line that the road follows.
function broken(rng:()=>number,sign:number):Net {
  const line=Array.from({length:cols+1},(_,i)=>{
    const out=[-19,-9,13,17,-4][(i*2+(sign>0 ? 1 : 0))%5]*(.7+.6*rng())
    return {x:inner+(outer-inner)*(i+(i%cols ? .5*(rng()-.5) : 0))/cols,out:i ? out : 0,tilt:12*(rng()-.5)}
  })
  return line.map(({x,out,tilt},i)=>Array.from({length:rows+1},(_,j)=>{
    const end=j%rows ? 1 : 0, v=(j+end*.42*(rng()-.5))/rows
    const [a,y,z]=face(sign*(x+(i%cols ? tilt*Math.sin(v*3.1) : 0)),v)
    const deep=z+out*Math.min(1,(1-v)*2.6)+9*end*(rng()-.5)
    // The promenade behind it stays clear.
    return j===rows ? [a,y,z] : [a,y,j===rows-1 && x<200 ? Math.min(deep,233) : deep] as P
  }))
}

// Barycentric corners travel with each plane, so that its rims can catch the light.
function plane(m:Stone,col:number,a:P,b:P,c:P,depth=0) {
  m.face([col,0,.2+.8*depth],[a,b,c],[[0,0],[1,0],[0,1]])
}
function pane(m:Stone,col:number,a:P,b:P,c:P,d:P,turn:boolean,depth=0) {
  if(turn) { plane(m,col,a,b,c,depth); plane(m,col,a,c,d,depth) }
  else { plane(m,col,a,b,d,depth); plane(m,col,b,c,d,depth) }
}

const corners=[[0,0],[1,0],[0,1]] as const
const shards=[[318,225,40,167,.3],[352,262,37,104,-.2],[333,196,27,71,.5],[384,281,29,48,.1],[361,221,19,33,-.4]] as const
// Five planes lean together under a slanted break.
function splinter(face:(a:P,b:P,c:P)=>void,x:number,z:number,r:number,h:number,turn:number) {
  const ring=(k:number,up:(a:number)=>number):P[]=>Array.from({length:5},(_,i)=>{
    const a=turn+tau*i/5+.22*Math.sin(i*2.7+x)
    return [x+k*r*Math.sin(a)+(1-k)*r*.4*Math.sign(-x),up(a),z+k*r*1.3*Math.cos(a)+(1-k)*r]
  })
  const low=ring(1.25,()=>foot),mid=ring(.98,a=>h*(.42+.1*Math.sin(a*2+x))),high=ring(.55,a=>h*(.86+.22*Math.sin(a+x)))
  for(const [a,b] of [[low,mid],[mid,high]]) for(let i=0;i<5;i++) {
    const k=(i+1)%5
    face(a[i],a[k],b[i])
    face(a[k],b[k],b[i])
  }
  face(high[0],high[1],high[2]); face(high[0],high[2],high[3]); face(high[0],high[3],high[4])
}

function shell(ctx:BakeContext,t:Palace) {
  const glass=new Stone(), edge=new Stone(), cap=new Stone(), rng=random('fracture of the headlands')
  for(const sign of sides) {
    // Old cleavages stand far inside the glass, each a slab leaning on the next.
    // They end under the promenade. They come first: the outer planes cover whatever is drawn after them.
    for(let i=0;i<15;i++) {
      const x=sign*(26+262*(i+.7*rng())/15), low=.02+.30*rng(), high=Math.min(x*sign<205 ? (balcony-9-foot)/(rim-foot) : .93,low+.32+.42*rng()), w=9+15*rng(), lean=16*(rng()-.5)
      const [,y0,z0]=face(x,low),[,y1,z1]=face(x,high), deep=13+22*rng(), turn=12*(rng()-.5)
      const P0:P=[x-w,y0,z0+deep+turn],P1:P=[x+w,y0+7*rng(),z0+deep-turn],P2:P=[x+w*.7+lean,y1,z1+deep*.7-turn],P3:P=[x-w*.55+lean,y1-14*rng(),z1+deep*.7+turn]
      pane(glass,0x89bebb,P0,P1,P2,P3,rng()<.5,1)
    }
    const net=broken(rng,sign)
    for(let i=0;i<cols;i++) {
      const a=net[i][rows],b=net[i+1][rows],c:P=[b[0],rim,372],d:P=[a[0],rim,372]
      cap.quad(floor,a,b,c,d)
      t.body.quad(a,b,c,d)
      const lip=(p:P,h:number,z:number):P=>[p[0],p[1]+h,p[2]+z]
      for(const [h,k,z,w,col] of [[0,-1,0,-1,pearl],[-1,-1.7,-1,1,gilt],[-1.7,-5.3,1,3,lead]])
        cap.quad(col,lip(a,h,z),lip(b,h,z),lip(b,k,w),lip(a,k,w))
      for(let j=0;j<rows;j++) {
        const p=net[i][j],q=net[i+1][j],r=net[i+1][j+1],s=net[i][j+1]
        pane(glass,0x6c94a6,p,q,r,s,rng()<.5)
        t.body.quad(q,r,s,p)
        if(i===0) {
          const back=(a:P):P=>[a[0],a[1],a[2]+6.5]
          edge.quad(lead,p,back(p),back(s),s)
        }
        if(i===cols-1) {
          // The broken end of the headland, seen from the open sea.
          const n=4, side=(row:P,k:number,h:number):P=>{
            const u=k/n, bulge=k%n ? sign*(k%2 ? 9 : -5)*(1-h*.8) : 0
            return [row[0]+bulge,row[1]+(k%n && h<1 && h>0 ? 7*Math.sin(k*3+h*9) : 0),row[2]+(372-row[2])*u]
          }
          for(let k=0;k<n;k++) {
            const A=side(q,k,j/rows),B=side(q,k+1,j/rows),C=side(r,k+1,(j+1)/rows),D=side(r,k,(j+1)/rows)
            pane(glass,0x6c94a6,A,B,C,D,(k+j)%2===0)
            t.body.quad(A,B,C,D)
          }
        }
      }
    }
    for(const x of [inner,outer]) {
      const p=face(sign*x,1)
      cap.quad(column,p,[p[0],rim,372],[p[0],rim-7,372],[p[0],rim-7,p[2]])
    }
    // Lower splinters of the same block carry its end down to the shore.
    for(const [x,z,r,h,turn] of shards) splinter((a,b,c)=>{
      plane(glass,0x6c94a6,a,b,c)
      t.body.fan([a,b,c])
      t.far.face([0x4e8f92,4],[a,b,c],corners)
    },sign*x,z,r,h,sign*turn)
    // From across the sea it is the same broken body, only without the fires inside.
    for(let i=0;i<cols;i++) for(let j=0;j<rows;j++) {
      const p=net[i][j],q=net[i+1][j],r=net[i+1][j+1],s=net[i][j+1], a:P[]=[p,q,s],b:P[]=[q,r,s]
      if(i===cols-1) {
        const e:P=[q[0],q[1],372],f:P=[r[0],r[1],372]
        t.far.face([0x4e8f92,4],[q,e,r],corners)
        t.far.face([0x4e8f92,4],[e,f,r],corners)
      }
      t.far.face([0x4e8f92,4],a,corners)
      t.far.face([0x4e8f92,4],b,corners)
    }
    for(let i=0;i<9;i++) {
      const x=sign*(10+i*286/9),b=x+sign*286/9, top=face(x,1),end=face(b,1), out=i%2 ? 13 : -11
      const low=face(x,0),foot=face(b,0),mid:P=[(x+b)/2,95,face((x+b)/2,.49)[2]+out]
      for(const [u,v] of [[low,foot],[foot,end],[end,top],[top,low]]) t.skyline.face(0x3f6468,[u,v,mid])
      t.skyline.quad(wingColour,top,end,[b,rim,368],[x,rim,368])
      t.far.quad(wingColour,top,end,[b,rim,368],[x,rim,368])
    }
  }
  show(ctx,'glass-cliffs',glass)
  show(ctx,'dark-edges',edge)
  show(ctx,'cliff-road',cap)
}

const wingColour=0x77576c

function chambers(t:Palace,ctx:BakeContext) {
  const hall=new Stone(),screen=new Stone()
  const levels=[3,54,106,balcony,216]
  for(const sign of sides) {
    for(let j=0;j<4;j++) {
      const y=levels[j],z=[198,229,258,289][j],h=levels[j+1]-y
      const m=hall
      const x=sign*153
      // The rear lights have another row of arches in front of them, seen in parallax.
      lancets(screen,0x9e5640,at(x,y,z+29),284,h,28,3,t.rng())
      solid(t.body,x,y,z+29.3,284,h,.6)
      t.slab(m,column,x,y-3,z+9,285,3,48)
      m.box(gilt,x,y-1,z-15.1,285,.71,.7)
      m.box(lead,x,y-4.6,z-10.2,285,1.64,8.6)
      for(let i=0;i<=10;i++) {
        const a=sign*(13+28*i)
        solid(t.body,a,y,z,4.52,h,5.36)
        m.lathe(lead,a,z,[[y-.34,3.27],[y+1.7,3.27],[y+3,2.25],[y+h*.45,1.74],[y+h*.49,2.55],[y+h*.5,2.48]],8)
        t.capitals.push(pose(a,y+h*.44,z,0,2.04))
        m.box(column,a,y+h*.48,z,4.52,h*.53,5.36)
        t.lamp(a,y,z-11,1.44)
        if(i===10) break
        const centre=a+sign*14
        arch(m,at(centre,y,z),11.75,h*.49,h*.44,h,5.36,wall,1.27,10)
        const p=z+21
        solid(t.body,centre,y,p,4.4,6,4.4)
        m.lathe(basalt,centre,p,[[y,3],[y+2,2.8],[y+5,1.6],[y+6,3]],7)
        m.lathe(amber,centre,p,[[y+6,1.6],[y+8,1.87],[y+13,.31]],6)
      }
    }
    // The brow is cut back around the head of the rising ship road.
    t.slab(hall,column,sign*153,rim-6,334,286,5.75,75)
    for(let i=0;i<10;i++) {
      const x=sign*(20+28*i)
      t.lamp(x,rim,cliffTop(x)+2,1.26)
    }
  }
  // Continuous galleries from the ramp into the highest tier.
  for(const s of sides) {
    t.slab(hall,floor,s*100,balcony-2,255,180,2,38)
    t.slab(hall,floor,s*7.55,balcony-2,244,4.9,2,8)
    for(const x of [15,43,71,99,127,155,183]) {
      t.lamp(s*x,balcony,237.5,1.4)
      t.lamp(s*x,balcony,272,1.4)
      hall.lathe(lead,s*x,260,[[54,4],[balcony-4,1.9],[balcony-1,3.9]],8)
    }
    for(const x of [s*10.45,s*189.55]) {
      for(const z of [255,269]) hall.box(lead,x,balcony, z, .9,.48,9)
    }
  }
  show(ctx,'galleries',hall)
  show(ctx,'backlit-halls',screen)
}

export function cliffs(ctx:BakeContext,t:Palace) {
  shell(ctx,t)
  chambers(t,ctx)
}
