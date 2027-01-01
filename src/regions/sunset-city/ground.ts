import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'
import { fromRiver, joined, squares, shelves, wide, land, lanes, mix, noise, rough, smooth, nearLane, plateaus, river, square, stairY, flights, half, type P } from './plan.ts'

// Ground of the city: one hill, one river, all of it real.
export const grass=0, rock=1
function rows(parts:[from:number,to:number,step:number][]) {
  const list=[parts[0][0]]
  for(const [a,b,s] of parts) { const n=Math.round((b-a)/s); for(let i=1;i<=n;i++) list.push(a+(b-a)*i/n) }
  return list
}
const xs=rows([[-2300,-1100,100],[-1100,-500,40],[-500,-430,18],[-430,-120,9.7],[-120,-40,6],[-40,-7.5,4],[-7.5,7.5,5],[7.5,35.5,2],[35.5,170,4],[170,560,8.2],[560,700,20],[700,2300,130]])
const zs=rows([[-2500,-1300,75],[-1300,-700,30],[-700,-560,12],[-560,-80,8],[-80,170,4],[170,365,5],[365,400,2.5],[400,450,5],[450,700,25],[700,2000,130]])
export function hill() {
  const h=xs.map(x=>zs.map(z=>land(x,z))), nx=xs.length,nz=zs.length
  const normal=(i:number,j:number)=>{
    const a=Math.max(0,i-1),b=Math.min(nx-1,i+1),c=Math.max(0,j-1),d=Math.min(nz-1,j+1)
    return new Vector3(-(h[b][j]-h[a][j])/(xs[b]-xs[a]),1,-(h[i][d]-h[i][c])/(zs[d]-zs[c])).normalize()
  }
  const part=()=>({xyz:[] as number[],nrm:[] as number[],uv:[] as number[],flow:[] as number[],col:[] as number[],ink:[] as number[]})
  const near=part(),beyond=part(),ink3=new Color(),other=new Color()
  // One cloth over the hills: its colours run into each other from corner to corner.
  const blend=(a:number,b:number,v:number)=>smooth((v-a)/(b-a))
  const wooded=(x:number,z:number)=>rough(x+40,z,70)+1.1*blend(60,-90,x+Math.min(0,z+300)*.6)-.75+(Math.hypot(x,z)>800?.5:0)
  const tint=(x:number,y:number,z:number,up:number)=>{
    ink3.setHex(0x98904e).lerp(other.setHex(0x7f8848),blend(-.5,.5,noise(x/23,z/23)))
    ink3.lerp(other.setHex(0x625f38),blend(-.25,.35,wooded(x,z)))
    ink3.lerp(other.setHex(0xa89a68),blend(6,3,nearLane(x,z).edge))
    ink3.lerp(other.setHex(0x8f8a5e),blend(20,15,y))
    ink3.lerp(other.setHex(0xe0c3a0),blend(.22,.46,1-up))
  }
  const solid:number[]=[]
  const tri=(q:[number,number][])=>{
    const p=q.map(([i,j])=>new Vector3(xs[i],h[i][j],zs[j])), n=q.map(([i,j])=>normal(i,j))
    const f=p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize(), c=p[0].clone().add(p[1]).add(p[2]).divideScalar(3)
    const steep=1-f.y, close=c.x>-120&&c.x<170&&c.z>-150&&c.z<450
    const kind=steep>.36?rock:grass
    const {xyz,nrm,uv,flow,col,ink}=close?near:beyond
    const side=Math.abs(f.y)<.62, across=side&&Math.abs(f.x)>Math.abs(f.z)
    p.forEach((v,k)=>{
      tint(v.x,v.y,v.z,n[k].y)
      xyz.push(v.x,v.y,v.z); nrm.push(...n[k]); solid.push(v.x,v.y,v.z)
      if(across) { uv.push(-v.z*Math.sign(f.x),v.y); flow.push(0,0,-Math.sign(f.x),.1) }
      else if(side) { uv.push(v.x*Math.sign(f.z),v.y); flow.push(Math.sign(f.z),0,0,.1) }
      else { uv.push(v.x,-v.z); flow.push(1,0,0,.1) }
      col.push(ink3.r,ink3.g,ink3.b); ink.push(kind,1)
    })
  }
  for(let i=1;i<nx;i++) for(let j=1;j<nz;j++) {
    const a:[number,number]=[i-1,j-1],b:[number,number]=[i,j-1],c:[number,number]=[i,j],d:[number,number]=[i-1,j]
    // Nothing is drawn where a paved terrace or the stair covers the ground entirely.
    if(xs[i-1]>-8&&xs[i]<8&&flights.some(f=>zs[j]<=f.from+.1&&zs[j-1]>=f.to-.1)) continue
    if(plateaus.some(p=>xs[i-1]>p.x0+14&&xs[i]<p.x1-14&&zs[j-1]>p.z0+14&&zs[j]<p.z1-14)) continue
    if(Math.abs(h[i-1][j-1]-h[i][j])<Math.abs(h[i][j-1]-h[i-1][j])) { tri([a,c,b]); tri([a,d,c]) }
    else { tri([a,d,b]); tri([b,d,c]) }
  }
  const [ground,distant]=[near,beyond].map(({xyz,nrm,uv,flow,col,ink})=>{
    const g=new BufferGeometry()
    for(const [name,data,size] of [['position',xyz,3],['normal',nrm,3],['strokeUv',uv,2],['flow',flow,4],['color',col,3],['inkTone',ink,2]] as const)
      g.setAttribute(name,new Float32BufferAttribute(data,size))
    return g
  })
  return {ground,distant:distant.scale(1/wide,1/wide,1/wide),solid:new BufferGeometry().setAttribute('position',new Float32BufferAttribute(solid,3))}
}

