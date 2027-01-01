import { Matrix4, Vector3, type BufferGeometry } from 'three'
import { tau } from '../_kit-coast/form.ts'
import { Stone, pi, pose, sides, type P } from '../_kit-oukranos/stone.ts'

export { pi, pose, sides, tau, type P }
// The order of the materials in site.ts.
export const plaster=0, ashlar=1, dressed=2, leafing=3, oak=4, bronze=5, glaze=6, glass=7, hollow=8, paving=9, clay=10, water=11,
  script=12, scrolls=13, wool=14, lime=15, chalk=16, long=17, cloth=18
export const ochre=0xe2b069, sand=0xf0c98a, cream=0xffeccb, papyrus=0xeccb7c, turquoise=0x53b7ad, gilt=0xe0a548, wood=0xa87448, madder=0xa9523a
export const {sin,cos,abs,min,max,sqrt}=Math
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const paper=[0xf4e2b4,0xe9cf93,0xdcb978,0xf1d9a0,0xcfa566,0xf7ead0,0xe5c585]

export interface Hole { x:number; y:number; w:number; h:number; bare?:boolean }
// How far an open page stands above the spine, a fraction t of its width away.
export const page=(t:number)=>1.9*sqrt(t)*(1-.62*t)

// 0 at arm's length, 3 across the harbour.
let coarse=0
export const fine=()=>coarse

export class Reed extends Stone {
  private round:number[][]=[]
  // Arrises are cut where people pass. High up and on the far sides they are not worth a triangle.
  rough=false
  // Lights are drawn apart from the walls round them, in one piece for the whole town.
  panes:{rim:P[],lamp:boolean}[]=[]
  private stand=new Matrix4()

  override at(m:Matrix4,draw:()=>void) {
    const before=this.stand
    this.stand=before.clone().multiply(m)
    super.at(m,draw)
    this.stand=before
  }
  lightAt(...rim:P[]) { this.panes.push({rim:rim.map(p=>new Vector3(...p).applyMatrix4(this.stand).toArray()),lamp:false}) }
  lantern(x:number,y:number,z:number,r:number,h:number) {
    for(let i=0;i<4;i++) this.at(pose(x,y,z,i*pi/2),()=>this.lightAt([-r,0,r],[r,0,r],[r,h,r],[-r,h,r]))
    for(const p of this.panes.slice(-4)) p.lamp=true
  }

  override geometry() {
    const g=super.geometry(),{strokeUv}=g.attributes
    // Courses go round a shaft, not up it.
    for(const [a,b] of this.round) for(let i=a;i<b;i++) strokeUv.setXY(i,strokeUv.getY(i),-strokeUv.getX(i))
    return g
  }
  of(ink:number,draw:()=>void) { this.inlay(ink,draw) }
  upright(draw:()=>void) { const a=this.vertices; draw(); this.round.push([a,this.vertices]) }
  block(ink:number,c:number,x:number,y:number,z:number,w:number,h:number,d:number,b=.03) {
    const size=max(w,h,d)
    if(coarse>1&&size<(coarse>2?3:1.3)||coarse&&size<.5) return
    this.of(ink,()=>coarse||this.rough||min(w,h,d)<.09||size<.6?this.box(c,x,y,z,w,h,d):this.slab(c,x,y,z,w,h,d,b))
  }
  drum(ink:number,c:number,x:number,z:number,profile:number[][],n:number) { this.of(ink,()=>this.upright(()=>this.turn(c,x,z,profile,coarse>1?max(5,n>>1):n))) }

  // Stalks of papyrus tied together: a lobed shaft on a swelling foot.
  bundle(x:number,y:number,z:number,r:number,h:number,stalks=8,ink=lime,c=sand) {
    const n=coarse>1?6:coarse?stalks*2:stalks*3
    const shaft=(ink:number,c:number,profile:number[][],lobe=.16)=>this.of(ink,()=>this.upright(()=>this.patch(c,profile.length-1,n,(u,v)=>{
      const [t,k]=profile[Math.round(u*(profile.length-1))]
      const q=r*k*(1+(coarse>1?0:lobe*(abs(sin(pi*stalks*v))-.45)))
      return [x+q*sin(tau*v),y+t,z-q*cos(tau*v)]
    },.5)))
    const cap=min(h*.2,r*3.3)
    this.block(ink,c,x,y,z,r*2.9,r*.42,r*2.9,.05)
    shaft(ink,c,[[r*.4,.82],[r*.9,1.04],[r*1.6,1.08],[h*.4,.96],[h-cap-r,.80]])
    if(coarse<3) {
      this.drum(glaze,turquoise,x,z,[[y+h-cap-r,r*.9],[y+h-cap-r*.8,r*.98],[y+h-cap-r*.45,r*.98],[y+h-cap-r*.3,r*.9]],16)
      this.drum(bronze,gilt,x,z,[[y+h-cap-r*.28,r*.84],[y+h-cap-r*.16,r*.95],[y+h-cap,r*.84]],16)
    }
    // The open umbel.
    shaft(ink,cream,[[h-cap,.80],[h-cap*.72,.86],[h-cap*.36,1.1],[h-r*.42,1.62],[h-r*.36,1.5]],.12)
    this.block(ink,c,x,y+h-r*.4,z,r*2.7,r*.4,r*2.7,.05)
  }

