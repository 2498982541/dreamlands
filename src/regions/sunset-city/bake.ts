import { BufferGeometry, Matrix4, Vector3, type BufferGeometry as Geometry } from 'three'
import { MeshoptSimplifier } from 'meshoptimizer'
import { mending, patches } from './mend.ts'
import type { Bake, BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { garden } from '../../flora/index.ts'
import { horizon, repeat, tau } from '../_kit-coast/form.ts'
import { Body, Stone, pi, pose, sides, type P } from '../_kit-oukranos/stone.ts'
import { distant, footprint, houses, meeting, near } from './houses.ts'
import { maiden } from './ivory.ts'
import { homestead } from './home.ts'
import { along, hill, length, paving, stairs, street, water, ways, type Way } from './ground.ts'
import { plant, type Tree } from './trees.ts'
import { arcade, bridge, campanile, fountain, garland, Marble, palace, pale, honey, temple, tholos, urn, veined, dressed } from './marble.ts'
import { close, dense, endless, flights, half, home, land, landings, lanes, nearLane, rise, second, smooth, square, squares, sun, wide, stairY, stride, third, tread } from './plan.ts'

export const inputs=['src/regions/_kit-oukranos/stone.ts','src/regions/_kit-coast/form.ts','content/models/people/*.ts','src/flora/*.ts','src/terrain/decks.ts']

const still=(ctx:BakeContext,name:string,geometry:Geometry)=>ctx.mesh({name,geometry,position:[0,0,0],ink:0,tone:1})
const whole=(ctx:BakeContext,name:string,geometry:Geometry)=>{ ctx.mesh({name,geometry,position:[0,0,0],ink:0,tone:1},{repeated:true,authored:true}); ctx.place(name,[new Matrix4()]) }

export const bake:Bake=async raw=>{
  const ctx=mending(raw)
  await MeshoptSimplifier.ready
  const body=new Body(), rng=random('sunset over the harbour'), plants=garden(patches(ctx))
  const wood=new Map<Tree,Matrix4[]>()
  const tree=(kind:Tree,x:number,y:number,z:number,yaw:number,k:number)=>{ if(!wood.has(kind)) wood.set(kind,[]); wood.get(kind)!.push(pose(x,y,z,yaw,k,k*(.92+.16*rng()),k)) }
  const placed=new Map<string,Matrix4[]>()
  const put=(name:string,m:Matrix4)=>{ if(!placed.has(name)) placed.set(name,[]); placed.get(name)!.push(m) }

  // --- the land
  const {ground,distant:remote,solid}=hill()
  ctx.collider('hill',solid)
  const setts=street()
  still(ctx,'ground-lanes',setts)
  ctx.collider('lanes',new BufferGeometry().setAttribute('position',setts.attributes.position))
  whole(ctx,'river',water())
  // A street ends where its houses do.
  const share=(w:Way,x:number,z:number)=>w.d<0?w.east?.93:.6:dense(x,z,w.east,w.d)
  const streets=ways().map(w=>({...w,path:w.path.filter(([x,,z])=>share(w,x,z)>.07)})).filter(w=>w.path.length>7), climbs=stairs()
  const pavement=paving([...streets,...climbs],w=>w.avenue?1:w.d?0:2)

  // --- the great stair
  const treads=(f:typeof endless)=>{
    const m=new Marble('treads'),n=Math.round((f.from-f.to)/tread)
    for(let i=0;i<n;i++) m.of(veined,()=>{ m.slab(i%7?pale:honey,0,f.top-(i+1)*rise-.3,f.from-(i+.5)*tread,2*half,.3,tread+.02,.03) })
    return m
  }
  const parapet=(f:typeof endless,extra=0)=>{
    const m=new Marble('parapet'),l=f.from-f.to+extra
    for(const s of sides) m.at(pose(s*(half+.25),f.top+extra*rise/tread,f.from+extra),()=>m.sloping(l,l*rise/tread,.42,6))
    return m
  }
  const posts=(f:typeof endless,extra:number)=>{
    const m=new Marble('posts')
    for(let z=f.from+extra-stride/2;z>f.to;z-=stride) for(const s of sides) m.at(pose(s*(half+.95),stairY(z)+(z>f.from?(z-f.from)*rise/tread:0)-1.7,z),()=>m.pedestal(3.3,1.15))
    return m
  }
  whole(ctx,'slip-steps',treads({...endless,from:endless.from+tread,top:endless.top+rise}).geometry())
  whole(ctx,'slip-rail',parapet(endless,.42).geometry())
  whole(ctx,'slip-posts',posts(endless,stride).geometry())
  const carved=[0,1,2].map(maiden), figures=['ivory-maiden','ivory-guest','ivory-gardener'] as const
  // One pair for the endless flight. The runtime sets it up in a row and lets it slide.
  whole(ctx,'slip-ivory',carved[0](1800,2.6))
  for(const [k,f] of [second,third].entries()) {
    still(ctx,'stair-'+k,treads(f).geometry())
    for(let i=0;i<8;i++) for(const s of sides) { const z=f.from-i*stride; put('rail-stair',pose(s*(half+.25),stairY(z),z)); put('post-stair',pose(s*(half+.95),stairY(z-stride/2)-1.7,z-stride/2)) }
    let i=0
    for(let z=f.from-stride/2;z>f.to;z-=stride,i++) for(const s of sides) put(figures[(i+(s>0?1:0))%3],pose(s*(half+.95),stairY(z)+1.6,z,-s*pi/2+(rng()-.5)*.3))
    const n=Math.round((f.from-f.to)/tread)
    for(let j=0;j<n;j++) body.box(0,f.top-(j+1)*rise-.6,f.from-(j+.5)*tread,2*half+.1,.6,tread)
  }
  const post=new Marble('post')
  post.pedestal(3.3,1.15)
  const cheeks=new Marble('cheeks')
  for(const f of flights) for(const s of sides) cheeks.of(veined,()=>{
    const x=s*(half+1.62), low=(z:number)=>Math.min(land(x+s*1.5,z)-2,stairY(z)-3), n=Math.ceil((f.from-f.to)/7)
    for(let i=0;i<n;i++) {
      const a=f.from-(f.from-f.to)*i/n,b=f.from-(f.from-f.to)*(i+1)/n,y=stairY(a)-.02,q=stairY(b)-.02
      const p:P[]=[[x,low(a),a],[x,low(b),b],[x,q,b],[x,y,a]]
      if(s>0) cheeks.face(honey,p[0],p[1],p[2],p[3]); else cheeks.face(honey,p[1],p[0],p[3],p[2])
      const e=s*(half+.02)
      if(s>0) cheeks.face(pale,[e,y,a],[x,y,a],[x,q,b],[e,q,b]); else cheeks.face(pale,[x,y,a],[e,y,a],[e,q,b],[x,q,b])
    }
  })
  still(ctx,'wall-stair',cheeks.geometry())
  // A smooth way for the feet where the steps can slide.
  body.face([[-half-.1,endless.low-.07,endless.to],[half+.1,endless.low-.07,endless.to],[half+.1,endless.top-.07,endless.from],[-half-.1,endless.top-.07,endless.from]])
  for(const f of flights) for(const s of sides) {
    const x=s*(half+.25),l=x-.24,r=x+.24
    for(let i=0;i<9;i++) {
      const a=f.from-(f.from-f.to)*i/9,b=f.from-(f.from-f.to)*(i+1)/9,y=stairY(a+0),q=f.top-(f.from-b)*rise/tread
      body.face([[l,y+1,a],[r,y+1,a],[r,q+1,b],[l,q+1,b]])
      for(const e of [l,r]) body.face([[e,y-3,a],[e,q-3,b],[e,q+1,b],[e,y+1,a]])
    }
  }
  // --- terraces
  const terraces=new Marble('floors'), broad=new Marble('squares')
  const paved=(x0:number,x1:number,z0:number,z1:number,y:number,floor=terraces)=>{
    floor.of(veined,()=>floor.slab(pale,(x0+x1)/2,y-.5,(z0+z1)/2,x1-x0,.5,z1-z0,.03))
    floor.of(dressed,()=>{ floor.slab(pale,(x0+x1)/2,y-1.1,(z0+z1)/2,x1-x0+.9,.62,z1-z0+.9,.06) })
    body.box((x0+x1)/2,y-1.1,(z0+z1)/2,x1-x0+.8,1.1,z1-z0+.8)
  }
  const railing=(a:[number,number],b:[number,number],y:number)=>{
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/5.4)),yaw=Math.atan2(-(b[1]-a[1]),b[0]-a[0])
    for(let i=0;i<=n;i++) {
      const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n
      put('post-rail',pose(x,y,z,yaw))
      if(i%2===0) put('urn-flower',pose(x,y+1.25-1.05,z,rng()*tau))
      if(i<n) put('rail',new Matrix4().makeRotationY(yaw).scale(new Vector3((l/n-.6)/4.8,1,1)).setPosition(x+(b[0]-a[0])/n/2,y,z+(b[1]-a[1])/n/2))
      if(i<n&&i%2) put('garland',pose(x+(b[0]-a[0])/n/2,y+.95,z+(b[1]-a[1])/n/2,yaw+(yaw===0?pi:0),1.1))
    }
    body.box(0,0,0,l,1,.46,pose((a[0]+b[0])/2,y,(a[1]+b[1])/2,yaw))
  }
  const basin=(x:number,y:number,z:number)=>{ put('fountain',pose(x,y,z)); body.post(x,y,z,4.6,.95,20); body.post(x,y,z,.9,3.6) }
  const [top,first,next]=landings
  paved(-27,27,top.to,top.from,top.y)
  for(const s of sides) {
    railing([s*(half+1.6),top.to+.5],[s*26.5,top.to+.5],top.y)
    railing([s*26.5,top.to+.5],[s*26.5,top.from-.5],top.y)
    basin(s*16,top.y,top.to+10)
    // Two great columns hold the picture.
    put('column',pose(s*(half+2.2),top.y,top.to+2.6)); body.post(s*(half+2.2),top.y,top.to+2.6,1.1,12)
    put('plinth-tall',pose(s*(half+5.4),top.y,top.to+1.7)); put('ivory-maiden',pose(s*(half+5.4),top.y+2.6,top.to+1.7,-s*.5+pi,1.35)); body.box(s*(half+5.4),top.y,top.to+1.7,1.6,2.6,1.6)
    for(const x of [11.5,20.5]) { tree('bay',s*x,top.y+.7,top.from-6,rng()*tau,1.15); put('tub',pose(s*x,top.y,top.from-6)); body.post(s*x,top.y,top.from-6,.9,.9) }
  }
  // An open half circle of columns behind, so that one arrives through it.
  for(let i=0;i<=10;i++) if(Math.abs(i-5)>1) {
    const a=(i/10-.5)*pi*.94,x=25*Math.sin(a),z=top.from-17+14.8*Math.cos(a)
    put('column-small',pose(x,top.y,z)); body.post(x,top.y,z,.55,7)
  }
  for(const s of sides) for(let i=0;i<3;i++) {
    const at=(k:number):[number,number]=>{ const a=(k/10-.5)*pi*.94*s; return [25*Math.sin(a),top.from-17+14.8*Math.cos(a)] }
    const [x,z]=at(7+i),[u,v]=at(8+i),l=Math.hypot(u-x,v-z)
    put('beam',new Matrix4().makeRotationY(Math.atan2(-(v-z),u-x)).scale(new Vector3(l/4+.05,1,1)).setPosition((x+u)/2,top.y+6.6,(z+v)/2))
  }
  for(const [k,{y,from,to}] of [first,next].entries()) {
    const east=k?70:64
    paved(-26,east,to,from,y)
    railing([-25.5,to+.5],[-half-1.7,to+.5],y); railing([half+1.7,to+.5],[east-.5,to+.5],y)
    railing([-25.5,to+.5],[-25.5,from-.5],y); railing([-25.5,from-.5],[-half-1.7,from-.5],y); railing([east-.5,to+.5],[east-.5,from-.5],y)
    for(const x of [28,50]) basin(x,y,(from+to)/2)
    basin(-16.5,y,(from+to)/2)
    for(let i=0;i<9;i++) { const x=12+i*(east-18)/8; put('column-small',pose(x,y,from-2.6)); body.post(x,y,from-2.6,.55,7); if(i<8) put('beam',new Matrix4().makeScale((east-18)/8/4+.02,1,1).setPosition(x+(east-18)/16,y+6.6,from-2.6)) }
    for(let i=0;i<8;i++) { const x=12+(i+.5)*(east-18)/8; put('plinth-tall',pose(x,y,from-2.9,0,.8,.55,.8)); put(figures[i%3],pose(x,y+1.43,from-2.9,pi,.95)); body.box(x,y,from-2.9,1,1.5,1) }
    for(const [x,z] of [[19.5,to+4],[39,to+4],[39,from-7],[60,to+4],[-10,to+4],[-10,from-4]]) {
      put('tub',pose(x,y,z)); body.post(x,y,z,.9,.9); tree(rng()<.6?'bay':'blossom',x,y+.7,z,rng()*tau,1)
    }
    const n=Math.floor((east+24)/4.6/7)
    for(let i=0;i<n;i++) put('arcade',pose(-24+16.5+i*32.2,y-.6,to+.1))
    for(let i=0;i<14;i++) { const x=10+i*(east-14)/13; plants.add('cypress',x+rng(),land(x,to-8)-.3,to-8-rng()*5,rng()*tau,.9+.5*rng()) }
    for(let i=0;i<42;i++) { const x=9+rng()*(east-2),z=to-13-rng()*36; const k=rng(),h=land(x,z)-.15; if(k<.3) tree('blossom',x,h,z,rng()*tau,1+rng()*.4); else if(k<.42) tree('elm',x,h,z,rng()*tau,.5+rng()*.2); else plants.add(k<.8?'rose':'cypress',x,h,z,rng()*tau,.8+rng()*.5) }
  }
  // --- the square above the gorge
  paved(square.x0,square.x1,square.to,square.from,square.y)
  railing([square.x0+.5,square.to+.5],[square.x1-.5,square.to+.5],square.y)
  railing([square.x0+.5,square.to+.5],[square.x0+.5,square.from-.5],square.y)
  railing([square.x0+.5,square.from-.5],[-half-1.7,square.from-.5],square.y)
  railing([half+1.7,square.from-.5],[square.x1-.5,square.from-.5],square.y)
  railing([square.x1-.5,square.to+.5],[square.x1-.5,114.6],square.y); railing([square.x1-.5,123.4],[square.x1-.5,square.from-.5],square.y)
  for(const [x,z] of [[0,112],[-18,130],[25,97]]) basin(x,square.y,z)
  for(const s of sides) for(let i=0;i<5;i++) {
    const z=142-i*10.5; if(Math.abs(z-112)<5) continue
    put('plinth-tall',pose(s*9.4,square.y,z,0,.8,.7,.8)); put(figures[(i+(s>0?1:0))%3],pose(s*9.4,square.y+1.82,z,-s*pi/2,1.05)); body.box(s*9.4,square.y,z,1.1,1.9,1.1)
  }
  for(const [x,z] of [[-24,96],[-24,112],[-14,94],[33,136],[33,104],[15,137],[-24,142]]) { put('tub',pose(x,square.y,z)); body.post(x,square.y,z,.9,.9); tree('bay',x,square.y+.7,z,rng()*tau,1.2) }
  for(let i=0;i<3;i++) put('arcade',pose(-15+i*32.2-9,square.y-.6,square.to+.1))
  for(const i of [0,1]) put('arcade',pose(square.x0+.1,square.y-.6,102+i*32.2,-pi/2))
  still(ctx,'floor-marble',terraces.geometry())

  // --- the old hill
  type Seat={x:number;z:number;yaw:number;w:number;d:number;kind:string}
  const seats:Seat[]=[{x:home.x,z:home.z,yaw:home.yaw,w:8,d:11,kind:'home'}]
  const corners=(s:Seat,grow=0)=>[[-1,0],[1,0],[1,1],[-1,1]].map(([a,b])=>{
    const u=a*(s.w/2+grow),v=b?-s.d-grow:grow+.2,c=Math.cos(s.yaw),n=Math.sin(s.yaw)
    return [s.x+u*c+v*n,s.z-u*n+v*c]
  })
  const clash=(a:Seat,b:Seat)=>{
    const p=corners(a,.35),q=corners(b,.35)
    for(const y of [a.yaw,a.yaw+pi/2,b.yaw,b.yaw+pi/2]) {
      const f=(r:number[])=>r[0]*Math.cos(y)-r[1]*Math.sin(y),i=p.map(f),j=q.map(f)
      if(Math.max(...i)<Math.min(...j)||Math.max(...j)<Math.min(...i)) return false
    }
    return true
  }
  const free=(s:Seat)=>{
    if(seats.some(o=>Math.hypot(o.x-s.x,o.z-s.z)<30&&clash(s,o))) return false
    for(let i=0;i<=6;i++) for(let j=0;j<=6;j++) {
      const u=(i/6-.5)*s.w,v=-j/6*s.d,c=Math.cos(s.yaw),n=Math.sin(s.yaw)
      if(nearLane(s.x+u*c+v*n,s.z-u*n+v*c).edge<(j?1.2:.7)) return false
      if(s.x+u*c+v*n<square.x1+2.5&&s.z-u*n+v*c>square.to-3) return false
    }
    return true
  }
  const build=(s:Seat,y:number)=>{
    seats.push(s)
    const m=pose(s.x,y,s.z,s.yaw),[w,d,h,ridge]=footprint[s.kind]
    put((nearLane(s.x,s.z).edge<34?'house-':'hill-')+s.kind,m)
    body.box(0,-3,-d/2,w,h+3,d,m)
    body.box(0,h,-d/2,w*.5,(ridge-h)*.7,d*.5,m)
    if(s.kind!=='overhang') body.box(0,-.3,.55,2,.55,1.1,m)
  }
  const styles=['gabled','overhang','gambrel','saltbox','cape','federal','bow','captain']
  let turn=0
  for(const l of lanes) for(const side of [1,-1]) {
    const long=length(l.path)
    for(let s=l===lanes[0]?16:9;s<long-(l===lanes[0]?9:8);) {
      const downhill=l===lanes[0]&&side<0
      const p=along(l.path,s), kind=styles[turn%styles.length], [w,d]=footprint[kind]
      const q=along(l.path,Math.min(long,s+w/2)), out=l.width/2+1.75
      const seat={x:q.x-q.dz*side*out,z:q.z+q.dx*side*out,yaw:Math.atan2(q.dz*side,-q.dx*side),w,d,kind}
      // Leave a gap now and then: the west must be seen between the houses.
      if(downhill&&s>58&&s<84||downhill&&turn%4===2||!free(seat)) { s+=downhill&&turn%4===2?9:1.6; if(turn%4===2) turn++; else if(p.y<0) turn++; else if(rng()<.3) turn++; continue }
      build(seat,q.y+.02)
      s+=w+.9+rng()*(downhill?4.5:2.4)
      turn++
    }
  }
  const lived=seats.length
  // The great city beyond: rows along every street, palaces where the street is wide.
  const kinds=['palace-0','palace-1','palace-2','palace-3','palace-0','palace-3','palace-1','palace-2'], widths=[18,25.2,14.4,32.4]
  const paved_=(x:number,z:number,grow:number)=>squares.some(q=>x>q.x0-grow&&x<q.x1+grow&&z>q.z0-grow&&z<q.z1+grow)
  const crossed=(x:number,z:number,r:number)=>climbs.some(c=>Math.abs(c.path[0][2]-z)<r&&(c.path[0][0]-x)*(c.path.at(-1)![0]-x)<0)
  const lines:Matrix4[]=[]
  for(const w of streets) for(const side of [1,-1]) {
    const long=length(w.path)
    for(let s=3;s<long-4;) {
      const p=along(w.path,s)
      if(rng()>share(w,p.x,p.z)*.98) { s+=7+rng()*9; continue }
      const marble=w.avenue?.62:w.east?.05+.30*smooth((-p.z-150)/220):.30
      const grand=rng()<marble, name=kinds[Math.floor(rng()*kinds.length)], drawn=styles[Math.floor(rng()*styles.length)]
      // The two with the most corners are rare, one hardly tells them from here.
      const kind=(drawn==='overhang'||drawn==='captain')&&rng()<.65?'gabled':drawn
      const [fw,fd]=grand?[widths[Number(name.at(-1))]+.8,13.5]:footprint[kind], q=along(w.path,Math.min(long,s+fw/2)), out=w.width/2+(w.avenue?2.4:1.5)
      const seat={x:q.x-q.dz*side*out,z:q.z+q.dx*side*out,yaw:Math.atan2(q.dz*side,-q.dx*side)+(rng()-.5)*.06,w:fw,d:fd,kind:grand?'marble':kind}
      if(paved_(seat.x,seat.z,9)||crossed(seat.x,seat.z,fw/2+2.6)||Math.hypot(seat.x-190,seat.z-120)<20||!free(seat)) { s+=3; continue }
      const y=land(q.x,q.z)+.36
      if(grand) { put(name,pose(seat.x,y,seat.z,seat.yaw)); body.box(0,-14,-fd/2,fw,26,fd,pose(seat.x,y,seat.z,seat.yaw)); seats.push(seat) }
      else {
        build(seat,y)
        // Whatever hangs over the edge of a shelf stands on a wall of its own.
        lines.push(new Matrix4().makeRotationY(seat.yaw).scale(new Vector3(fw,1,fd-.4)).setPosition(seat.x-Math.sin(seat.yaw)*fd/2,y-7.8,seat.z-Math.cos(seat.yaw)*fd/2))
      }
      s+=fw+(rng()<.12?6:.4+rng()*1.6)
    }
    // An avenue has its trees in two rows, the lanes only here and there one.
    for(let s=6;s<long-6;s+=w.avenue?9.5:75) {
      const p=along(w.path,s+(w.avenue?0:rng()*50)),u=side*(w.width/2-(w.avenue?.5:-.4)),x=p.x-p.dz*u,z=p.z+p.dx*u
      if(paved_(x,z,1)||crossed(x,z,3)||rng()>share(w,x,z)+.15) continue
      if(w.avenue&&Math.round(s/9.5)%2) plants.add('cypress',x,land(x,z)+.1,z,rng()*tau,1.1+.3*rng()); else tree('maple',x,land(x,z)+.1,z,rng()*tau,.62+.25*rng())
    }
  }
  console.log(lived,'houses along the lanes,',seats.length,'in all')
  for(const [name,make] of Object.entries(houses)) for(const [prefix,levels,cellSize] of [['house-',near(make),76],['hill-',distant(make),1300]] as const) {
    ctx.mesh({name:prefix+name,...levels,position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize}); ctx.place(prefix+name,placed.get(prefix+name)!)
  }
  const wall=new Marble('footing')
  wall.of(dressed,()=>wall.box(0xe4c8a4,0,0,0,1,8,1))
  repeat(ctx,'footing',wall,lines,640)
  repeat(ctx,'house-meeting',meeting(),[pose(190,land(190,120)+.4,120,-pi/2+.3)],96)
  const own=homestead()
  still(ctx,'home',own.geometry().applyMatrix4(pose(home.x,home.y,home.z,home.yaw)))
  body.add(own.geometry(),pose(home.x,home.y,home.z,home.yaw))
  // The squares: a fountain in the middle, palaces and a tower on the side of the hill,
  // and on the highest the hall with the shining dome.
  for(const [i,q] of squares.entries()) {
    const x=(q.x0+q.x1)/2,z=(q.z0+q.z1)/2,east=x>0,up=east?1:-1,back=east?q.x1:q.x0,l=q.z1-q.z0
    paved(q.x0,q.x1,q.z0,q.z1,q.y,broad)
    // They face the sun, and their shadow falls behind them.
    for(const [k,name] of (i%2?['palace-0','palace-2']:['palace-2','palace-0']).entries()) {
      const m=pose(x+(k-.5)*(q.x1-q.x0)*.52,q.y,q.z1-1.5,pi)
      put(name,m); body.box(0,-14,-6.5,18,26,13,m)
    }
    put('campanile-'+i%2,pose(back-up*5,q.y,q.z1-7,0,1.25)); body.box(back-up*5,q.y,q.z1-7,7,20,7)
    for(const s of sides) for(let k=0;k<4;k++) {
      const u=x-up*(q.x1-q.x0)*.30+up*k*8.5,v=z+(s<0?-l/2+4:l*.16)
      if(!i&&s>0) continue
      put('tub',pose(u,q.y,v)); tree('bay',u,q.y+.7,v,rng()*tau,1.3)
    }
    if(i) { basin(x-up*4,q.y,z); if(i===2) put('temple',pose(x-14,q.y+1,z-l/2+3,pi/2,.7)) }
    else for(const s of sides) basin(x+s*33,q.y,z-33)
    seats.push({x,z,yaw:0,w:q.x1-q.x0,d:0,kind:'square'})
  }
  // Seen from the leap, where a simplified slab would lose a corner.
  whole(ctx,'floor-squares',broad.geometry())
  put('tholos',pose(302,squares[0].y+.3,-66,0,3.4))

  const clear=(x:number,z:number,r:number)=>!seats.some(o=>{ const u=x-o.x,v=z-o.z,c=Math.cos(o.yaw),n=Math.sin(o.yaw),a=u*c-v*n,b=u*n+v*c; return Math.abs(a)<o.w/2+r&&b<r+.6&&b>-o.d-r })

  // --- marble down the river
  const seat=(name:string,x:number,z:number,yaw:number,k=1,lift=.4)=>put(name,pose(x,land(x,z)+lift,z,yaw,k))
  put('temple',pose(94,square.y+22,196,-pi/2-.5)); body.box(94,square.y,196,26,30,26)
  // Towers and small domes between the roofs, never two of one height side by side.
  for(const w of streets) for(let s=40+rng()*60;s<length(w.path)-20;s+=70+rng()*75) {
    const p=along(w.path,s),u=(w.width/2+16)*(rng()<.5?1:-1),x=p.x-p.dz*u,z=p.z+p.dx*u
    if(rng()>share(w,x,z)*1.1||!clear(x,z,3)||crossed(x,z,5)||paved_(x,z,8)) continue
    const dome=rng()<.36
    seat(dome?'tholos':'campanile-'+(rng()<.5?0:1),x,z,rng()*tau,(dome?1+rng()*.4:.8+rng()*.55)*(x>0?1+.55*smooth((-z-120)/300):1),dome?3:0)
    seats.push({x,z:z+6,yaw:0,w:12,d:12,kind:'tower'})
  }
  // The high place at the end of every view.
  const [hx,hz]=[318,-510],hy=land(hx,hz)
  put('temple',pose(hx-6,hy+15.6,hz+14,-pi/2-.45,2.1))
  put('acropolis',pose(hx,hy-6,hz,-.3))
  for(let i=0;i<13;i++) { const a=i*2.4,r=52+i*7; seat(kinds[i%kinds.length],hx+r*Math.cos(a),hz+r*Math.sin(a)*.8,-pi/2+(rng()-.5),1.1+rng()*.5,2) }
  // Walls of arches one behind the other, not a pile of slabs.
  const heights=new Marble('acropolis')
  for(let k=0;k<4;k++) {
    const w=184-k*37,d=136-k*30,y=-30+k*11.5,n=Math.round(w/11.5)
    heights.of(veined,()=>heights.slab(k%2?honey:pale,k*4,y,-k*3,w,12,d,.5))
    for(const [turned,l,out] of [[0,w,d/2],[-pi/2,d,w/2],[pi/2,d,w/2]] as const) heights.at(pose(k*4,y,-k*3,0),()=>heights.at(pose(0,0,0,turned),()=>{
      const m=Math.round(l/11.5)
      for(let i=0;i<m;i++) heights.at(pose((i+.5-m/2)*l/m,0,out),()=>{ heights.of(dressed,()=>{ heights.mould(pale,3.1,4.6,3.1,.7,.7,8); heights.slab(pale,l/m/2,0,.4,1.6,12,1.2,.1) }); heights.of(4,()=>heights.pane(0x6a4634,3.1,4.6,3.1,.12)) })
      heights.of(dressed,()=>heights.slab(pale,0,11.4,out,l+2,1.1,2.6,.15))
    }))
    if(n<0) break
  }
  const spans=[[-40,60,0,184,7,58,0,10],[-140,66,-428,300,9,64,.12,11],[-452,70,-800,420,11,66,.35,14]] as const
  spans.forEach(([x,y,z,l,n,high,yaw,wide],i)=>repeat(ctx,'bridge-'+i,bridge(l,n,high,wide,i),[i?pose(x,y,z,yaw):pose(x,0,z,yaw)],600,i?[0,0,0]:[0,60,0]))
  body.box(-40,0,0,184,60,10)
  const levelled=(name:string,list:Stone[],poses:Matrix4[],cellSize:number)=>{ const [geometry,...coarse]=list.map(m=>m.geometry()); ctx.mesh({name,geometry,coarse,position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize}); ctx.place(name,poses) }
  repeat(ctx,'acropolis',heights,placed.get('acropolis')!,400)
  levelled('temple',[16,9,6,5].map(n=>temple(n)),placed.get('temple')!,96)
  levelled('tholos',[1,.6,.45,.35].map(tholos),placed.get('tholos')!,160)
  for(const k of [0,1,2,3]) levelled('palace-'+k,[1,2,3,3].map(q=>palace([18,25.2,14.4,32.4][k],[3,2,4,2][k],k,q)),placed.get('palace-'+k)!,420)
  for(const k of [0,1]) repeat(ctx,'campanile-'+k,campanile(k),placed.get('campanile-'+k)!,520)
  repeat(ctx,'arcade',arcade(7,14),placed.get('arcade')!,200)

  // --- furniture
  for(const [i,name] of figures.entries()) { const [geometry,...coarse]=[7000,2800,1100,450].map(n=>carved[i](n,2.6)); ctx.mesh({name,geometry,coarse,position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize:110}); ctx.place(name,placed.get(name)!) }
  const pillar=(r:number,h:number,n:number)=>{ const m=new Marble('column '+h); m.order(r,h,n); return m }
  const great=pillar(.82,11.4,28)
  great.of(dressed,()=>{ great.slab(pale,0,11.4,0,3,.6,3,.08); great.slab(honey,0,12,0,2.4,.9,2.4,.06); great.slab(pale,0,12.9,0,3.2,.3,3.2,.06) })
  great.of(8,()=>great.turn(0xffd998,0,0,[[13.2,.8],[13.5,.42],[13.9,1.1],[14.5,1.3],[15.1,1.05],[15.5,.42],[15.8,.5],[16.2,.05]],20))
  const smallBeam=new Marble('beam')
  smallBeam.of(dressed,()=>{ smallBeam.slab(pale,0,0,0,4,.42,1.3,.03); smallBeam.slab(honey,0,.42,0,4,.36,1.14,.02); smallBeam.slab(pale,0,.78,0,4,.26,1.7,.05) })
  const tall=new Marble('plinth')
  tall.pedestal(2.6,1.5)
  const tub=new Marble('tub')
  tub.of(dressed,()=>tub.turn(pale,0,0,[[0,.62],[.12,.66],[.18,.55],[.66,.82],[.74,.94],[.86,.94],[.86,.82],[.78,.78],[.78,0]],18))
  const stub=new Marble('stub')
  stub.pedestal(1.25,.62)
  levelled('rail',[7,5,4,0].map(n=>{ const m=new Marble('rail'); m.rail(4.8,.42,n); return m }),placed.get('rail')!,150)
  repeat(ctx,'post-rail',stub,placed.get('post-rail')!,300)
  levelled('rail-stair',[6,5,4,0].map(n=>{ const m=new Marble('slant'); m.sloping(stride,15*rise,.42,n); return m }),placed.get('rail-stair')!,130)
  repeat(ctx,'post-stair',post,placed.get('post-stair')!,110)
  repeat(ctx,'column',great,placed.get('column')!,48)
  repeat(ctx,'column-small',pillar(.42,6.6,18),placed.get('column-small')!,110)
  repeat(ctx,'beam',smallBeam,placed.get('beam')!,110)
  repeat(ctx,'plinth-tall',tall,placed.get('plinth-tall')!,300)
  repeat(ctx,'tub',tub,placed.get('tub')!,300)
  levelled('fountain',[40,24,14,10].map(fountain),placed.get('fountain')!,140)
  levelled('urn-flower',[230,110,60,60].map(urn),placed.get('urn-flower')!,90)
  repeat(ctx,'garland',garland(),placed.get('garland')!,150)
  const jets=new Float32Array(placed.get('fountain')!.flatMap(m=>[m.elements[12],m.elements[13],m.elements[14],1]))
  ctx.texture('jets',4,jets.length/4,new Uint8Array(jets.buffer))

  // --- gardens of the old hill
  const fence=new Stone('pickets')
  for(let i=0;i<12;i++) { const x=(i-5.5)*.2; fence.slab(0xfff0d8,x,-.35,0,.085,1.3+.05*Math.sin(i*2),.035,.012) }
  for(const y of [.25,.72]) fence.slab(0xf0dfc4,0,y,-.045,2.4,.09,.05,.01)
  fence.slab(0xfff0d8,1.2,-.5,-.02,.13,1.72,.13,.02)
  const pales:Matrix4[]=[]
  for(const l of lanes) for(const side of [1,-1]) {
    const long=length(l.path)
    for(let s=8;s<long-6;s+=2.4) {
      const p=along(l.path,s+1.2),out=l.width/2+1.62,x=p.x-p.dz*side*out,z=p.z+p.dx*side*out
      if(nearLane(x,z).edge<1.45||x<square.x1+5) continue
      if(seats.some(o=>{ const u=x-o.x,v=z-o.z,c=Math.cos(o.yaw),n=Math.sin(o.yaw),a=u*c-v*n,b=u*n+v*c; return Math.abs(a)<o.w/2+.9&&b<2.2&&b>-o.d })) continue
      const yaw=Math.atan2(-p.dz,p.dx)+(side>0?0:pi)
      pales.push(pose(x,p.y+.1,z,yaw)); body.box(0,-.3,0,2.4,1.35,.12,pales.at(-1)!)
    }
  }
  repeat(ctx,'fence-picket',fence,pales,48)
  const tuft=(x:number,z:number,kind:'grass'|'meadow'|'rose'|'lavender'|'iris',k:number)=>plants.add(kind,x,land(x,z)+.02,z,rng()*tau,k)
  for(const l of lanes) {
    const long=length(l.path)
    for(let s=3;s<long-2;s+=.62) for(const side of [1,-1]) {
      const p=along(l.path,s),u=l.width/2+.35+rng()*1.1,x=p.x-p.dz*side*u,z=p.z+p.dx*side*u
      if(x<square.x1+1||nearLane(x,z).edge<.15) continue
      plants.add('grass',x,p.y+.03,z,rng()*tau,.34+.3*rng())
      // Between the wheel tracks it comes up through the setts.
      if(rng()<.4) { const c=(rng()-.5)*l.width*.34*side; plants.add('grass',p.x-p.dz*c,p.y+.02,p.z+p.dx*c,rng()*tau,.14+.12*rng()) }
      if(rng()<.13&&u>l.width/2+.9) plants.add(rng()<.5?'rose':'iris',x,p.y,z,rng()*tau,.55+.3*rng())
    }
  }
  for(let i=0;i<3600;i++) {
    const x=46+rng()*140,z=-90+rng()*235,e=nearLane(x,z).edge
    if(e<1.9||e>20||!clear(x,z,.2)) continue
    tuft(x,z,rng()<.72?'grass':rng()<.5?'meadow':rng()<.5?'lavender':'rose',.55+.4*rng())
  }
  let trees=0
  for(let i=0;i<900&&trees<120;i++) {
    const x=48+rng()*150,z=-95+rng()*240,e=nearLane(x,z).edge
    if(e<2.6||e>30||!clear(x,z,1.9)) continue
    const big=clear(x,z,3.6)&&e>4
    tree(big?rng()<.55?'elm':'maple':rng()<.6?'blossom':'maple',x,land(x,z)-.12,z,rng()*tau,big?.75+rng()*.4:.55+rng()*.3)
    trees++
    seats.push({x,z:z+2,yaw:0,w:4,d:4,kind:'gabled'})
  }
  // Gardens behind the houses, then orchards in rows, then single trees on the open slope.
  const onWay=(x:number,z:number,r:number)=>streets.some(w=>w.path.some(p=>Math.hypot(p[0]-x,p[2]-z)<w.width/2+r))||crossed(x,z,1.5+r)||paved_(x,z,2)
  const root=(x:number,z:number,k:number,pick=rng())=>{
    if(land(x,z)<16.5||nearLane(x,z).edge<30||!clear(x,z,2.2)||onWay(x,z,1.6)) return
    if(x>-60&&x<215&&z>64) return
    if(pick<.30) plants.add('cypress',x,land(x,z)-.3,z,rng()*tau,1+.8*rng()); else tree(pick<.62?'maple':'elm',x,land(x,z)-.3,z,rng()*tau,k*(.8+.45*rng()))
  }
  for(let i=0;i<260;i++) root(120+rng()*330,-560+rng()*880,.62)
  for(let i=0;i<180;i++) root(-60-rng()*420,-420+rng()*560,.62)
  for(const [x,z,yaw,n,m] of [[455,60,.2,9,6],[470,-150,-.15,8,7],[505,240,.5,7,6],[400,-330,.1,7,5],[-430,-20,.4,8,6],[-400,-250,-.2,8,7],[-330,70,.6,7,5],[-470,-400,.1,8,5],[330,330,-.2,8,4],[180,-600,.3,6,5]])
    for(let i=0;i<n;i++) for(let j=0;j<m;j++) {
      if(rng()<.42) continue
      const u=(i-n/2)*11,v=(j-m/2)*11
      root(x+u*Math.cos(yaw)+v*Math.sin(yaw)+rng(),z-u*Math.sin(yaw)+v*Math.cos(yaw)+rng(),.5,.5)
    }
  // The meadow beside the stair is an orchard in flower, low enough to look over.
  for(let i=0;i<14;i++) for(let j=0;j<34;j++) {
    const x=86+i*9.4+rng()*2.2,z=66+j*10.4+rng()*2.2
    if(rng()<.27||nearLane(x,z).edge<9||!clear(x,z,2)||onWay(x,z,1.4)||Math.hypot(x-94,z-196)<26||landings.some(l=>x<78&&z<l.from+4&&z>l.to-4)) continue
    tree('blossom',x,land(x,z)-.15,z,rng()*tau,.8+.35*rng())
  }
  for(let i=0;i<230;i++) root((rng()-.5)*1300,-740+rng()*1180,.9)
  // The sun stands a hand above the hills. Every house lays its shadow far down the slope.
  const [sx,,sz]=sun, sl=Math.hypot(sx,sz), away=[-sx/sl,-sz/sl]
  const shaded=(g:Geometry,k:number)=>{
    const p=g.attributes.position,c=g.attributes.color
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i)*k,z=p.getZ(i)*k
      if(Math.abs(x)>640||z>470||z<-740) continue
      let light=1
      for(const s of seats) {
        const u=x-s.x,v=z-s.z
        if(Math.abs(u)>85||Math.abs(v)>85||s.kind==='square') continue
        const l=s.kind==='marble'||s.kind==='tower'?84:46,a=u*away[0]+v*away[1],b=Math.abs(u*away[1]-v*away[0])
        if(a>0&&a<l&&b<s.w*.55) light=Math.min(light,.46+.54*(a/l)**2)
      }
      c.setXYZ(i,c.getX(i)*light,c.getY(i)*light*(.96+.04*light),c.getZ(i)*(light+(1-light)*.18))
    }
    return g
  }
  whole(ctx,'far-ground',shaded(remote,wide))
  whole(ctx,'ground-hill',shaded(ground.scale(1/close,1/close,1/close),close))
  whole(ctx,'streets',shaded(pavement.scale(1/wide,1/wide,1/wide),wide))
  plants.bake()
  plant(ctx,wood,body,(x,z)=>x<-30||z<-105||nearLane(x,z).edge>45&&(x>70||z<60))
  body.bake(ctx)

  const skyline=new Stone('far city')
  skyline.box(0xd8b080,0,60,0,4,4,4)
  for(let i=0;i<40;i++) { const x=60+rng()*300,z=-500+rng()*800; skyline.box(i%3?0xb06a48:0xe8cda4,x,land(x,z)-4,z,16,16+rng()*18,16) }
  skyline.box(0xe8cda4,0,150,330,56,56,200)
  horizon(ctx,skyline)
}