// Setts in the middle, turf at the sides, and grass wherever no wheel has gone for a while.
export const sett=0, verge=1, kerb=2
export function street() {
  const xyz:number[]=[],uv:number[]=[],flow:number[]=[],col:number[]=[],ink:number[]=[],c=new Color()
  for(const l of lanes) {
    const points:{p:Vector3;side:Vector3;s:number}[]=[]
    let s=0
    for(let i=1;i<l.path.length;i++) {
      const a=new Vector3(...l.path[i-1]),b=new Vector3(...l.path[i]),d=b.clone().sub(a),n=Math.ceil(d.length()/.8)
      const before=i>1?a.clone().sub(new Vector3(...l.path[i-2])).setY(0).normalize():d.clone().setY(0).normalize()
      const after=i<l.path.length-1?new Vector3(...l.path[i+1]).sub(b).setY(0).normalize():d.clone().setY(0).normalize()
      const own=d.clone().setY(0).normalize()
      for(let k=i>1?1:0;k<=n;k++) {
        const t=k/n,dir=t<.5?own.clone().add(before).normalize().lerp(own,t*2):own.clone().lerp(own.clone().add(after).normalize(),t*2-1)
        dir.normalize()
        points.push({p:a.clone().lerp(b,t),side:new Vector3(-dir.z,0,dir.x),s:s+d.length()*t})
      }
      s+=d.length()
    }
    const main=l===lanes[0]
    const w=l.width/2, across=[-w-2.6,-w-1.2,-w-.25,-w+.35,-w*.45,0,w*.45,w-.35,w+.25,w+1.2,w+2.6]
    const at=(k:number,j:number)=>{
      const {p,side,s}=points[k],u=across[j],e=Math.abs(u)-w,wear=.035*noise(s*.9+u*3,u*2)
      const v=p.clone().addScaledVector(side,u)
      v.y=joined(l,v.x,v.z,v.y)-(main?0:.03*smooth(1-Math.max(0,laneAt(lanes[0],v.x,v.z)-2.2)/1.5))
      v.y+=e<=0?.05-.07*(u/w)**2+wear*.6:e<.3?.02:e<2?.1+wear*2-.03*e:-.42
      return v
    }
    for(let k=1;k<points.length;k++) for(let j=1;j<across.length;j++) for(const q of [[[k-1,j-1],[k-1,j],[k,j]],[[k-1,j-1],[k,j],[k,j-1]]]) {
      const p=q.map(([a,b])=>at(a,b)), m=p[0].clone().add(p[1]).add(p[2]).divideScalar(3)
      // Where two lanes meet the wider one carries on.
      if(!main&&lanes.some(o=>o!==l&&o.width>l.width&&laneAt(o,m.x,m.z)<o.width/2-.35)) continue
      if(main&&lanes.some(o=>o!==l&&laneAt(o,m.x,m.z)<o.width/2&&laneAt(l,m.x,m.z)>l.width/2+.2)) continue
      if(m.x<square.x1+.6&&m.z>square.to&&Math.abs(across[j])>w+.3) continue
      const u=(across[j]+across[j-1])/2,edge=Math.abs(u)>w-.2
      const kind=edge?verge:sett
      c.setHex(kind===verge?0x8f9a4e:0xf0dfc8)
      // The normal decides which way round a corner is wound.
      if(p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).y<0) { p.reverse(); q.reverse() }
      p.forEach((v,i)=>{
        xyz.push(v.x,v.y,v.z); uv.push(points[q[i][0]].s,across[q[i][1]]); const d=points[q[i][0]].side
        flow.push(d.z,0,-d.x,.05); col.push(c.r,c.g,c.b); ink.push(kind,1)
      })
    }
  }
  const g=new BufferGeometry()
  for(const [name,data,size] of [['position',xyz,3],['strokeUv',uv,2],['flow',flow,4],['color',col,3],['inkTone',ink,2]] as const)
    g.setAttribute(name,new Float32BufferAttribute(data,size))
  g.computeVertexNormals()
  return g
}
function laneAt(l:typeof lanes[number],x:number,z:number) {
  let best=Infinity
  for(let i=1;i<l.path.length;i++) {
    const a=l.path[i-1],b=l.path[i],dx=b[0]-a[0],dz=b[2]-a[2],t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz)))
    best=Math.min(best,Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz))
  }
  return best
}
export function along(path:readonly P[],s:number) {
  for(let i=1;i<path.length;i++) {
    const a=path[i-1],b=path[i],l=Math.hypot(b[0]-a[0],b[2]-a[2])
    if(s<=l||i===path.length-1) { const t=s/l; return {x:mix(a[0],b[0],t),y:mix(a[1],b[1],t),z:mix(a[2],b[2],t),dx:(b[0]-a[0])/l,dz:(b[2]-a[2])/l} }
    s-=l
  }
  throw Error('Empty lane')
}
export const length=(path:readonly P[])=>path.slice(1).reduce((s,b,i)=>s+Math.hypot(b[0]-path[i][0],b[2]-path[i][2]),0)
export function water() {
  const xyz:number[]=[],uv:number[]=[]
  const at=(i:number,s:number)=>{
    const p=river[i],a=river[Math.max(0,i-1)],b=river[Math.min(river.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),w=p[2]*1.5
    return [p[0]-(b[1]-a[1])/l*w*s,p[1]+(b[0]-a[0])/l*w*s]
  }
  for(let i=1;i<river.length;i++) {
    const [a,b,c,d]=[at(i-1,-1),at(i-1,1),at(i,1),at(i,-1)]
    for(const q of [a,b,c,a,c,d]) { xyz.push(q[0],12,q[1]); uv.push(q[0],-q[1]) }
  }
  return new BufferGeometry().setAttribute('position',new Float32BufferAttribute(xyz,3)).setAttribute('strokeUv',new Float32BufferAttribute(uv,2)).scale(1/wide,1/wide,1/wide)
}

// --- the great city: streets along the slope, stairs across it
export interface Way { width:number; path:P[]; avenue:boolean; east:boolean; d:number }
const inside=(x:number,z:number,grow:number)=>squares.some(q=>x>q.x0-grow&&x<q.x1+grow&&z>q.z0-grow&&z<q.z1+grow)
const allowed=(x:number,z:number)=>nearLane(x,z).edge>42&&!(z>62&&x>-90&&x<214)&&Math.hypot(x-318,z+510)>96
// From the water outwards to a given distance from it.
function reach(z:number,d:number,east:boolean) {
  let start=0
  for(let i=1;i<river.length;i++) { const [a,b]=[river[i-1],river[i]]; if((a[1]-z)*(b[1]-z)<=0) { start=mix(a[0],b[0],(z-a[1])/(b[1]-a[1]||1)); break } }
  const way=east?1:-1
  for(let x=start,last=fromRiver(x,z).d;Math.abs(x-start)<720;) {
    const next=x+way*3,n=fromRiver(next,z).d
    if(n>=d) return x+way*3*(d-last)/(n-last)
    x=next
    last=n
  }
}
export function ways() {
  const list:Way[]=[]
  for(const east of [true,false]) for(const [d,w] of east?shelves.east:shelves.west) {
    let path:P[]=[]
    const close=()=>{ if(path.length>5) list.push({width:w>9?9.6:5,path,avenue:w>9,east,d}); path=[] }
    for(let z=east?330:200;z>(east?-690:-560);z-=6) {
      const x=reach(z,d,east), last=path.at(-1)
      if(x===undefined||!allowed(x,z)) { close(); continue }
      if(last&&Math.abs(last[0]-x)>16) close()
      path.push([x,land(x,z),z])
    }
    close()
  }
  // Roads of the villas on the crown of the hill and over the lower meadows.
  for(const road of [[[232,262],[240,320],[252,380]],[[270,270],[284,330],[296,392]],[[306,282],[322,345],[345,400]],[[350,250],[372,322],[398,376]],
    [[240,320],[322,345],[384,344]],[[-222,112],[-262,150],[-330,170],[-420,150]]]) {
    const path:P[]=[]
    for(let i=1;i<road.length;i++) {
      const [a,b]=[road[i-1],road[i]],n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/6)
      for(let k=i>1?1:0;k<=n;k++) { const x=mix(a[0],b[0],k/n),z=mix(a[1],b[1],k/n); path.push([x,land(x,z),z]) }
    }
    list.push({width:4.4,path,avenue:false,east:road[0][0]>0,d:-1})
  }
  return list
}
export function stairs() {
  const list:Way[]=[]
  for(const [z,east] of [[262,true],[112,true],[14,true],[-112,true],[-214,true],[-318,true],[60,false],[-70,false],[-150,false],[-290,false],[-400,false]] as const) {
    const [from,to]=east?[118,476]:[30,z<-160||z>40?205:270],path:P[]=[]
    for(let d=from;d<=to;d+=3) { const x=reach(z,d,east); if(x!==undefined&&allowed(x,z)) path.push([x,land(x,z),z]) }
    if(path.length>8) list.push({width:3.4,path,avenue:false,east,d:0})
  }
  return list
}
// One strip for each, laid a hand above the ground with its edges let into it.
export function paving(list:Way[],kind:(w:Way)=>number) {
  const xyz:number[]=[],uv:number[]=[],flow:number[]=[],col:number[]=[],ink:number[]=[],index:number[]=[],c=new Color()
  for(const w of list) {
    const across=[-w.width/2-.5,-w.width/2,-w.width/6,w.width/6,w.width/2,w.width/2+.5]
    let s=0
    c.setHex(w.avenue?0xffe9cc:w.d?0xe6cdb0:0xf2dcc0)
    w.path.forEach((p,i)=>{
      const a=w.path[Math.max(0,i-1)],b=w.path[Math.min(w.path.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[2]-a[2]),dx=(b[0]-a[0])/l,dz=(b[2]-a[2])/l
      if(i) s+=Math.hypot(p[0]-a[0],p[2]-a[2])*(i===w.path.length-1?1:.5)
      const first=xyz.length/3
      across.forEach((u,j)=>{
        const x=p[0]-dz*u,z=p[2]+dx*u,edge=j===0||j===5
        xyz.push(x,land(x,z)+(edge?-.6:.34),z); uv.push(s,u); flow.push(dx,0,dz,.05); col.push(c.r,c.g,c.b); ink.push(kind(w),1)
      })
      if(!i||inside(p[0],p[2],-1)) return
      for(let j=1;j<6;j++) { const [e,f,g,h]=[first-6+j-1,first-6+j,first+j,first+j-1]; index.push(e,f,g,e,g,h) }
    })
  }
  const g=new BufferGeometry().setIndex(index)
  for(const [name,data,size] of [['position',xyz,3],['strokeUv',uv,2],['flow',flow,4],['color',col,3],['inkTone',ink,2]] as const)
    g.setAttribute(name,new Float32BufferAttribute(data,size))
  g.computeVertexNormals()
  if(g.attributes.normal.getY(8)<0) throw Error('The streets lie face down')
  return g
}
export { smooth, stairY, flights, half }