  // A rolled sheet standing on end, open at the top so that one sees the turns.
  roll(x:number,z:number,r:number,y0:number,y1:number,c:number,ink=plaster,n=20) {
    const k=min(1.3,r*.55)
    this.drum(ink,c,x,z,[[y0,r*1.03],[mix(y0,y1,.3),r],[mix(y0,y1,.65),r*.99],[y1-k,r],[y1-k*.6,r*1.05],[y1-k*.12,r*1.05],[y1,r*.97],[y1,r*.82]],n)
    if(coarse>2) return this.drum(hollow,0x4a3018,x,z,[[y1-.1,r*.95],[y1-.1,.01]],n)
    this.drum(ink,cream,x,z,[[y1,r*.82],[y1-k*.9,r*.78],[y1-k*.9,r*.58],[y1-k*.05,r*.54],[y1-k*.05,r*.38],[y1-k*.9,r*.34],[y1-k*.9,.01]],n)
  }
  // Slender rolls bound into a tower. The tallest stands in the middle.
  sheaf(x:number,z:number,r:number,y0:number,tops:number[],seed=0) {
    const R=r*2.02
    tops.forEach((h,i)=>{
      const a=(i-1)/(tops.length-1)*tau+seed, k=i?.97+.08*sin(i*5+seed):1.16
      this.roll(i?x+R*sin(a):x,i?z+R*cos(a):z,r*k,y0,y0+h,[ochre,sand,0xeabd7a,0xd9a55e][(i+Math.round(seed*3))%4],plaster,i?18:22)
    })
    const low=min(...tops), out=R+r*1.05
    for(let k=0;k<4;k++) {
      const y=y0+low*[.07,.36,.64,.88][k]
      this.drum(k%2?glaze:lime,k%2?turquoise:cream,x,z,[[y,R*.7],[y,out],[y+.25,out+.16],[y+1.25,out+.16],[y+1.5,out],[y+1.5,R*.7]],30)
      if(k%2) for(const d of [-.35,1.55]) this.drum(bronze,gilt,x,z,[[y+d,R],[y+d,out+.06],[y+d+.3,out+.06],[y+d+.3,R]],30)
    }
    if(coarse>2) return
    // Slits with a lamp behind them climb round the outer rolls.
    this.rough=true
    for(let i=1;i<tops.length;i++) for(let y=y0+5+((i*2.7)%4),j=0;y<y0+tops[i]-4;y+=8.4,j++) {
      const a=(i-1)/(tops.length-1)*tau+seed, b=a+(j%3-1)*.42
      this.at(pose(x+R*sin(a),0,z+R*cos(a),b),()=>this.at(pose(0,y,r*.985),()=>this.slit(0,0,.5,1.9,.06)))
    }
    this.rough=false
  }
  slit(x:number,y:number,w:number,h:number,z=0) {
    this.lightAt([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z])
    if(coarse>1) return
    for(const s of sides) this.block(dressed,cream,x+s*(w/2+.09),y-.05,z+.02,.18,h+.1,.2)
    this.block(dressed,cream,x,y+h,z+.05,w+.6,.22,.3)
    this.block(dressed,cream,x,y-.17,z+.06,w+.5,.15,.34)
  }

