import type { P, Works } from '../_kit-rim/model.ts'
import { at, pose } from '../_kit-rim/model.ts'
import { drift } from '../../terrain/grain.ts'
import { ground, shore } from './site.ts'

type Q=readonly [number,number]
// Keeps the part of a plate on the near side of a crack.
function cut(rim:readonly Q[],[mx,mz]:Q,[nx,nz]:Q):Q[] {
  const out:Q[]=[],side=(p:Q)=>(p[0]-mx)*nx+(p[1]-mz)*nz
  for(let i=0;i<rim.length;i++) {
    const a=rim[i],b=rim[(i+1)%rim.length],s=side(a),t=side(b)
    if(s<=0) out.push(a)
    if(s<0!==t<0 && s!==t) out.push([a[0]+(b[0]-a[0])*s/(s-t),a[1]+(b[1]-a[1])*s/(s-t)])
  }
  return out
}
// The lane kept open for the landing: its middle, and half its width.
export const lane=(x:number)=>[1.6*Math.sin(x*.07+1),x>-13?4.6:5.4+1.7*Math.sin(x*.19)+1.3*Math.sin(x*.41+2)] as const

// One sheet, broken by the swell and frozen again: plates of very different size with dark
// water between them, driven over each other where the pack was pressed.
export function pack(w:Works,hulls:readonly (readonly number[])[]) {
  const rng=w.rng,top=w.part('ice-snow'),edge=w.part('ice-strata')
  const seeds:Q[]=[]
  for(let i=0;i<4000 && seeds.length<230;i++) {
    const p:Q=[-26+124*(rng()-.5),102*(rng()-.5)],bank=shore(...p)
    // Small ice along the shore and the lane, wide floes between.
    const [m,h]=lane(p[0]),off=Math.abs(p[1]-m)-h
    const room=Math.min(8.4,2.7+.36*Math.min(Math.max(0,-bank),Math.max(0,off)))*(.75+.5*rng())
    if(bank<5 && seeds.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>room)) seeds.push(p)
  }
  const ridges:[Q,Q][]=[]
  for(const [i,p] of seeds.entries()) {
    const [m,h]=lane(p[0]), side=p[1]<m?-1:1
    if(Math.abs(p[1]-m)<h+.6 && p[0]>-90 && p[0]<5) continue
    let rim:Q[]=[[p[0]-14,p[1]-14],[p[0]-14,p[1]+14],[p[0]+14,p[1]+14],[p[0]+14,p[1]-14]]
    const pressed:[Q,Q][]=[]
    for(const [j,q] of seeds.entries()) {
      const d=Math.hypot(q[0]-p[0],q[1]-p[1])
      if(i===j || d>26) continue
      const n:Q=[(q[0]-p[0])/d,(q[1]-p[1])/d],mid:Q=[(p[0]+q[0])/2,(p[1]+q[1])/2]
      const press=drift(mid[0]+70,mid[1],17), gap=press>.62?-.1:.09+1.15*Math.max(0,drift(mid[0],mid[1]+40,11)-.42)
      rim=cut(rim,[mid[0]-n[0]*gap/2,mid[1]-n[1]*gap/2],n)
      if(press>.62 && i<j && seeds.every(s=>s===p || s===q || Math.hypot(s[0]-mid[0],s[1]-mid[1])>d/2)) pressed.push([mid,n])
    }
    rim=cut(rim,[p[0],m+side*h],[0,-side])
    if(rim.length<3) continue
    // Break the straight cracks once more.
    const y0=.07+.13*rng(),lean:Q=[(rng()-.5)*.03,(rng()-.5)*.03]
    const outline=rim.flatMap((a,k):Q[]=>{
      const b=rim[(k+1)%rim.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])
      if(l<1.6) return [a]
      const n=Math.min(3,Math.ceil(l/2.6)),row:Q[]=[a]
      for(let t=1;t<n;t++) { const s=-(.12+.3*rng()); row.push([a[0]+(b[0]-a[0])*t/n+(b[1]-a[1])/l*s,a[1]+(b[1]-a[1])*t/n-(b[0]-a[0])/l*s]) }
      return row
    })
    const area=outline.reduce((s,a,k)=>{ const b=outline[(k+1)%outline.length]; return s+a[0]*b[1]-b[0]*a[1] },0)
    if(area>0) outline.reverse() // face up
    const c=outline.reduce((s,q)=>[s[0]+q[0]/outline.length,s[1]+q[1]/outline.length],[0,0])
    // On land a floe lies on the snow it was pushed over.
    const height=(q:Q)=>Math.max(y0,Math.min(1.3,ground(q[0],q[1])*.72+y0))+(q[0]-c[0])*lean[0]+(q[1]-c[1])*lean[1]
    const inner=outline.map(([x,z]):Q=>[c[0]+(x-c[0])*.93,c[1]+(z-c[1])*.93])
    const rise=(q:Q,h:number):P=>[q[0],height(q)+h,q[1]]
    const tint=[0xcad9de,0xd6e0e4,0xbccfd6][i%3],n=outline.length
    for(let k=0;k<n;k++) {
      const l=(k+1)%n,a=outline[k],b=outline[l]
      top.face(tint,[rise([c[0],c[1]],.03),rise(inner[k],.05),rise(inner[l],.05)])
      top.face(tint,[rise(inner[k],.05),rise(a,-.03),rise(b,-.03),rise(inner[l],.05)])
      edge.face(0x4f8a88,[rise(a,-.03),rise(a,-.75),rise(b,-.75),rise(b,-.03)])
    }
    for(const [mid,normal] of pressed) if(shore(...mid)<3 && Math.abs(mid[1]-lane(mid[0])[0])>lane(mid[0])[1]+2) ridges.push([mid,normal])
  }
  // Slabs heaped up along the pressed cracks, none of them near a hull.
  for(const [[x,z],[nx,nz]] of ridges) {
    if(hulls.some(([a,b])=>Math.hypot(x-a,z-b)<9)) continue
    for(let k=-1;k<=1;k++) {
      const s=k*(1.3+.6*rng()),u=x-nz*s+nx*(rng()-.5),v=z+nx*s+nz*(rng()-.5),size=.6+.85*rng()
      const f=at(u,Math.max(.05,ground(u,v)*.7),v,Math.atan2(nx,nz)+(rng()-.5)*1.2),tip=.35+.75*rng()
      const corner=(a:number,b:number,t:number):P=>f(a*size,(b*.8+.45)*size*Math.sin(tip)+t*Math.cos(tip)-.12,b*size*Math.cos(tip)-t*Math.sin(tip))
      const lo=[[-1,1],[.9,.8],[1.1,-.7],[-.8,-1]].map(([a,b])=>corner(a,b,0)),hi=[[-.95,.95],[.85,.76],[1.05,-.66],[-.76,-.95]].map(([a,b])=>corner(a,b,.2+.1*rng()))
      top.band(k%2?0xc2d3da:0x9fc0c6,lo,hi)
    }
  }
  // Bergy bits and brash in the open lane.
  for(let i=0;i<46;i++) {
    const x=-14-60*rng(),[m,h]=lane(x),z=m+(rng()-.5)*2*(h-.4)
    w.put('brash-snow',pose(x,-.04,z,i,.24+.62*rng()**2,.5+.4*rng(),.3+.5*rng()),p=>{
      p.lathe(0xb9d2d6,0,0,[[-.4,1.1],[.10,1.16],[.24,.94],[.27,.4]],7)
    })
  }
}