  // A wall with openings cut into it and lights set deep behind the face.
  wall(w:number,y0:number,y1:number,holes:Hole[],ink=plaster,c=ochre) {
    if(coarse>1) {
      this.of(ink,()=>this.face(c,[-w/2,y0,0],[w/2,y0,0],[w/2,y1,0],[-w/2,y1,0]))
      for(const h of holes) this.light(h,.04)
      return
    }
    const cuts=(l:number[])=>l.sort((a,b)=>a-b).filter((v,i)=>!i||v-l[i-1]>1e-4)
    const xs=cuts([-w/2,...holes.flatMap(h=>[h.x-h.w/2,h.x+h.w/2]),w/2]), ys=cuts([y0,...holes.flatMap(h=>[h.y,h.y+h.h]),y1])
    this.of(ink,()=>{
      for(let i=1;i<xs.length;i++) {
        let start=ys[0]
        const u=(xs[i]+xs[i-1])/2, close=(end:number)=>{ if(end>start) this.face(c,[xs[i-1],start,0],[xs[i],start,0],[xs[i],end,0],[xs[i-1],end,0]) }
        for(let j=1;j<ys.length;j++) {
          const v=(ys[j]+ys[j-1])/2
          if(holes.some(h=>abs(u-h.x)<h.w/2&&v>h.y&&v<h.y+h.h)) { close(ys[j-1]); start=ys[j] }
        }
        close(y1)
      }
    })
    const k=-.34
    for(const h of holes) {
      const l=h.x-h.w/2,r=h.x+h.w/2,b=h.y,t=h.y+h.h
      this.of(dressed,()=>{
        this.face(cream,[l,b,0],[l,b,k],[l,t,k],[l,t,0]); this.face(cream,[r,b,k],[r,b,0],[r,t,0],[r,t,k])
        this.face(cream,[l,t,k],[r,t,k],[r,t,0],[l,t,0]); this.face(cream,[l,b,0],[r,b,0],[r,b,k],[l,b,k])
      })
      for(const s of sides) this.block(dressed,cream,h.x+s*(h.w/2+.1),b,.03,.2,h.h,.14)
      this.block(dressed,cream,h.x,t,.05,h.w+.62,.24,.22)
      if(h.bare) { this.door(h,k); continue }
      this.light(h,k+.06)
      this.block(dressed,cream,h.x,b-.16,.09,h.w+.5,.16,.32)
      this.block(glaze,turquoise,h.x,b-.44,.012,h.w+.2,.2,.05)
      // A screen of reeds.
      if(coarse<1) this.of(oak,()=>{ const n=max(2,Math.round(h.w/.27)); for(let i=1;i<n;i++) { const x=l+i*h.w/n; this.box(wood,x,b,k+.12,.045,h.h,.045) } this.box(wood,h.x,b+h.h*.62,k+.13,h.w,.07,.06) })
    }
  }
  light(h:Hole,z:number) {
    const l=h.x-h.w/2,r=h.x+h.w/2,b=h.y,t=h.y+h.h
    if(h.bare) this.of(oak,()=>this.face(wood,[l,b,z],[r,b,z],[r,t,z],[l,t,z]))
    else this.lightAt([l,b,z],[r,b,z],[r,t,z],[l,t,z])
  }
  door(h:Hole,k:number) {
    const c=[0x7f3b2b,0x2f6f6a,0x8b5a2c,0x5a4030][Math.floor(this.rand()*4)]
    this.of(oak,()=>this.face(c,[h.x-h.w/2,h.y,k],[h.x+h.w/2,h.y,k],[h.x+h.w/2,h.y+h.h,k],[h.x-h.w/2,h.y+h.h,k]))
    for(const y of [.35,1.1,1.85]) this.block(bronze,gilt,h.x,h.y+y,k+.03,h.w*.92,.09,.05,.01)
    this.block(dressed,cream,h.x,h.y-.17,.28,h.w+.9,.17,.6)
    this.block(dressed,cream,h.x,h.y-.34,.42,h.w+1.5,.17,.95)
    this.block(glaze,turquoise,h.x,h.y+h.h+.3,.03,h.w+.3,.34,.08)
  }
  body(w:number,d:number,y0:number,y1:number,front:Hole[],side:Hole[],rear:Hole[],ink=plaster,c=ochre) {
    this.wall(w,y0,y1,front,ink,c)
    this.rough=true
    this.at(pose(w/2,0,-d/2,pi/2),()=>this.wall(d,y0,y1,side,ink,c))
    this.at(pose(-w/2,0,-d/2,-pi/2),()=>this.wall(d,y0,y1,side,ink,c))
    this.at(pose(0,0,-d,pi),()=>this.wall(w,y0,y1,rear,ink,c))
    this.rough=false
  }
  footing(w:number,d:number,floor:number,drop=2.4) {
    this.block(ashlar,sand,0,-drop,-d/2,w+.3,drop+floor,d+.3,.07)
    this.block(dressed,cream,0,floor-.02,-d/2,w+.44,.16,d+.44,.04)
  }

  // An opened book: leaves on both sides of the spine, laid loosely on one another.
  book(half:number,z0:number,z1:number,y:number,rise:number,sheets:number,thick=.16,tilt=0,c=papyrus) {
    const n=coarse>1?4:coarse?7:12
    for(const s of sides) for(let k=0;k<(coarse>2?1:sheets);k++) {
      const w=half*(1-.022*((k*7+(s>0?2:0))%5)), a=z0-.06*k, b=z1+.05*k, gap=thick*1.7
      const at=(t:number,z:number,o:number):P=>[s*w*t,y+rise*page(t)-k*gap*min(1,t*5)+o+tilt*(z1-z),z]
      const up=(t:number)=>s>0?t:1-t
      this.of(leafing,()=>this.patch(k?cream:c,n,1,(u,v)=>at(up(u)**1.6,mix(b,a,v),thick)))
      this.of(k===sheets-1?oak:chalk,()=>this.patch(k===sheets-1?wood:cream,n,1,(u,v)=>at(up(u)**1.6,mix(a,b,v),0)))
      this.of(chalk,()=>{
        for(const [z,f] of [[b,1],[a,-1]]) this.patch(cream,n,1,(u,v)=>at((f>0?up(u):1-up(u))**1.6,z,v*thick))
        this.patch(cream,1,1,(u,v)=>at(1,s>0?mix(b,a,u):mix(a,b,u),v*thick))
      })
    }
  }
  // Shuts the end of a room under such a roof.
  lunette(half:number,y0:number,y:number,rise:number,z:number,ink=plaster,c=ochre,reach=half) {
    for(const s of sides) for(const f of sides) this.of(ink,()=>this.patch(c,8,1,(u,v)=>{
      const t=(s*f>0?u:1-u)
      return [s*half*t,v?y+rise*page(t*half/reach):y0,z-(f<0?.02:0)]
    }))
  }

  // Pigeonholes crammed with rolls. The panel stands in the plane z.
  shelves(w:number,y0:number,y1:number,z:number,deep=.5) {
    const rows=max(1,Math.round((y1-y0)/.62)), h=(y1-y0)/rows, cells=max(1,Math.round(w/1.05)), cw=w/cells
    this.of(hollow,()=>this.face(0x3a2413,[-w/2,y0,z-deep],[w/2,y0,z-deep],[w/2,y1,z-deep],[-w/2,y1,z-deep]))
    if(coarse>2) return this.of(scrolls,()=>this.face(0xb98d55,[-w/2,y0,z],[w/2,y0,z],[w/2,y1,z],[-w/2,y1,z]))
    this.of(oak,()=>{
      for(let i=0;i<=rows;i++) this.box(wood,0,y0+i*h-.03,z-deep/2,w,.06,deep)
      if(coarse<2) for(let i=0;i<=cells;i++) this.box(wood,-w/2+i*cw,y0,z-deep/2+.01,.055,y1-y0,deep)
    })
    if(coarse>1) return this.of(scrolls,()=>{ for(let i=0;i<rows;i++) for(let j=0;j<cells;j++) { const x=-w/2+j*cw,b=y0+i*h; const k=.55+.4*this.rand(); this.face(paper[Math.floor(this.rand()*7)],[x+.03,b,z-.12],[x+cw-.03,b,z-.12],[x+cw-.03,b+h*k,z-.12],[x+.03,b+h*k,z-.12]) } })
    this.of(scrolls,()=>{
      for(let i=0;i<rows;i++) for(let j=0;j<cells;j++) {
        const r=.075+.035*this.rand(), fill=this.rand(), across=Math.floor((cw-.08)/(2*r))
        const own=paper[Math.floor(this.rand()*7)]
        for(let k=0;k<(fill<.12?1:3);k++) for(let a=0;a<across-k;a++) {
          const y=y0+i*h+.03+r+k*r*1.74
          if(y+r>y0+(i+1)*h-.03||this.rand()<.07) continue
          this.end(-w/2+j*cw+.05+r+(a+k/2)*2*r,y,z-.03-.16*this.rand(),r*.97,this.rand()<.05?[turquoise,madder][a%2]:this.rand()<.6?own:paper[Math.floor(this.rand()*7)])
        }
      }
    })
  }
  end(x:number,y:number,z:number,r:number,c:number) {
    const p=(i:number,d=0):P=>[x+r*cos(i*pi/3),y+r*sin(i*pi/3),z-d]
    this.face(c,p(0),p(1),p(2),p(3)); this.face(c,p(3),p(4),p(5),p(0))
    if(coarse) return
    for(let i=0;i<6;i++) this.face(c,p(i),p(i,.2),p(i+1,.2),p(i+1))
    this.face(0x5a3a1e,[x-r*.2,y-r*.2,z+.004],[x+r*.2,y-r*.2,z+.004],[x+r*.2,y+r*.2,z+.004],[x-r*.2,y+r*.2,z+.004])
  }
}

type Make=()=>Reed
const at=(level:number,make:Make):BufferGeometry=>{ coarse=level; const g=make().geometry(); coarse=0; return g }
export function levels(make:Make) {
  const all=[0,1,2,3].map(level=>at(level,make))
  // Small things lose every block on the way to the horizon. They keep their last shape.
  for(let i=1;i<4;i++) if(!all[i].attributes.position.count) all[i]=all[i-1]
  return {geometry:all[0],coarse:all.slice(1)}
}
